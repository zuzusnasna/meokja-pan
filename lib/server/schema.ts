import type { Menu, Shop } from '../board/pool.ts'
import { askPath, boardPath, GENRANK, LEAGUE, matchPath, shopPage, shopPath } from '../links.ts'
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
      description: '동네 맛집을 걸고 하는 밥값 내기 보드게임. AI 여섯 곳도 자기가 추천한 집에 돈을 걸고, 꼴찌가 밥값을 냅니다.',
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

/** 대국 기보 쪽과 전국 리그 쪽 */
export const matchSchema = (region: Region, menu: Menu) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: '먹자판', item: at('/') },
    { '@type': 'ListItem', position: 2, name: `${region.nick} ${menu === 'bap' ? '맛집' : '카페'} 판`, item: at(boardPath(region.slug, menu)) },
    { '@type': 'ListItem', position: 3, name: '오늘의 AI 대국 기보', item: at(matchPath(region.slug, menu)) },
  ],
})

export const leagueSchema = (name: string, description: string) => ({
  '@type': 'Dataset',
  name,
  description,
  url: at(LEAGUE),
  inLanguage: 'ko',
  dateModified: archive.week,
  creator: { '@type': 'Organization', name: '먹자판', url: at('/') },
  isBasedOn: { '@type': 'Dataset', name: 'GenRank.com 지역 측정', url: GENRANK, creator: source },
})

/** 질문 쪽. 답에 나온 집을 많이 불린 순서로 적는다. */
export const askSchema = (region: Region, menu: Menu, shops: Shop[]) => {
  const what = menu === 'bap' ? '맛집' : '카페'
  const url = at(askPath(region.slug, menu))
  return {
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '먹자판', item: at('/') },
          { '@type': 'ListItem', position: 2, name: `${region.nick} ${what} 판`, item: at(boardPath(region.slug, menu)) },
          { '@type': 'ListItem', position: 3, name: `${region.nick} ${what} 추천해 줘`, item: url },
        ],
      },
      {
        '@type': 'ItemList',
        name: `“${region.nick} ${what} 추천해 줘”에 AI가 부른 집`,
        url,
        itemListElement: shops.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: at(shopPath(region.slug, s.slug)) })),
      },
    ],
  }
}

/** 가게 쪽. 별점이나 값처럼 모르는 것은 적지 않는다. */
export const shopSchema = (region: Region, menu: Menu, shop: Shop) => {
  const url = at(shopPath(region.slug, shop.slug))
  return {
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '먹자판', item: at('/') },
          { '@type': 'ListItem', position: 2, name: `${region.nick} ${menu === 'bap' ? '맛집' : '카페'} 판`, item: at(boardPath(region.slug, menu)) },
          { '@type': 'ListItem', position: 3, name: shop.name, item: url },
        ],
      },
      {
        '@type': menu === 'bap' ? 'Restaurant' : 'CafeOrCoffeeShop',
        '@id': `${url}#shop`,
        name: shop.name,
        url,
        sameAs: shopPage(shop.slug),
        address: { '@type': 'PostalAddress', addressLocality: region.name, addressCountry: 'KR' },
        ...(menu === 'bap' && shop.kind !== '식당' && { servesCuisine: shop.kind }),
      },
    ],
  }
}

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
