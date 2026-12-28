import { describe, expect, it } from 'vitest'
import { buildPool, callersIn, POOL_SIZE, priceOf } from '@/lib/board/pool'
import type { ApiResult } from '@/lib/genrank/types'

const AIS = ['naver', 'gpt', 'claude', 'google', 'gemini', 'tab']

/** 가게마다 [이름, {AI: 4주 동안 부른 횟수}, 이번 주에 부른 AI의 문장] */
type Row = [name: string, times: Record<string, number>, line?: string]

function result(leaf: string, rows: Row[], extra: Partial<ApiResult> = {}): ApiResult {
  const entities = rows.map(([name], i) => ({ id: `${leaf}-${i}`, slug: `s-${name.replace(/\s/g, '-')}`, name }))
  return {
    question: { slug: `${leaf}--seoul-mapo`, text: '마포 맛집 추천해 줘' },
    week_start: '2026-12-27',
    models: AIS.map((model_id) => ({ model_id, name: model_id })),
    responses: AIS.map((model_id) => {
      const said = rows.flatMap(([, times, line], i) => (times[model_id] && line ? [{ ...entities[i]!, rank: i + 1, role: 'answer', line }] : []))
      return {
        model_id,
        week_start: '2026-12-27',
        status: 'ok' as const,
        response_text: said.map((s) => `- **${s.name}**: ${s.line}`).join('\n'),
        entities: said,
      }
    }),
    cells_4w: {
      from_week: '2026-12-06',
      to_week: '2026-12-27',
      cells: rows.flatMap(([, times], i) => AIS.map((model_id) => ({ model_id, entity_id: entities[i]!.id, trials: 4, mentions: times[model_id] ?? 0 }))),
    },
    entities,
    ...extra,
  }
}

const mapo = { slug: 'seoul-mapo', places: ['마포'] }
const good = '진한 국물과 손맛으로 이름난 집입니다.'

describe('priceOf: 땅값', () => {
  it('부른 AI 수 × 2만원 + 언급 횟수 × 1천원', () => expect(priceOf(2, 9)).toBe(49_000))
})

describe('부른 횟수의 근거', () => {
  const rows = (said: Record<string, number>): Row[] => [['달밤국수', said, good]]
  it('AI마다 몇 번 물어 몇 번 불렀는지 함께 담는다', () => {
    const [shop] = buildPool(mapo, [result('places-dining', rows({ gpt: 3, claude: 1 }))], 'bap')
    expect(Object.fromEntries(shop!.ais.map((ai, i) => [ai, shop!.hits[i]]))).toEqual({ gpt: 3, claude: 1 })
    expect(shop).toMatchObject({ asked: 4, times: 4 })
  })
  it('두 질문에서 나온 집은 물은 횟수도 두 배다', () => {
    const [shop] = buildPool(mapo, [result('places-dining', rows({ gpt: 3 })), result('places-dining-korean', rows({ gpt: 2 }))], 'bap')
    expect(shop).toMatchObject({ asked: 8, hits: [5], times: 5 })
  })
  it('같은 답에 두 이름으로 적힌 집은 한 번으로 센다', () => {
    const twice: Row[] = [
      ['달밤국수', { gpt: 4 }, good],
      ['달밤국수 마포점', { gpt: 2 }, good],
    ]
    const [shop] = buildPool(mapo, [result('places-dining', twice)], 'bap')
    expect(shop).toMatchObject({ asked: 4, hits: [4], times: 4 })
  })
})

describe('buildPool: 판에 올릴 후보', () => {
  it('질문이 달라도, 지점 이름이 달라도 같은 집은 한 집으로 모은다', () => {
    const pool = buildPool(
      mapo,
      [result('places-dining', [['달밤국수', { gpt: 3 }, good]]), result('places-dining-korean', [['달밤 국수 마포본점', { gpt: 1, claude: 2 }, good]])],
      'bap',
    )
    expect(pool).toHaveLength(1)
    expect(pool[0]).toMatchObject({ sign: '달밤국수', kind: '한식', times: 6, price: 46_000 })
    expect(pool[0]!.ais.sort()).toEqual(['claude', 'gpt'])
  })

  it('영문으로도 적고 한글로도 적은 집을 한 집으로 모은다', () => {
    const pool = buildPool(
      mapo,
      [
        result('places-cafes', [
          ['YM COFFEE PROJECT', { gpt: 1 }, good],
          ['YM커피프로젝트', { claude: 1 }, good],
        ]),
      ],
      'coffee',
    )
    expect(pool).toHaveLength(1)
  })

  it('가게가 아닌 곳, 체인, 4주 동안 불리지 않은 집은 뺀다', () => {
    const pool = buildPool(
      mapo,
      [
        result('places-dining', [
          ['망원시장', { gpt: 4 }, good],
          ['스타벅스 마포점', { gpt: 4 }, good],
          ['조용한집', {}, good],
          ['달밤국수', { gpt: 1 }, good],
        ]),
      ],
      'bap',
    )
    expect(pool.map((s) => s.sign)).toEqual(['달밤국수'])
  })

  it('밥판에는 식당만, 커피판에는 카페만 오른다', () => {
    const both = [
      result('places-dining', [['달밤국수', { gpt: 1 }, good]]),
      result('places-cafes', [['구름커피', { gpt: 1 }, '직접 로스팅한 원두로 고소한 커피를 냅니다.']]),
    ]
    expect(buildPool(mapo, both, 'bap').map((s) => s.sign)).toEqual(['달밤국수'])
    expect(buildPool(mapo, both, 'coffee').map((s) => s.sign)).toEqual(['구름커피'])
  })

  it('식당 질문에 섞여 나온 카페는 밥판에 올리지 않는다', () => {
    const pool = buildPool(
      mapo,
      [
        result('places-dining', [
          ['구름 커피하우스', { gpt: 1 }, good],
          ['솜사탕', { gpt: 1 }, '마카롱과 스콘을 직접 굽는 디저트 가게입니다.'],
          ['달밤국수', { gpt: 1 }, good],
        ]),
      ],
      'bap',
    )
    expect(pool.map((s) => s.sign)).toEqual(['달밤국수'])
  })

  it('식당보다 카페로 더 자주 불린 집은 밥판에 올리지 않는다', () => {
    const both = [
      result('places-dining', [
        ['볕드는마당', { gpt: 1 }, good],
        ['달밤국수', { gpt: 3 }, good],
      ]),
      result('places-cafes', [
        ['볕드는마당', { gpt: 2, claude: 1 }, good],
        ['달밤국수', { claude: 1 }, good],
      ]),
    ]
    expect(buildPool(mapo, both, 'bap').map((s) => s.sign)).toEqual(['달밤국수'])
    expect(callersIn(mapo, both, 'bap')).toHaveLength(1)
  })

  it('최근 4주 사이에 모델 버전이 바뀌어도 한 AI로 센다', () => {
    const r = result('places-dining', [['달밤국수', { gpt: 1 }, good]], {
      models: [
        { model_id: 'openai/gpt-7', name: 'GPT-7' },
        { model_id: 'anthropic/claude-9', name: 'Claude 9' },
      ],
    })
    const entity_id = r.entities[0]!.id
    r.cells_4w.cells = [
      { model_id: 'openai/gpt-6', entity_id, trials: 3, mentions: 2 },
      { model_id: 'openai/gpt-7', entity_id, trials: 1, mentions: 1 },
      { model_id: 'anthropic/claude-9', entity_id, trials: 1, mentions: 1 },
    ]
    const [shop] = buildPool(mapo, [r], 'bap')
    expect(shop!.ais.sort()).toEqual(['anthropic/claude-9', 'openai/gpt-7'])
    expect(shop).toMatchObject({ times: 4, price: 44_000 })
  })

  it('소개 문장이 없어도 여러 AI가 부른 집은 판에 오른다', () => {
    const rows: Row[] = [['말없는집', { gpt: 4, claude: 4, gemini: 4 }]]
    for (let i = 0; i < 30; i++) rows.push([`가게${String.fromCharCode(0xac00 + i * 28)}`, { gpt: 1 }, good])
    const [last] = buildPool(mapo, [result('places-dining', rows)], 'bap').slice(-1)
    expect(last).toMatchObject({ sign: '말없는집', tier: 3, quotes: [] })
  })

  it('문장마다 말한 AI와 근거 질문을 남기고, AI 하나에 한 문장만 쓴다', () => {
    const [shop] = buildPool(mapo, [result('places-dining', [['달밤국수', { gpt: 1, claude: 2 }, good]])], 'bap')
    expect(shop!.quotes).toHaveLength(2)
    expect(shop!.quotes[0]).toEqual({ ai: expect.any(String), text: good, q: 'places-dining--seoul-mapo' })
    expect(new Set(shop!.quotes.map((q) => q.ai)).size).toBe(2)
  })

  it('이번 주에 처음 이름이 나온 집을 표시한다', () => {
    const pool = buildPool(
      mapo,
      [
        result('places-dining', [
          ['새로난집', { gpt: 1 }, good],
          ['늘있던집', { gpt: 4 }, good],
        ]),
      ],
      'bap',
    )
    expect(Object.fromEntries(pool.map((s) => [s.sign, s.fresh]))).toEqual({ 새로난집: true, 늘있던집: false })
  })

  it('네 등급에 고르게 담고, 등급이 높을수록 비싸다', () => {
    const rows: Row[] = []
    for (let i = 0; i < 60; i++) {
      const ais = i < 8 ? 6 : i < 18 ? 4 : i < 32 ? 2 : 1
      rows.push([`가게${String.fromCharCode(0xac00 + i * 28)}`, Object.fromEntries(AIS.slice(0, ais).map((a) => [a, 1 + (i % 4)])), good])
    }
    const pool = buildPool(mapo, [result('places-dining', rows)], 'bap')
    expect(pool).toHaveLength(POOL_SIZE.bap)
    const tier = (t: number) => pool.filter((s) => s.tier === t)
    for (const t of [0, 1, 2, 3]) expect(tier(t)).toHaveLength(POOL_SIZE.bap / 4)
    expect(tier(0).every((s) => s.ais.length === 1)).toBe(true)
    for (const t of [0, 1, 2]) expect(Math.max(...tier(t).map((s) => s.price))).toBeLessThanOrEqual(Math.min(...tier(t + 1).map((s) => s.price)))
  })

  it('이름이 서로를 품는 두 집은 함께 올리지 않는다', () => {
    const pool = buildPool(
      mapo,
      [
        result('places-dining', [
          ['달밤국수', { gpt: 2, claude: 2 }, good],
          ['달밤국수 양지국밥', { gpt: 1 }, good],
          ['돌판 달밤국수', { gpt: 1 }, good],
        ]),
      ],
      'bap',
    )
    expect(pool.map((s) => s.sign)).toEqual(['달밤국수'])
  })

  it('실패했거나 빈 답변이 섞여 있어도 된다', () => {
    const r = result('places-dining', [['달밤국수', { gpt: 1 }, good]])
    r.responses[0] = { ...r.responses[0]!, status: 'failed', response_text: null, entities: [] }
    expect(buildPool(mapo, [r], 'bap')).toHaveLength(1)
  })
})
