import type { MetadataRoute } from 'next'
import { boardPath, printPath } from '@/lib/links'
import { archive, regions } from '@/lib/server/boards'
import { HOME_REGION, SITE } from '@/lib/site'

const at = (path: string) => new URL(path, SITE).href

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = archive.week
  const page = (path: string, priority: number) => ({ url: at(path), lastModified, changeFrequency: 'weekly' as const, priority })
  return [
    page('/', 1),
    page('/news', 0.8),
    { url: at('/rules'), changeFrequency: 'monthly', priority: 0.6 },
    { url: at('/docs'), changeFrequency: 'monthly', priority: 0.3 },
    ...regions.flatMap((r) => [
      page(boardPath(r.slug, 'bap'), r.slug === HOME_REGION ? 0.9 : 0.8),
      page(boardPath(r.slug, 'coffee'), 0.7),
      page(printPath(r.slug, 'bap'), 0.5),
      page(printPath(r.slug, 'coffee'), 0.4),
    ]),
  ]
}
