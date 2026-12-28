import { currentIds } from '../ais.ts'
import type { ApiResult } from '../genrank/types.ts'
import { isShop, shopKey, signName } from './names.ts'
import { bestQuote } from './quotes.ts'

export type Menu = 'bap' | 'coffee'
export type Tier = 0 | 1 | 2 | 3

export interface ShopQuote {
  /** 말한 AI의 model_id */
  ai: string
  text: string
  /** 이 답변이 실린 GenRank.com 질문 */
  q: string
}

export interface Shop {
  /** GenRank.com 항목 주소 */
  slug: string
  name: string
  sign: string
  kind: string
  /** 최근 4주 안에 이 집을 부른 AI */
  ais: string[]
  /** ais와 같은 순서로, 그 AI가 부른 횟수 */
  hits: number[]
  /** AI 한 곳에 물은 횟수. 이 집이 나온 질문마다 네 번씩이다 */
  asked: number
  /** 최근 4주 동안 불린 횟수. hits를 모두 더한 값이다 */
  times: number
  price: number
  tier: Tier
  /** 이번 주에 처음 이름이 나온 집 */
  fresh: boolean
  quotes: ShopQuote[]
}

export interface Place {
  slug: string
  /** 상호 끝에 붙었을 때 떼어 낼 동네 이름들 */
  places: string[]
}

const LEAVES: Record<Menu, Record<string, string>> = {
  bap: {
    'places-dining': '식당',
    'places-dining-korean': '한식',
    'places-dining-western': '양식',
    'places-dining-chinese': '중식',
    'places-dining-japanese': '일식',
  },
  coffee: { 'places-cafes': '카페' },
}

/** 식당 질문의 답에 섞여 나온 카페는 밥판에 올리지 않는다. */
const NOT_A_MEAL = /카페|커피|베이커리|제과|제빵소|베이글|디저트|티하우스|찻집|coffee|cafe|café|bakery|roaster/i
const SAID_NOT_A_MEAL = /(?:카페|커피|디저트|베이커리|쿠키|케이크|빵|마카롱|찻)\s?(?:가게|전문점|맛집|집|숍|카페)?(?:입니다|예요|이에요|이다|로[,\s]|으로)/

/** 등급마다 넉넉히 담아 두고 판을 깔 때마다 등급별로 세 집씩 뽑는다. */
export const POOL_SIZE: Record<Menu, number> = { bap: 20, coffee: 16 }

export const priceOf = (ais: number, times: number) => ais * 20_000 + times * 1_000

export const leafOf = (questionSlug: string) => questionSlug.split('--')[0]!

/** 이 동네 판을 만들 때 필요한 질문 주소. */
export const questionsFor = (region: string, published: string[]) =>
  [...Object.keys(LEAVES.bap), ...Object.keys(LEAVES.coffee)].filter((l) => published.includes(l)).map((l) => `${l}--${region}`)

interface Draft {
  key: string
  spellings: Map<string, { name: string; slug: string; times: number }>
  /** 질문마다, AI마다 부른 횟수 */
  said: Map<string, Map<string, number>>
  /** 질문마다 AI 한 곳에 물은 횟수 */
  trials: Map<string, number>
  thisWeek: number
  kinds: Map<string, number>
  quotes: (ShopQuote & { score: number })[]
}

function collect(place: Place, results: ApiResult[], menu: Menu): Draft[] {
  const drafts = new Map<string, Draft>()
  const idOf = currentIds(results.flatMap((r) => r.models.map((m) => m.model_id)))
  for (const r of results) {
    const kind = LEAVES[menu][leafOf(r.question.slug)]
    if (!kind) continue
    const byId = new Map(r.entities.map((e) => [e.id, e]))

    for (const c of r.cells_4w.cells) {
      const e = c.mentions > 0 ? byId.get(c.entity_id) : undefined
      if (!e || !isShop(e.name) || (menu === 'bap' && NOT_A_MEAL.test(e.name))) continue
      const key = shopKey(e.name, place.places)
      if (key.length < 2) continue
      let d = drafts.get(key)
      if (!d) drafts.set(key, (d = { key, spellings: new Map(), said: new Map(), trials: new Map(), thisWeek: 0, kinds: new Map(), quotes: [] }))
      const s = d.spellings.get(e.name) ?? { name: e.name, slug: e.slug, times: 0 }
      s.times += c.mentions
      d.spellings.set(e.name, s)
      const q = r.question.slug
      const said = d.said.get(q) ?? new Map<string, number>()
      const ai = idOf(c.model_id)
      const trials = Math.max(c.trials, d.trials.get(q) ?? 0)
      // 한 답에 같은 집이 두 이름으로 나오면 물은 횟수보다 많아진다
      said.set(ai, Math.min((said.get(ai) ?? 0) + c.mentions, trials))
      d.said.set(q, said)
      d.trials.set(q, trials)
      d.kinds.set(kind, (d.kinds.get(kind) ?? 0) + c.mentions)
    }

    for (const a of r.responses) {
      if (a.status !== 'ok' || !a.response_text) continue
      const names = a.entities.map((e) => e.name)
      const seen = new Set<string>()
      for (const e of a.entities) {
        const d = drafts.get(shopKey(e.name, place.places))
        if (!d || seen.has(d.key)) continue
        seen.add(d.key)
        d.thisWeek++
        const q = bestQuote(a.response_text, e.name, names)
        if (q) d.quotes.push({ ai: idOf(a.model_id), text: q.text, q: r.question.slug, score: q.score })
      }
    }
  }
  return [...drafts.values()]
}

/** 식당 질문보다 카페 질문에서 더 자주 불린 집은 카페로 보고 밥판에서 뺀다. */
function candidates(place: Place, results: ApiResult[], menu: Menu): Draft[] {
  const found = collect(place, results, menu)
  if (menu === 'coffee') return found
  const asCafe = new Map(collect(place, results, 'coffee').map((d) => [d.key, timesOf(d)]))
  return found.filter((d) => timesOf(d) > (asCafe.get(d.key) ?? 0) && !d.quotes.some((q) => SAID_NOT_A_MEAL.test(q.text)))
}

/** AI마다 모든 질문에서 부른 횟수 */
function hitsOf(d: Draft): Map<string, number> {
  const all = new Map<string, number>()
  for (const said of d.said.values()) for (const [ai, n] of said) all.set(ai, (all.get(ai) ?? 0) + n)
  return new Map([...all].sort(([a], [b]) => (a < b ? -1 : 1)))
}

const timesOf = (d: Draft) => [...hitsOf(d).values()].reduce((sum, n) => sum + n, 0)

/** 답변에 나온 가게마다 부른 AI와 횟수. 판에 오르지 않은 집까지 모두 담는다. */
export const callersIn = (place: Place, results: ApiResult[], menu: Menu) =>
  candidates(place, results, menu).map((d) => {
    const { slug, name } = spellingOf(d)
    return { slug, sign: signName(name, place.places), ais: [...hitsOf(d).keys()], times: timesOf(d) }
  })

const spellingOf = (d: Draft) => [...d.spellings.values()].sort((a, b) => b.times - a.times || a.name.length - b.name.length)[0]!

function finish(d: Draft, place: Place): Shop & { score: number } {
  const spelling = spellingOf(d)
  const hits = hitsOf(d)
  const times = timesOf(d)
  const kinds = [...d.kinds].sort((a, b) => b[1] - a[1])
  const kind = (kinds.find(([k]) => k !== '식당') ?? kinds[0]!)[0]
  const best = new Map<string, Draft['quotes'][number]>()
  for (const q of d.quotes) if (q.score > (best.get(q.ai)?.score ?? -1)) best.set(q.ai, q)
  const quotes = [...best.values()].sort((a, b) => b.score - a.score || (a.ai < b.ai ? -1 : 1)).slice(0, 3)
  return {
    slug: spelling.slug,
    name: spelling.name,
    sign: signName(spelling.name, place.places),
    kind,
    ais: [...hits.keys()],
    hits: [...hits.values()],
    asked: [...d.trials.values()].reduce((sum, n) => sum + n, 0),
    times,
    price: priceOf(hits.size, times),
    tier: 0,
    fresh: times === d.thisWeek,
    quotes: quotes.map(({ ai, text, q }) => ({ ai, text, q })),
    score: quotes[0]?.score ?? 0,
  }
}

/** 비싼 순서로 줄 세운 뒤 네 등급으로 나눈다. 맨 아래는 AI 한 곳만 아는 골목집이다. */
export function buildPool(place: Place, results: ApiResult[], menu: Menu): Shop[] {
  const taken: string[] = []
  const overlaps = (key: string) => taken.some((t) => t.startsWith(key) || key.startsWith(t) || t.endsWith(key) || key.endsWith(t))
  const all = candidates(place, results, menu)
    .map((d) => ({ key: d.key, shop: finish(d, place) }))
    .sort((a, b) => b.shop.price - a.shop.price || b.shop.score - a.shop.score || (a.key < b.key ? -1 : 1))
    .filter(({ key }) => (overlaps(key) ? false : (taken.push(key), true)))
    .map(({ shop }) => shop)

  const per = POOL_SIZE[menu] / 4
  const alley = all
    .filter((s) => s.ais.length === 1 && s.quotes.length > 0)
    .sort((a, b) => b.score - a.score || Number(b.fresh) - Number(a.fresh) || (a.slug < b.slug ? -1 : 1))
    .slice(0, per)

  // 소개 문장이 있는 집을 먼저 올리되, 여러 AI가 부른 집이면 문장이 없어도 올린다.
  const weight = (s: Shop) => s.price - (s.quotes.length > 0 ? 0 : 25_000)
  const known = all.filter((s) => !alley.includes(s)).sort((a, b) => weight(b) - weight(a))
  const upper = known.slice(0, per * 2)
  const middle = spread(
    known.slice(per * 2).filter((s) => s.ais.length > 1 && s.quotes.length > 0),
    per,
  )
  const chosen = [...alley, ...upper, ...middle]
  for (const s of known) {
    if (chosen.length >= per * 4) break
    if (!chosen.includes(s)) chosen.push(s)
  }

  return chosen
    .sort((a, b) => a.price - b.price || a.ais.length - b.ais.length || (a.slug < b.slug ? -1 : 1))
    .map(({ score: _score, ...s }, i) => ({ ...s, tier: Math.min(3, Math.floor((i * 4) / Math.max(chosen.length, 4))) as Tier }))
}

/** 줄 세운 목록에서 고르게 띄어 n개를 뽑는다. */
function spread<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list
  return Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]!)
}
