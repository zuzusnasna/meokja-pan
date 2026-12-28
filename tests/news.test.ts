import { describe, expect, it } from 'vitest'
import { movesOf, tallyOf } from '../lib/board/news.ts'
import type { Shop } from '../lib/board/pool.ts'

describe('소식에 쓸 수를 센다', () => {
  it('AI 몇 곳이 불렀는지, 누가 혼자 불렀는지 나눠 센다', () => {
    const t = tallyOf([['gpt'], ['gpt', 'claude'], new Set(['claude']), ['claude', 'claude'], []])
    expect(t.total).toBe(4)
    expect(t.by.slice(0, 3)).toEqual([0, 3, 1])
    expect(t.called).toEqual({ gpt: 2, claude: 3 })
    expect(t.solo).toEqual({ gpt: 1, claude: 2 })
  })
})

describe('땅값 오르내림', () => {
  const pool = (prices: Record<string, number>) => Object.entries(prices).map(([slug, price]) => ({ slug, price }) as Shop)
  const board = (bap: Record<string, number>) => ({ mapo: { bap: pool(bap), coffee: [] } })

  it('두 주 모두 판에 오른 집만 견주고 그대로인 집은 뺀다', () => {
    const moves = movesOf(board({ a: 20_000, b: 50_000, c: 30_000, gone: 90_000 }), board({ a: 60_000, b: 40_000, c: 30_000, new: 99_000 }))
    expect(moves.map((m) => [m.slug, m.to - m.from])).toEqual([
      ['a', 40_000],
      ['b', -10_000],
    ])
  })
  it('오른 집은 많이 오른 순서, 내린 집은 끝으로 갈수록 많이 내린 순서다', () => {
    const old = board({ a: 10, b: 10, c: 10, d: 10, e: 10 })
    const now = board({ a: 11, b: 14, c: 9, d: 5, e: 12 })
    expect(movesOf(old, now, 2).map((m) => m.slug)).toEqual(['b', 'e', 'c', 'd'])
  })
  it('새로 생긴 동네는 견줄 것이 없다', () => {
    expect(movesOf({}, board({ a: 1 }))).toEqual([])
  })
})
