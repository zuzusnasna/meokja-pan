import { describe, expect, it } from 'vitest'
import type { First } from '@/lib/board/firsts'
import { kinOf, metOf, pairOf, pairsOf } from '@/lib/board/pairs'
import type { Asked } from '@/lib/board/repeats'
import { faceOf } from '@/lib/ais'
import { archive, modelsInOrder as models } from '@/lib/server/boards'

const f = (ai: string, sign: string, slug = `${sign}-slug`): First => ({ ai, slug, sign })
const week = (n: number, ...firsts: First[]): Asked => ({ week: `2026-12-0${n}`, firsts })

describe('pairsOf: 두 AI가 맨 먼저 댄 집이 얼마나 같았나', () => {
  it('같은 주에 같은 동네를 물었을 때 둘 다 답한 것만 견준다', () => {
    const got = pairsOf(
      [
        [week(1, f('gpt', '가집'), f('claude', '가집'), f('gemini', '나집')), week(2, f('gpt', '가집'), f('claude', '다집'))],
        [week(1, f('gpt', '라집'), f('claude', '라집'))],
      ],
      ['gpt', 'claude', 'gemini'],
    )
    expect(got).toEqual([
      { a: 'gpt', b: 'claude', asked: 3, same: 2 },
      { a: 'gpt', b: 'gemini', asked: 1, same: 0 },
      { a: 'claude', b: 'gemini', asked: 1, same: 0 },
    ])
  })

  it('주소가 달라도 같은 집이면 같은 답으로 친다', () => {
    expect(pairsOf([[week(1, f('gpt', '김네집 평택본점', 'a'), f('claude', '김네집', 'b'))]], ['gpt', 'claude'])[0]).toMatchObject({ asked: 1, same: 1 })
  })

  it('짝은 어느 쪽을 먼저 적어도 찾는다', () => {
    const pairs = pairsOf([[week(1, f('gpt', '가집'), f('claude', '가집'))]], ['gpt', 'claude'])
    expect(pairOf(pairs, 'claude', 'gpt')).toBe(pairs[0])
    expect(pairOf(pairs, 'claude', 'corn')).toBeNull()
  })
})

describe('같은 회사의 AI끼리', () => {
  const [ham, fish, corn, snail, tuna] = ['google/ai-overview', 'google/gemini-3', 'naver/ai-briefing', 'naver/ai-tab', 'openai/gpt-6'] as const
  const all = [
    [week(1, f(ham, '가집'), f(fish, '가집'), f(corn, '나집'), f(snail, '다집'), f(tuna, '가집'))],
    [week(1, f(ham, '라집'), f(fish, '마집'), f(corn, '바집'), f(snail, '사집'), f(tuna, '라집')), week(2, f(corn, '아집'), f(snail, '아집'))],
    [week(1, f(corn, '차집'), f(snail, '카집'))],
  ]

  it('회사가 같은 짝만, 적게 맞은 짝부터 고른다', () => {
    const kin = kinOf(pairsOf(all, [ham, fish, corn, snail, tuna]))
    expect(kin.map((p) => [p.a, p.b, p.same, p.asked])).toEqual([
      [corn, snail, 1, 4],
      [ham, fish, 1, 2],
    ])
  })

  it('같은 집을 댄 것이 언제 어느 동네의 무슨 집이었는지 찾는다', () => {
    const regions = { mapo: all[0]!, busan: all[1]!, jeonju: all[2]! }
    expect(metOf(regions, corn, snail)).toEqual([{ region: 'busan', week: '2026-12-02', sign: '아집' }])
    expect(metOf(regions, corn, tuna)).toEqual([])
  })
})

describe('저장해 둔 네 주의 답', () => {
  const pairs = pairsOf(
    Object.values(archive.weeks).map((w) => w.bap),
    models,
  )
  const id = (can: string) => models.find((m) => faceOf(m).can === can)!
  it('AI 여섯이면 짝은 열다섯이고, 동네 75곳을 네 번 물었으니 많아야 300번이다', () => {
    expect(pairs).toHaveLength(15)
    for (const p of pairs) expect(p.asked).toBeLessThanOrEqual(300)
  })
  it('12월에 네이버의 두 AI가 같은 밥집을 맨 먼저 댄 것은 293번 가운데 한 번이다', () => {
    if (archive.week !== '2026-12-27') return
    expect(pairOf(pairs, id('corn'), id('snail'))).toMatchObject({ asked: 293, same: 1 })
    expect(pairOf(pairs, id('tuna'), id('fish'))).toMatchObject({ asked: 299, same: 56 })
    expect(kinOf(pairs).map((p) => [faceOf(p.a).can, faceOf(p.b).can].sort())).toEqual([
      ['corn', 'snail'],
      ['fish', 'ham'],
    ])
    const met = metOf(Object.fromEntries(Object.entries(archive.weeks).map(([region, w]) => [region, w.bap])), id('corn'), id('snail'))
    expect(met).toEqual([{ region: 'seoul-seodaemun', week: '2026-12-06', sign: '왕건카레' }])
  })
})
