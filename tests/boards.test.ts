import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Archive } from '@/lib/board/archive'
import { GenRankError, type Reply } from '@/lib/genrank/client'
import type { ApiResult } from '@/lib/genrank/types'
import { createBoards, FLOOR } from '@/lib/server/live'

const region = {
  slug: 'seoul-mapo',
  nick: '마포',
  name: '서울 마포구',
  group: '서울',
  aliases: [],
  questions: ['places-dining--seoul-mapo', 'places-cafes--seoul-mapo'],
}
const saved = { bap: [], coffee: [] }
const tally = { total: 0, by: [], called: {}, solo: {} }
const news = { tally: { bap: tally, coffee: tally }, before: null, moves: [] }
const archive: Archive = { week: '2026-12-27', models: {}, regions: [region], pools: { 'seoul-mapo': saved }, news }

const answer = (leaf: string, week: string): ApiResult => {
  const entities = Array.from({ length: 24 }, (_, i) => ({
    id: `${leaf}${i}`,
    slug: `${leaf}-${i}`,
    name: `집${String.fromCharCode(0xac00 + i * 28)}${leaf === 'places-cafes' ? '차' : '밥'}`,
  }))
  return {
    question: { slug: `${leaf}--seoul-mapo`, text: '마포 맛집 추천해 줘' },
    week_start: week,
    models: [{ model_id: 'gpt', name: 'GPT' }],
    responses: [],
    entities,
    cells_4w: { from_week: '', to_week: week, cells: entities.map((e) => ({ model_id: 'gpt', entity_id: e.id, trials: 4, mentions: 1 })) },
  }
}
const ok = <T>(data: T, remaining = 500): Reply<T> => ({ data, remaining, stale: false })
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

const live = async (path: string) =>
  path.startsWith('/runs') ? runs('2027-01-03') : ok({ results: [answer('places-dining', '2027-01-03'), answer('places-cafes', '2027-01-03')] })

describe('createBoards: 살아 있는 판과 대비용 판', () => {
  it('이번 주 판을 API로 만들고, 같은 주에는 다시 부르지 않는다', async () => {
    const { boards, spy } = setup(live)
    const a = await boards.get('seoul-mapo')
    expect(a).toMatchObject({ week: '2027-01-03', live: true })
    expect(a!.pools.bap).toHaveLength(20)
    expect(a!.pools.coffee).toHaveLength(16)
    await boards.get('seoul-mapo')
    expect(spy.mock.calls.map(([p]) => p)).toEqual([
      '/runs?scope=regional&weeks=1',
      '/questions/results?slugs=places-dining--seoul-mapo,places-cafes--seoul-mapo',
    ])
  })

  it('없는 동네는 부르지 않고 null을 돌려준다', async () => {
    const { boards, spy } = setup(live)
    expect(await boards.get('atlantis')).toBeNull()
    expect(spy).not.toHaveBeenCalled()
  })

  it('API가 멈추면 저장해 둔 판을 주고, 5분 동안 다시 부르지 않는다', async () => {
    const { boards, spy } = setup(async () => {
      throw new GenRankError('x', 503)
    })
    expect(await boards.get('seoul-mapo')).toEqual({ week: '2026-12-27', pools: saved, live: false })
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(1)
    now += 5 * 60_000 + 1
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('한도를 넘으면 안내받은 시간 동안 부르지 않는다', async () => {
    const { boards, spy } = setup(async () => {
      throw new GenRankError('x', 429, 3600)
    })
    await boards.get('seoul-mapo')
    now += 3599_000
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it(`오늘 남은 호출이 ${FLOOR}건보다 적으면 새 판을 만들지 않고 다음 날(한국 시간)까지 쉰다`, async () => {
    const { boards, spy } = setup(async (p) => (p.startsWith('/runs') ? { ...runs('2027-01-03'), remaining: FLOOR - 1 } : live(p)))
    expect((await boards.get('seoul-mapo'))!.live).toBe(false)
    now = Date.parse('2026-12-28T14:59:00Z')
    await boards.get('seoul-mapo')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('한도가 모자라도 저장해 둔 판이 가장 최근 측정이면 그렇게 알린다', async () => {
    const { boards, spy } = setup(async (p) => (p.startsWith('/runs') ? { ...runs('2026-12-27'), remaining: FLOOR - 1 } : live(p)))
    expect(await boards.get('seoul-mapo')).toEqual({ week: '2026-12-27', pools: saved, live: true })
    expect(spy).toHaveBeenCalledTimes(1)
    now += 7 * 3600_000
    expect((await boards.get('seoul-mapo'))!.live, '확인한 지 오래되면 다시 모른다고 한다').toBe(false)
  })

  it('답이 비어 판을 깔 수 없으면 저장해 둔 판을 쓴다', async () => {
    const { boards } = setup(async (p) => (p.startsWith('/runs') ? runs('2027-01-03') : ok({ results: [] })))
    expect(await boards.get('seoul-mapo')).toMatchObject({ week: '2026-12-27', live: false })
  })
})
