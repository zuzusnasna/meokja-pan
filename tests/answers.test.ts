import { describe, expect, it } from 'vitest'
import { answersOf } from '@/lib/board/answers'
import type { Shop } from '@/lib/board/pool'
import type { Asked } from '@/lib/board/repeats'
import { archive, modelsInOrder, regions } from '@/lib/server/boards'

const shop = (sign: string, said: Record<string, number>, quotes: Record<string, string> = {}): Shop => ({
  slug: `${sign}-seoul-mapo`,
  name: sign,
  sign,
  kind: '한식',
  ais: Object.keys(said),
  hits: Object.values(said),
  asked: 4,
  times: Object.values(said).reduce((a, b) => a + b, 0),
  price: 50_000,
  tier: 1,
  fresh: false,
  quotes: Object.entries(quotes).map(([ai, text]) => ({ ai, text, q: 'places-dining--seoul-mapo' })),
})
const first = (ai: string, sign: string) => ({ ai, sign, slug: `${sign}-seoul-mapo` })
const weeks: Asked[] = [
  { week: '2026-12-20', firsts: [first('gpt', '옥동식'), first('claude', '일등식당')] },
  { week: '2026-12-27', firsts: [first('gpt', '역전회관')] },
]

describe('answersOf: 질문 하나에 AI마다 뭐라고 했나', () => {
  const shops = [
    shop('을밀대', { gpt: 1, claude: 1 }, { gpt: '슴슴한 평양냉면집입니다.' }),
    shop('역전회관', { gpt: 2 }, { gpt: '바싹불고기가 대표 메뉴예요.' }),
    shop('마포옥', { gpt: 3 }),
  ]
  const [claude, gpt] = answersOf(shops, weeks, ['claude', 'gpt'])

  it('이번 주에 맨 먼저 댄 집을 붙이고, 이번 주에 답이 없으면 비워 둔다', () => {
    expect(gpt!.first?.sign).toBe('역전회관')
    expect(claude!.first).toBeNull()
  })

  it('그 AI가 부른 집만 많이 부른 순서로 모은다', () => {
    expect(gpt!.calls.map((c) => [c.shop.sign, c.times])).toEqual([
      ['마포옥', 3],
      ['역전회관', 2],
      ['을밀대', 1],
    ])
    expect(claude!.calls.map((c) => c.shop.sign)).toEqual(['을밀대'])
  })

  it('맨 먼저 댄 집을 두고 한 말을 먼저 고르고, 없으면 자주 부른 집을 두고 한 말을 고른다', () => {
    expect(gpt!.quote).toMatchObject({ text: '바싹불고기가 대표 메뉴예요.', shop: { sign: '역전회관' } })
    const other = answersOf([shops[0]!, shops[2]!], weeks, ['gpt'])[0]!
    expect(other.quote).toMatchObject({ text: '슴슴한 평양냉면집입니다.', shop: { sign: '을밀대' } })
    expect(claude!.quote).toBeNull()
  })

  it('맨 먼저 댄 집이 판에 다른 이름으로 올라 있어도 같은 집으로 잇는다', () => {
    const branch = shop('월화식당 본점', { gpt: 1 }, { gpt: '삼겹살이 맛있는 집입니다.' })
    const [said] = answersOf([shops[2]!, branch], [{ week: '2026-12-27', firsts: [first('gpt', '월화식당')] }], ['gpt'])
    expect(said!.home?.sign).toBe('월화식당 본점')
    expect(said!.quote?.shop.sign).toBe('월화식당 본점')
    expect(gpt!.home?.sign).toBe('역전회관')
    expect(claude!.home).toBeNull()
  })

  it('네 주 동안 한 번도 답하지 않은 AI는 뺀다', () => expect(answersOf(shops, weeks, ['gemini', 'gpt']).map((a) => a.ai)).toEqual(['gpt']))
})

describe('저장해 둔 판', () => {
  it('동네와 차림마다 AI 네 곳 넘게 답이 있고, 말은 모두 원문 질문으로 이어진다', () => {
    for (const { slug } of regions)
      for (const menu of ['bap', 'coffee'] as const) {
        const answers = answersOf(archive.pools[slug]![menu], archive.weeks[slug]![menu], modelsInOrder)
        expect(answers.length, `${slug} ${menu}`).toBeGreaterThan(4)
        for (const { quote } of answers) if (quote) expect(quote.q).toMatch(new RegExp(`^places-.+--${slug}$`))
      }
  })
})
