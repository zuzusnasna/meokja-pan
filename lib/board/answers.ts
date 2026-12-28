import type { First } from './firsts.ts'
import type { Shop, ShopQuote } from './pool.ts'
import { rowsOf, same, type Asked } from './repeats.ts'

/** 질문 하나에 AI 한 곳이 한 답 */
export interface Answer {
  ai: string
  /** 이번 주에 맨 먼저 댄 집. 이번 주 답이 없으면 null */
  first: First | null
  /** 맨 먼저 댄 집이 판에도 올라 있으면 그 가게 */
  home: Shop | null
  /** 판에 오른 집 가운데 네 주 동안 이 AI가 부른 집. 많이 부른 순서다 */
  calls: { shop: Shop; times: number }[]
  /** 이 AI가 한 소개 문장 하나 */
  quote: (ShopQuote & { shop: Shop }) | null
}

/** AI마다 맨 먼저 댄 집, 자주 부른 집, 한 말을 모은다. 네 주 동안 한 번도 답하지 않은 AI는 뺀다. */
export const answersOf = (shops: Shop[], weeks: Asked[], models: string[]): Answer[] =>
  rowsOf(weeks, models).map(({ ai, picks }) => {
    const first = picks.at(-1) ?? null
    const calls = shops
      .map((shop) => ({ shop, times: shop.hits[shop.ais.indexOf(ai)] ?? 0 }))
      .filter((c) => c.times > 0)
      .sort((a, b) => b.times - a.times || b.shop.price - a.shop.price)
    const told = calls.flatMap(({ shop }) => shop.quotes.filter((q) => q.ai === ai).map((q) => ({ ...q, shop })))
    const home = (first && shops.find((s) => same(s, first))) ?? null
    return { ai, first, home, calls, quote: told.find((q) => q.shop === home) ?? told[0] ?? null }
  })
