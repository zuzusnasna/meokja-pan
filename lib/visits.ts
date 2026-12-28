import type { Treat } from './store.ts'

/** 실제로 다녀온 집에 찍는 발도장 하나 */
export interface Visit {
  region: string
  slug: string
  sign: string
  at: number
}

const HOUR = 3600_000
/** 밥을 먹고 나왔을 만한 시간이 지나야 묻는다 */
const EATEN = HOUR
/** 이보다 오래된 일은 묻지 않는다 */
const FORGOTTEN = 14 * 24 * HOUR

export const visited = (visits: Visit[], region: string, slug: string) => visits.some((v) => v.region === region && v.slug === slug)

/** 찍혀 있지 않으면 찍고, 찍혀 있으면 지운다. */
export const stamp = (visits: Visit[], v: Visit): Visit[] =>
  visited(visits, v.region, v.slug) ? visits.filter((x) => x.region !== v.region || x.slug !== v.slug) : [...visits, v]

/** 지금 판에 오른 집 가운데 다녀온 집의 수 */
export const countIn = (visits: Visit[], region: string, slugs: string[]) => slugs.filter((s) => visited(visits, region, s)).length

/** 1등이 골랐던 집 가운데 다녀왔는지 물어볼 집. 최근 것부터 하나만 묻는다. */
export const askAbout = (treats: Treat[], visits: Visit[], now: number) =>
  treats.findLast(
    (t): t is Treat & { slug: string } =>
      t.slug !== undefined && !t.skipped && now - t.at >= EATEN && now - t.at < FORGOTTEN && !visited(visits, t.region, t.slug),
  ) ?? null
