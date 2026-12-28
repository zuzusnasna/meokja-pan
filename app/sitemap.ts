import type { MetadataRoute } from 'next'
import { askPath, boardPath, LEAGUE, matchPath, printPath, shopPath } from '@/lib/links'
import { archive, regions } from '@/lib/server/boards'
import { HOME_REGION, SITE } from '@/lib/site'

const at = (path: string) => new URL(path, SITE).href

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = archive.week
  const page = (path: string, priority: number) => ({ url: at(path), lastModified, changeFrequency: 'weekly' as const, priority })
  // 대국은 날마다 0시에 새로 둔다
  const daily = (path: string, priority: number) => ({ url: at(path), changeFrequency: 'daily' as const, priority })
  // 한 가게가 밥집과 카페에 모두 오르면 주소는 하나다
  const shops = new Set(regions.flatMap((r) => Object.values(archive.pools[r.slug]!).flatMap((pool) => pool.map((s) => shopPath(r.slug, s.slug)))))
  return [
    page('/', 1),
    daily(LEAGUE, 0.8),
    page('/news', 0.8),
    { url: at('/rules'), changeFrequency: 'monthly', priority: 0.6 },
    { url: at('/docs'), changeFrequency: 'monthly', priority: 0.3 },
    ...regions.flatMap((r) => [
      page(boardPath(r.slug, 'bap'), r.slug === HOME_REGION ? 0.9 : 0.8),
      page(boardPath(r.slug, 'coffee'), 0.7),
      page(askPath(r.slug, 'bap'), 0.7),
      page(askPath(r.slug, 'coffee'), 0.6),
      daily(matchPath(r.slug, 'bap'), 0.6),
      daily(matchPath(r.slug, 'coffee'), 0.5),
      page(printPath(r.slug, 'bap'), 0.5),
      page(printPath(r.slug, 'coffee'), 0.4),
    ]),
    ...[...shops].map((path) => page(path, 0.5)),
  ]
}
