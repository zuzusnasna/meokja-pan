import { describe, expect, it } from 'vitest'
import { deal } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'
import { boardSeed, dealWith, fillNames, seatTable } from '@/lib/game/table'

const AIS = ['openai/gpt-6-luna', 'anthropic/claude-haiku-5.5', 'google/gemini-3.5-flash-lite', 'serpapi/naver-ai-overview']
const pool: Shop[] = Array.from({ length: 20 }, (_, i) => ({
  slug: `s${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: AIS.slice(0, 1 + (i % 4)),
  hits: [1 + i],
  asked: 4,
  times: 1 + i,
  price: 21_000 + i * 5_000,
  tier: Math.floor(i / 5) as Tier,
  fresh: false,
  quotes: [],
}))

describe('자리 앉히기', () => {
  it('빈 이름은 말 이름으로 부르고 겹치면 번호를 붙인다', () => {
    expect(fillNames(['', '민수', '민수', ' '], 4)).toEqual(['만두', '민수', '민수2', '고추'])
    expect(fillNames(['여섯자넘는이름입니다'], 1)).toEqual(['여섯자넘는이'])
    expect(fillNames([], 2)).toEqual(['만두', '뚝배기'])
  })

  it('늘 네 자리이고 사람이 먼저, 남는 자리는 AI다', () => {
    const board = deal(pool, 3)
    for (const count of [1, 2, 3, 4]) {
      const { seats } = seatTable(board, [], count, AIS.slice(0, 4 - count), 77)
      expect(seats.map((s) => s.kind)).toEqual([...Array(count).fill('human'), ...Array(4 - count).fill('ai')])
      expect(new Set(seats.map((s) => s.piece)).size).toBe(4)
      expect(
        seats.flatMap((s) => s.ai ?? []),
        '미리 보여 준 AI가 그 순서로 앉는다',
      ).toEqual(AIS.slice(0, 4 - count))
    }
  })

  it('사람 순서는 판마다 섞인다', () => {
    const board = deal(pool, 3)
    const first = new Set(Array.from({ length: 40 }, (_, seed) => seatTable(board, ['가', '나', '다', '라'], 4, [], seed * 101).seats[0]!.name))
    expect(first).toEqual(new Set(['가', '나', '다', '라']))
  })

  it('지난번에 쏜 사람이 이번에도 앉으면 맨 먼저 묻는다', () => {
    const board = deal(pool, 3)
    const firsts = (first: string | null) =>
      new Set(Array.from({ length: 20 }, (_, seed) => seatTable(board, ['가', '나', '다'], 3, AIS.slice(0, 1), seed * 101, first).seats[0]!.name))
    expect(firsts('나')).toEqual(new Set(['나']))
    expect(firsts('없는사람').size, '앉지 않은 사람이면 그대로 섞는다').toBe(3)
  })

  it('같은 동네, 날, 차림, 번호면 같은 판이다', () => {
    expect(boardSeed('seoul-mapo', '2026-12-27', 'bap', 1)).toBe(boardSeed('seoul-mapo', '2026-12-27', 'bap', 1))
    expect(boardSeed('seoul-mapo', '2026-12-27', 'bap', 1), '다음 날에는 다른 판이 깔린다').not.toBe(boardSeed('seoul-mapo', '2026-12-28', 'bap', 1))
    expect(boardSeed('seoul-mapo', '2026-12-27', 'bap', 1)).not.toBe(boardSeed('seoul-mapo', '2026-12-27', 'coffee', 1))
  })

  it('고른 가게가 나오는 가장 앞 번호의 판을 찾는다', () => {
    const seedOf = (n: number) => boardSeed('seoul-mapo', '2026-12-27', 'bap', n)
    const has = (n: number, slug: string) => deal(pool, seedOf(n)).shops.some((s) => s.slug === slug)
    for (const { slug } of pool) {
      const n = dealWith(pool, slug, seedOf)
      expect(has(n, slug)).toBe(true)
      for (let i = 1; i < n; i++) expect(has(i, slug)).toBe(false)
    }
    expect(dealWith(pool, '없는집', seedOf), '없는 집이면 첫 판을 깐다').toBe(1)
  })
})
