import { currentIds } from '../ais.ts'
import type { ApiResult } from '../genrank/types.ts'
import { isShop, shopKey, signName } from './names.ts'
import { leafOf, type Menu, type Place } from './pool.ts'

/** 한 AI가 "○○ 맛집 추천해 줘"에 맨 먼저 부른 집 */
export interface First {
  ai: string
  /** GenRank.com 항목 주소 */
  slug: string
  sign: string
}

/** 되풀이한 답을 견줄 때 보는 질문. '○○ 맛집 추천해 줘'와 '○○ 카페 추천해 줘'다 */
export const ASKED: Record<Menu, string> = { bap: 'places-dining', coffee: 'places-cafes' }

/** 이 판을 깐 질문의 GenRank.com 주소. questions는 그 동네에서 묻는 질문들이다 */
export const questionOf = (questions: string[], menu: Menu) => questions.find((q) => leafOf(q) === ASKED[menu])

/** 이름 하나가 다른 이름을 품고 있으면 한 집으로 본다. 두 글자는 우연히 겹칠 수 있어 뺀다. */
export const sameShop = (a: string, b: string) => {
  const [short, long] = a.length < b.length ? [a, b] : [b, a]
  return short === long || (short.length > 2 && (long.startsWith(short) || long.endsWith(short)))
}

/** AI마다 맨 먼저 부른 집. 시장 골목이나 체인점이 먼저 나왔으면 그다음 집을 본다. */
export function firstsOf(place: Place, results: ApiResult[], menu: Menu): First[] {
  const asked = results.find((r) => leafOf(r.question.slug) === ASKED[menu])
  if (!asked) return []
  const idOf = currentIds(asked.models.map((m) => m.model_id))
  const shops: { key: string; slug: string; sign: string }[] = []
  const said = asked.responses.flatMap((a) => {
    const [e] = a.status === 'ok' ? a.entities.filter((x) => x.rank !== null && isShop(x.name)).sort((x, y) => x.rank! - y.rank!) : []
    if (!e) return []
    const now = { key: shopKey(e.name, place.places), slug: e.slug, sign: signName(e.name, place.places) }
    const known = shops.find((s) => sameShop(s.key, now.key))
    if (!known) shops.push(now)
    // 같은 집을 다르게 적었으면 짧은 이름으로 맞춘다.
    else if (now.key.length < known.key.length) Object.assign(known, now)
    return [{ ai: idOf(a.model_id), shop: known ?? now }]
  })
  return said.map(({ ai, shop }) => ({ ai, slug: shop.slug, sign: shop.sign }))
}

export const kindsOf = (firsts: First[]) => new Set(firsts.map((f) => f.slug)).size

export interface Spread {
  /** 두 곳 넘게 답한 동네 */
  places: number
  /** AI가 모두 같은 집을 부른 동네 */
  same: number
  /** AI가 모두 다른 집을 부른 동네 */
  apart: number
  /** by[n] = 맨 먼저 부른 집이 n곳으로 갈린 동네의 수 */
  by: number[]
}

/** 동네마다 답이 얼마나 갈렸는지 센다. */
export function spreadOf(all: First[][]): Spread {
  const heard = all.filter((f) => f.length > 1)
  const by = Array.from({ length: Math.max(0, ...heard.map(kindsOf)) + 1 }, () => 0)
  for (const f of heard) by[kindsOf(f)]!++
  return { places: heard.length, same: by[1] ?? 0, apart: heard.filter((f) => kindsOf(f) === f.length).length, by }
}
