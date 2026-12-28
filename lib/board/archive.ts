import type { Region } from '../regions.ts'
import type { First } from './firsts.ts'
import type { News } from './news.ts'
import type { Menu, Shop } from './pool.ts'

/** API가 느리거나 멈췄을 때 쓰는 대비용 판. data/boards.json.gz에 들어 있다. */
export interface Archive {
  /** 측정한 주의 일요일 */
  week: string
  models: Record<string, string>
  regions: Region[]
  pools: Record<string, Record<Menu, Shop[]>>
  /** 동네마다, AI가 맨 먼저 부른 집 */
  firsts: Record<string, Record<Menu, First[]>>
  news: News
}
