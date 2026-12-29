import { describe, expect, it } from 'vitest'
import { deal, hash, LAYOUT, rng, SHOP_CELLS } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'

export const shop = (i: number, tier: Tier, over: Partial<Shop> = {}): Shop => ({
  slug: `shop-${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: ['gpt'],
  hits: [1],
  asked: 4,
  times: 1,
  price: 20_000 + tier * 30_000 + i * 1000,
  tier,
  fresh: false,
  quotes: [{ ai: 'gpt', text: '진한 국물이 좋습니다.', q: 'places-dining--x' }],
  ...over,
})
export const pool = Array.from({ length: 20 }, (_, i) => shop(i, Math.floor(i / 5) as Tier))

describe('LAYOUT: 판의 모양', () => {
  it('16칸이고 모퉁이 넷 사이에 가게가 셋씩 있다', () => {
    expect(LAYOUT).toHaveLength(16)
    expect([0, 4, 8, 12].map((i) => LAYOUT[i])).toEqual(['start', 'wait', 'party', 'taxi'].map((corner) => ({ kind: 'corner', corner })))
    for (const side of [0, 1, 2, 3]) expect(LAYOUT.slice(side * 4 + 1, side * 4 + 4)).toEqual([0, 1, 2].map((i) => ({ kind: 'shop', shop: side * 3 + i })))
  })
  it('가게 번호로 칸을 찾는다', () => SHOP_CELLS.forEach((cell, i) => expect(LAYOUT[cell]).toEqual({ kind: 'shop', shop: i })))
})

describe('deal: 판 깔기', () => {
  it('등급마다 세 집씩, 변을 따라 점점 비싸진다', () => {
    const b = deal(pool, 1)
    expect(b.shops).toHaveLength(12)
    expect(b.shops.map((s) => s.tier)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3])
    for (const side of [0, 3, 6, 9]) expect(b.shops[side]!.price).toBeLessThanOrEqual(b.shops[side + 2]!.price)
    expect(new Set(b.shops.map((s) => s.slug)).size).toBe(12)
  })
  it('씨앗이 같으면 같은 판, 다르면 다른 판이다', () => {
    expect(deal(pool, 7)).toEqual(deal(pool, 7))
    const signs = (seed: number) =>
      deal(pool, seed)
        .shops.map((s) => s.sign)
        .join()
    expect(new Set([1, 2, 3, 4, 5].map(signs)).size).toBeGreaterThan(3)
  })
  it('판돈은 땅값 평균의 2.2배, 월급은 판돈의 5분의 1이며 만원 단위다', () => {
    const b = deal(pool, 3)
    const mean = b.shops.reduce((a, s) => a + s.price, 0) / 12
    expect(b.cash).toBe(Math.round((mean * 2.2) / 10_000) * 10_000)
    expect(b.salary).toBe(Math.round(b.cash / 5 / 10_000) * 10_000)
  })
  it('비싼 집이 섞인 판에서도 첫 차례에 나온 집은 어느 집이든 살 수 있다', () => {
    const dear = pool.map((s) => (s.slug === 'shop-19' ? { ...s, price: 171_000 } : s))
    const boards = Array.from({ length: 40 }, (_, seed) => deal(dear, seed)).filter((b) => b.shops.some((s) => s.price === 171_000))
    expect(boards.length).toBeGreaterThan(10)
    for (const b of boards) expect(b.cash).toBe(180_000)
  })
  it('후보가 열둘보다 적으면 깔지 않는다', () => expect(() => deal(pool.slice(0, 11), 1)).toThrow())
})

describe('rng', () => {
  it('0 이상 1 미만의 같은 수열을 낸다', () => {
    const a = rng(42),
      b = rng(42)
    const xs = Array.from({ length: 100 }, () => a())
    expect(xs).toEqual(Array.from({ length: 100 }, () => b()))
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
  })
  it('글자로 씨앗을 만든다', () => expect(hash('seoul-mapo:2026-12-27')).not.toBe(hash('seoul-mapo:2027-01-03')))
})
