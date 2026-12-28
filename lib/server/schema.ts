import type { Menu } from '../board/pool.ts'
import { boardPath, GENRANK } from '../links.ts'
import type { Region } from '../regions.ts'
import { REPO, SITE } from '../site.ts'
import { archive } from './boards.ts'

const at = (path: string) => new URL(path, SITE).href
const source = { '@type': 'Organization', name: 'GenRank.com', url: GENRANK }

export const siteSchema = () => ({
  '@graph': [
    { '@type': 'WebSite', '@id': `${at('/')}#site`, name: '먹자판', url: at('/'), inLanguage: 'ko' },
    {
      '@type': 'WebApplication',
      name: '먹자판',
      url: at('/'),
      description: 'AI가 추천한 우리 동네 맛집으로 까는 보드게임. 이긴 사람이 고르고, 진 사람이 쏩니다.',
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      browserRequirements: 'JavaScript',
      inLanguage: 'ko',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' },
      image: at('/opengraph-image.png'),
      dateModified: archive.week,
      isBasedOn: { '@type': 'Dataset', name: 'GenRank.com 지역 측정', url: GENRANK, creator: source },
      sameAs: REPO,
    },
  ],
})

export const boardSchema = (region: Region, menu: Menu) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: '먹자판', item: at('/') },
    { '@type': 'ListItem', position: 2, name: `${region.nick} 맛집 판`, item: at(boardPath(region.slug, 'bap')) },
    ...(menu === 'coffee' ? [{ '@type': 'ListItem', position: 3, name: `${region.nick} 카페 판`, item: at(boardPath(region.slug, 'coffee')) }] : []),
  ],
})

export const newsSchema = (headline: string, description: string) => ({
  '@type': 'Article',
  headline,
  description,
  url: at('/news'),
  inLanguage: 'ko',
  datePublished: archive.week,
  dateModified: archive.week,
  isBasedOn: { '@type': 'Dataset', name: 'GenRank.com 지역 측정', url: GENRANK, creator: source },
  publisher: { '@type': 'Organization', name: '먹자판', url: at('/') },
})
