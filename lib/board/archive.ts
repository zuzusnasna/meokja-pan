import type { Region } from '../regions.ts'
import type { News } from './news.ts'
import type { Menu, Shop } from './pool.ts'
import type { Asked, Echo } from './repeats.ts'

/** API가 느리거나 멈췄을 때 쓰는 대비용 판. data/boards.json.gz에 들어 있다. */
export interface Archive {
  /** 측정한 주의 일요일 */
  week: string
  models: Record<string, string>
  regions: Region[]
  pools: Record<string, Record<Menu, Shop[]>>
  /** 동네마다, 최근 네 번 물었을 때 AI가 맨 먼저 부른 집. 마지막이 week다 */
  weeks: Record<string, Record<Menu, Asked[]>>
  /** 동네마다, 최근 네 번의 답에 같은 집이 얼마나 다시 나왔나 */
  echo: Record<string, Record<Menu, Echo>>
  news: News
}
