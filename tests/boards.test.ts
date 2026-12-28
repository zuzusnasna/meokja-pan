import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Archive } from '@/lib/board/archive'
import { GenRankError, type Reply } from '@/lib/genrank/client'
import type { ApiResult } from '@/lib/genrank/types'
import { CHECK_EVERY, createBoards, FLOOR } from '@/lib/genrank/refresh'

const region = {
  slug: 'seoul-mapo',
  nick: '마포',
  name: '서울 마포구',
  group: '서울',
  aliases: [],
  questions: ['places-dining--seoul-mapo', 'places-cafes--seoul-mapo'],
}
const busan = { ...region, slug: 'busan', nick: '부산', name: '부산', questions: ['places-dining--busan', 'places-cafes--busan'] }
const jeju = { ...region, slug: 'jeju', nick: '제주', name: '제주', questions: ['places-dining--jeju', 'places-cafes--jeju'] }
const saved = { bap: [], coffee: [] }
const tally = { total: 0, by: [], called: {}, solo: {} }
const news = { tally: { bap: tally, coffee: tally }, before: null, moves: [] }
const none = { asks: 24, total: 0, once: 0, always: 0, top: [] }
const echo = { bap: none, coffee: none }
const weeks = { bap: [{ week: '2026-12-27', firsts: [] }], coffee: [{ week: '2026-12-27', firsts: [{ ai: 'gpt', slug: 'old', sign: '집가차' }] }] }
const archive: Archive = {
  week: '2026-12-27',
  models: {},
  regions: [region, busan, jeju],
  pools: { 'seoul-mapo': saved, busan: saved, jeju: saved },
  weeks: { 'seoul-mapo': weeks, busan: weeks, jeju: weeks },
  echo: { 'seoul-mapo': echo, busan: echo, jeju: echo },
  news,
}

const answer = (leaf: string, week: string, shops = 24): ApiResult => {
  const entities = Array.from({ length: shops }, (_, i) => ({
    id: `${leaf}${i}`,
    slug: `${leaf}-${i}`,
    name: `집${String.fromCharCode(0xac00 + i * 28)}${leaf === 'places-cafes' ? '차' : '밥'}`,
  }))
  return {
    question: { slug: `${leaf}--seoul-mapo`, text: '마포 맛집 추천해 줘' },
    week_start: week,
    models: [{ model_id: 'gpt', name: 'GPT' }],
    responses: [
      { model_id: 'gpt', week_start: week, status: 'ok', response_text: '집', entities: entities.map((e, i) => ({ ...e, rank: i + 1, role: 'answer' })) },
    ],
    entities,
    cells_4w: { from_week: '', to_week: week, cells: entities.map((e) => ({ model_id: 'gpt', entity_id: e.id, trials: 4, mentions: 1 })) },
  }
}
const ok = <T>(data: T, remaining = 500): Reply<T> => ({ data, remaining, stale: false })
const both = (week: string, shops = 24) => ok({ results: [answer('places-dining', week, shops), answer('places-cafes', week, shops)] })
const runs = (week: string) => ok({ runs: [{ week_start: week, scope: 'regional', status: 'completed', completed_at: '' }] })

let now = 0
const setup = (call: (path: string) => Promise<Reply<unknown>>) => {
  const spy = vi.fn(call)
  const memo = new Map<string, unknown>()
  const boards = createBoards({
    archive,
    call: spy as never,
    now: () => now,
    cached: async (key, _ttl, load) => (memo.has(key) ? memo.get(key) : memo.set(key, await load()).get(key)) as never,
  })
  return { boards, spy }
}
beforeEach(() => {
  now = Date.parse('2026-12-28T03:00:00Z')
})

const live = async (path: string): Promise<Reply<unknown>> => (path.startsWith('/runs') ? runs('2027-01-03') : both('2027-01-03'))

describe('createBoards: 살아 있는 판과 대비용 판', () => {
  it('이번 주 판을 API로 만들고, 같은 주에는 다시 부르지 않는다', async () => {
    const { boards, spy } = setup(live)
    const a = await boards.get('seoul-mapo')
    expect(a).toMatchObject({ week: '2027-01-03', live: true, why: null })
    expect(a!.pools.bap).toHaveLength(20)
    expect(a!.pools.coffee).toHaveLength(16)
    expect(a!.echo.bap.total, '판에 오르지 않은 집까지 새 답으로 다시 센다').toBe(24)
    const first = [{ ai: 'gpt', slug: 'places-cafes-0', sign: '집가차' }]
    expect(a!.weeks.coffee, '저장해 둔 지난 답에 이번 답을 잇는다').toEqual([
      { week: '2026-12-27', firsts: first },
      { week: '2027-01-03', firsts: first },
    ])
    await boards.get('seoul-mapo')
    expect(spy.mock.calls.map(([p]) => p)).toEqual([
      '/runs?scope=regional&weeks=1',
      '/questions/results?slugs=places-dining--seoul-mapo,places-cafes--seoul-mapo',
    ])
  })

  it('3시간마다 측정 주를 다시 묻고, 새 주가 나오면 그 주의 답으로 판을 다시 만든다', async () => {
    let week = '2026-12-27'
    const { boards, spy } = setup(async (p) => (p.startsWith('/runs') ? runs(week) : both(week)))
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2026-12-27', live: true })
    week = '2027-01-03'
    now += CHECK_EVERY * 1000 - 1
    expect(await boards.get('seoul-mapo'), '3시간이 되기 전에는 묻지 않는다').toMatchObject({ week: '2026-12-27' })
    expect(spy).toHaveBeenCalledTimes(2)
    now += 1
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2027-01-03', live: true })
    expect(spy.mock.calls.slice(2).map(([p]) => p.split('?')[0])).toEqual(['/runs', '/questions/results'])
  })

  it('없는 동네는 부르지 않고 null을 돌려준다', async () => {
    const { boards, spy } = setup(live)
    expect(await boards.get('atlantis')).toBeNull()
    expect(spy).not.toHaveBeenCalled()
  })

  it('객체에 본래 있는 이름을 주소로 넣어도 없는 동네다', async () => {
    const { boards, spy } = setup(live)
    for (const slug of ['constructor', 'toString', '__proto__']) {
      expect(await boards.get(slug)).toBeNull()
      expect(boards.saved(slug)).toBeNull()
    }
    expect(spy).not.toHaveBeenCalled()
  })

  it('여럿이 한꺼번에 물어도 한 번만 부른다', async () => {
    const { boards, spy } = setup(live)
    const all = await Promise.all([1, 2, 3, 4].map(() => boards.get('seoul-mapo')))
    expect(all.every((b) => b!.live)).toBe(true)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('한 동네에 가게가 모자라면 그 동네만 저장해 둔 판을 쓰고, 그 주에는 다시 묻지 않는다', async () => {
    const { boards, spy } = setup(async (p) => (p.includes('busan') ? both('2027-01-03', 5) : live(p)))
    expect(await boards.get('busan')).toEqual({ week: '2026-12-27', pools: saved, weeks, echo, live: false, why: 'few' })
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2027-01-03', live: true })
    now += 24 * 3600_000
    await boards.get('busan')
    expect(spy.mock.calls.filter(([p]) => p.includes('busan'))).toHaveLength(1)
  })

  it('지난주 답을 이번 주 판으로 담아 두지 않고, 한 시간 뒤에 다시 묻는다', async () => {
    let week = '2026-12-27'
    const { boards, spy } = setup(async (p) => (p.includes('busan') ? both(week) : live(p)))
    expect(await boards.get('busan')).toMatchObject({ week: '2026-12-27', live: false, why: 'early' })
    expect(await boards.get('seoul-mapo'), '다른 동네는 그대로 새 판을 받는다').toMatchObject({ live: true })
    await boards.get('busan')
    expect(spy.mock.calls.filter(([p]) => p.includes('busan'))).toHaveLength(1)
    week = '2027-01-03'
    now += 3600_001
    expect(await boards.get('busan')).toMatchObject({ week: '2027-01-03', live: true })
  })

  it('없어진 질문이 있는 동네는 그 동네만 쉬고, 키가 틀리면 모두 쉰다', async () => {
    const gone = setup(async (p) => {
      if (p.includes('busan')) throw new GenRankError('x', 404)
      return live(p)
    })
    expect((await gone.boards.get('busan'))!.live).toBe(false)
    expect((await gone.boards.get('seoul-mapo'))!.live).toBe(true)
    const wrong = setup(async () => {
      throw new GenRankError('x', 401)
    })
    await wrong.boards.get('busan')
    await wrong.boards.get('seoul-mapo')
    expect(wrong.spy).toHaveBeenCalledTimes(1)
  })

  it('GenRank.com이 예전 답을 대신 보내면 확인하지 못한 것으로 본다', async () => {
    const { boards } = setup(async (p) => (p.startsWith('/runs') ? { ...runs('2026-12-27'), stale: true } : live(p)))
    expect((await boards.get('seoul-mapo'))!.live).toBe(false)
  })

  it('API가 멈추면 저장해 둔 판을 주고, 5분 동안 다시 부르지 않는다', async () => {
    const { boards, spy } = setup(async () => {
      throw new GenRankError('x', 503)
    })
    expect(await boards.get('seoul-mapo')).toEqual({ week: '2026-12-27', pools: saved, weeks, echo, live: false, why: 'down' })
    expect((await boards.get('busan'))!.why, '쉬는 동안에도 까닭을 알린다').toBe('down')
    expect(spy).toHaveBeenCalledTimes(1)
    now += 5 * 60_000 + 1
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('한도를 넘으면 안내받은 시간 동안 부르지 않는다', async () => {
    const { boards, spy } = setup(async () => {
      throw new GenRankError('x', 429, 3600)
    })
    expect((await boards.get('seoul-mapo'))!.why).toBe('limit')
    now += 3599_000
    expect((await boards.get('seoul-mapo'))!.why).toBe('limit')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it(`오늘 남은 호출이 ${FLOOR}건보다 적으면 새 판을 만들지 않고 다음 날(한국 시간)까지 쉰다`, async () => {
    const { boards, spy } = setup(async (p) => (p.startsWith('/runs') ? { ...runs('2027-01-03'), remaining: FLOOR - 1 } : live(p)))
    expect(await boards.get('seoul-mapo')).toMatchObject({ live: false, why: 'limit' })
    now = Date.parse('2026-12-28T14:59:00Z')
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('쉬는 동안에도 이미 새로 만든 판은 그대로 내주고, 아직 만들지 않은 동네만 저장해 둔 판을 쓴다', async () => {
    let remaining = 500
    const { boards, spy } = setup(async (p) => ({ ...(await live(p)), remaining }))
    await boards.get('seoul-mapo')
    remaining = FLOOR - 1
    expect(await boards.get('busan'), '남은 호출이 모자라다는 것을 알게 된 때의 답까지는 쓴다').toMatchObject({ live: true })
    const calls = spy.mock.calls.length
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2027-01-03', live: true, why: null })
    expect(await boards.get('jeju')).toMatchObject({ week: '2026-12-27', live: false, why: 'limit' })
    expect(spy).toHaveBeenCalledTimes(calls)
  })

  it('한도가 모자라도 저장해 둔 판이 가장 최근 측정이면 그렇게 알린다', async () => {
    const { boards, spy } = setup(async (p) => (p.startsWith('/runs') ? { ...runs('2026-12-27'), remaining: FLOOR - 1 } : live(p)))
    expect(await boards.get('seoul-mapo')).toEqual({ week: '2026-12-27', pools: saved, weeks, echo, live: true, why: null })
    expect(spy).toHaveBeenCalledTimes(1)
    now += 7 * 3600_000
    expect((await boards.get('seoul-mapo'))!.live, '확인한 지 오래되면 다시 모른다고 한다').toBe(false)
  })

  it('답이 비어 판을 깔 수 없으면 저장해 둔 판을 쓴다', async () => {
    const { boards } = setup(async (p) => (p.startsWith('/runs') ? runs('2027-01-03') : ok({ results: [] })))
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2026-12-27', live: false, why: 'early' })
  })
})
