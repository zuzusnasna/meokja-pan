import type { Shop } from './pool.ts'

export type Corner = 'start' | 'wait' | 'party' | 'taxi'
export type Cell = { kind: 'corner'; corner: Corner } | { kind: 'shop'; shop: number }

/** 오른쪽 아래 '출발'에서 시계 방향으로 한 바퀴. 모퉁이 넷 사이에 가게가 셋씩 있다. */
export const LAYOUT: readonly Cell[] = (['start', 'wait', 'party', 'taxi'] as const).flatMap((corner, side): Cell[] => [
  { kind: 'corner', corner },
  ...[0, 1, 2].map((i): Cell => ({ kind: 'shop', shop: side * 3 + i })),
])

/** 가게 번호 → 칸 번호 */
export const SHOP_CELLS: readonly number[] = Array.from({ length: 12 }, (_, i) => LAYOUT.findIndex((c) => c.kind === 'shop' && c.shop === i))

export interface Board {
  shops: Shop[]
  /** 처음 나눠 갖는 돈 */
  cash: number
  /** 출발을 지날 때 받는 돈 */
  salary: number
}

/** 같은 씨앗이면 언제나 같은 수열을 내는 난수(mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const tenThousand = (n: number) => Math.round(n / 10_000) * 10_000

/** 등급마다 세 집을 뽑아 네 변에 놓는다. 판돈은 이 판 땅값 평균의 2.2배이되 가장 비싼 집은 살 수 있게 주고, 월급은 판돈의 5분의 1이다. */
export function deal(pool: Shop[], seed: number): Board {
  if (pool.length < 12) throw new Error(`판을 깔기에 가게가 모자랍니다: ${pool.length}곳`)
  const next = rng(seed)
  const shops = [0, 1, 2, 3].flatMap((tier) => {
    const rest = pool.filter((s) => s.tier === tier)
    const picked: Shop[] = []
    while (picked.length < 3 && rest.length > 0) picked.push(rest.splice(Math.floor(next() * rest.length), 1)[0]!)
    return picked.sort((a, b) => a.price - b.price || (a.slug < b.slug ? -1 : 1))
  })
  const dearest = Math.max(...shops.map((s) => s.price))
  const cash = Math.max(tenThousand((shops.reduce((sum, s) => sum + s.price, 0) / shops.length) * 2.2), Math.ceil(dearest / 10_000) * 10_000)
  return { shops, cash, salary: Math.max(10_000, tenThousand(cash / 5)) }
}
