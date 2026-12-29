import type { Treat } from './store.ts'

/** 실제로 다녀온 집에 찍는 발도장 하나 */
export interface Visit {
  region: string
  slug: string
  sign: string
  at: number
}

/** 각서를 쓰고 이만큼 지나면 더 묻지 않는다 */
const FORGOTTEN = 14 * 24 * 3600_000

export const visited = (visits: Visit[], region: string, slug: string) => visits.some((v) => v.region === region && v.slug === slug)

/** 찍혀 있지 않으면 찍고, 찍혀 있으면 지운다. */
export const stamp = (visits: Visit[], v: Visit): Visit[] =>
  visited(visits, v.region, v.slug) ? visits.filter((x) => x.region !== v.region || x.slug !== v.slug) : [...visits, v]

/** 지금 판에 오른 집 가운데 다녀온 집의 수 */
export const countIn = (visits: Visit[], region: string, slugs: string[]) => slugs.filter((s) => visited(visits, region, s)).length

/** 방금 다녀왔다. 전에 찍은 발도장이 있으면 날짜만 새로 적는다. */
export const arrive = (visits: Visit[], v: Visit): Visit[] => [...visits.filter((x) => x.region !== v.region || x.slug !== v.slug), v]

/** 각서는 썼는데 아직 쏘지 않은 밥. 여럿이면 가장 최근 것이다. */
export const owedOf = (treats: Treat[], visits: Visit[], now: number) =>
  treats.findLast(
    (t): t is Treat & { slug: string } =>
      t.slug !== undefined && !t.skipped && now - t.at < FORGOTTEN && !visits.some((v) => v.region === t.region && v.slug === t.slug && v.at >= t.at),
  ) ?? null
