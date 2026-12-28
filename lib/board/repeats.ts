import type { ApiResult } from '../genrank/types.ts'
import { ASKED, sameShop, type First } from './firsts.ts'
import { shopKey } from './names.ts'
import { callersIn, leafOf, type Menu, type Place } from './pool.ts'

/** 한 주에 같은 질문을 하고 AI마다 맨 먼저 들은 집 */
export interface Asked {
  /** 측정한 주의 일요일 */
  week: string
  firsts: First[]
}

/** GenRank.com은 매주 한 번 묻는다. 최근 네 번을 견준다. */
export const TIMES = 4

/** 주소가 다르거나 이름을 조금 다르게 적었어도 같은 집인지 */
export const same = (a: Pick<First, 'slug' | 'sign'>, b: Pick<First, 'slug' | 'sign'>) => a.slug === b.slug || sameShop(shopKey(a.sign), shopKey(b.sign))

/** 지난 답에 이번 답을 잇는다. 주마다 다르게 적은 같은 집은 가장 새 이름으로 맞춘다. */
export function follow(past: Asked[], now: Asked): Asked[] {
  const before = past
    .filter((p) => p.week < now.week)
    .sort((a, b) => (a.week < b.week ? -1 : 1))
    .slice(1 - TIMES)
  return [
    ...before.map((p) => ({
      week: p.week,
      firsts: p.firsts.map((f) => {
        const known = now.firsts.find((n) => same(n, f))
        return known ? { ai: f.ai, slug: known.slug, sign: known.sign } : f
      }),
    })),
    now,
  ]
}

/** 한 AI에게 되풀이해 물은 결과 */
export interface Row {
  ai: string
  /** 주마다 맨 먼저 부른 집. 답을 받지 못한 주는 null */
  picks: (First | null)[]
  answers: number
  /** 부른 집이 모두 몇 곳인지. 1이면 물을 때마다 같은 집을 불렀다 */
  kinds: number
}

export const rowsOf = (weeks: Asked[], models: string[]): Row[] =>
  models.flatMap((ai) => {
    const picks = weeks.map((w) => w.firsts.find((f) => f.ai === ai) ?? null)
    const said = picks.filter((p) => p !== null)
    return said.length === 0 ? [] : [{ ai, picks, answers: said.length, kinds: new Set(said.map((p) => p.slug)).size }]
  })

interface Count {
  /** 네 번을 다 답한 짝(동네 × AI)의 수 */
  asked: number
  /** 그 가운데 네 번 내내 같은 집을 맨 먼저 부른 짝 */
  kept: number
  /** 네 번 다 다른 집을 부른 짝 */
  changed: number
}

export interface Sway extends Count {
  by: Record<string, Count>
}

/** 동네마다 되풀이한 결과를 모두 합친다. */
export function swayOf(all: Asked[][]): Sway {
  const sway: Sway = { asked: 0, kept: 0, changed: 0, by: {} }
  for (const weeks of all) {
    if (weeks.length < TIMES) continue
    for (const { ai, answers, kinds } of rowsOf(weeks, [...new Set(weeks.flatMap((w) => w.firsts.map((f) => f.ai)))])) {
      if (answers < TIMES) continue
      for (const c of [sway, (sway.by[ai] ??= { asked: 0, kept: 0, changed: 0 })]) {
        c.asked++
        if (kinds === 1) c.kept++
        if (kinds === TIMES) c.changed++
      }
    }
  }
  return sway
}

export interface Heard {
  slug: string
  sign: string
  times: number
}

/** 같은 질문을 되풀이했을 때 같은 집이 얼마나 다시 나왔나 */
export interface Echo {
  /** 한 동네에서 물은 횟수. AI 여섯 곳에 네 번씩이면 24 */
  asks: number
  /** 한 번이라도 나온 집 */
  total: number
  /** 딱 한 번 나오고 만 집 */
  once: number
  /** 물을 때마다 빠짐없이 나온 집 */
  always: number
  /** 가장 많이 나온 다섯 집 */
  top: Heard[]
}

const most = <T extends Heard>(list: T[]) => [...list].sort((a, b) => b.times - a.times).slice(0, 5)

export const echoOf = (shops: Heard[], asks: number): Echo => ({
  asks,
  total: shops.length,
  once: shops.filter((s) => s.times === 1).length,
  always: shops.filter((s) => s.times >= asks).length,
  top: most(shops),
})

/** 그 동네 맛집이나 카페를 물은 답에 나온 집을 모두 센다. 판에 오르지 않은 집도 들어간다. */
export function echoIn(place: Place, results: ApiResult[], menu: Menu): Echo {
  const asked = results.filter((r) => leafOf(r.question.slug) === ASKED[menu])
  const trials = new Map(asked.flatMap((r) => r.cells_4w.cells.map((c) => [c.model_id, c.trials] as const)))
  return echoOf(
    callersIn(place, asked, menu).map(({ slug, sign, times }) => ({ slug, sign, times })),
    [...trials.values()].reduce((sum, n) => sum + n, 0),
  )
}

/** 모든 동네를 합친다. */
export function echoAll(places: [region: string, echo: Echo][]) {
  const add = (of: 'total' | 'once' | 'always') => places.reduce((sum, [, e]) => sum + e[of], 0)
  return {
    asks: Math.max(0, ...places.map(([, e]) => e.asks)),
    total: add('total'),
    once: add('once'),
    always: add('always'),
    top: most(places.flatMap(([region, e]) => e.top.map((s) => ({ region, ...s })))),
  }
}
