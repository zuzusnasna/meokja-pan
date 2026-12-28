import type { Menu, Shop } from './pool.ts'

/** 한 주 동안 AI들이 부른 가게를 모두 센 수. 판에 오르지 않은 집까지 센다. */
export interface Tally {
  total: number
  /** by[n]은 AI n곳이 부른 집의 수 */
  by: number[]
  /** AI마다 부른 집의 수 */
  called: Record<string, number>
  /** 그 가운데 다른 AI는 부르지 않은 집의 수 */
  solo: Record<string, number>
}

/** 지난번 판과 이번 판에 모두 오른 집의 땅값 */
export interface Move {
  region: string
  menu: Menu
  slug: string
  from: number
  to: number
}

export interface News {
  tally: Record<Menu, Tally>
  /** 땅값을 견준 지난 측정 주. 처음이면 null */
  before: string | null
  moves: Move[]
}

/** 가게마다 부른 AI의 목록을 받아 센다. */
export function tallyOf(callers: Iterable<string>[]): Tally {
  const t: Tally = { total: 0, by: [0, 0, 0, 0, 0, 0, 0], called: {}, solo: {} }
  for (const list of callers) {
    const ais = [...new Set(list)]
    if (ais.length === 0) continue
    t.total++
    t.by[ais.length] = (t.by[ais.length] ?? 0) + 1
    for (const ai of ais) t.called[ai] = (t.called[ai] ?? 0) + 1
    if (ais.length === 1) t.solo[ais[0]!] = (t.solo[ais[0]!] ?? 0) + 1
  }
  return t
}

type Pools = Record<string, Record<Menu, Shop[]>>

/** 두 주 모두 판에 오른 집 가운데 땅값이 가장 많이 오른 다섯 집과 가장 많이 내린 다섯 집 */
export function movesOf(old: Pools, now: Pools, n = 5): Move[] {
  const all: Move[] = []
  for (const [region, pools] of Object.entries(now)) {
    for (const menu of ['bap', 'coffee'] as const) {
      const was = new Map(old[region]?.[menu].map((s) => [s.slug, s.price]))
      for (const s of pools[menu]) {
        const from = was.get(s.slug)
        if (from !== undefined && from !== s.price) all.push({ region, menu, slug: s.slug, from, to: s.price })
      }
    }
  }
  const gain = (m: Move) => m.to - m.from
  all.sort((a, b) => gain(b) - gain(a) || b.to - a.to || (a.slug < b.slug ? -1 : 1))
  const up = all.filter((m) => gain(m) > 0).slice(0, n)
  const down = all.filter((m) => gain(m) < 0).slice(-n)
  return [...up, ...down]
}
