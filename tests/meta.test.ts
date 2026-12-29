import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { askPath, matchPath, shopPath } from '@/lib/links'
import manifest from '@/app/manifest'
import { matchOf } from '@/lib/game/match'
import { archive, modelsInOrder, regions } from '@/lib/server/boards'
import { askMeta, matchMeta, printMeta, regionMeta, shopMeta } from '@/lib/server/meta'
import { askSchema, boardSchema, shopSchema, siteSchema } from '@/lib/server/schema'
import { ABOUT, LINE } from '@/lib/site'

const shops = regions.flatMap((region) =>
  (['bap', 'coffee'] as const).flatMap((menu) =>
    archive.pools[region.slug]![menu].map((shop) => ({ region, menu, shop, path: shopPath(region.slug, shop.slug) })),
  ),
)
const pages = regions.flatMap((r) =>
  (['bap', 'coffee'] as const).flatMap((m) => [regionMeta(r.slug, m), askMeta(r.slug, m), matchMeta(r.slug, m, '2026-12-28'), printMeta(r.slug, m)]),
)

describe('쪽마다 다른 제목과 설명', () => {
  it('제목, 설명, 대표 주소가 겹치는 쪽이 없다', () => {
    for (const list of [pages.map((p) => p.title), pages.map((p) => p.description), pages.map((p) => p.alternates?.canonical)])
      expect(new Set<unknown>(list).size).toBe(regions.length * 8)
  })

  it('설명마다 출처를 밝히고 조사를 틀리지 않는다', () => {
    for (const p of pages) {
      expect(p.description).toContain('출처 GenRank.com')
      expect(p.description).not.toMatch(/카페으로|카페을|맛집로|맛집를|undefined/)
    }
  })

  it('공유할 때 쓰는 이름과 그림을 빠뜨리지 않는다', () => {
    for (const p of pages) expect(p.openGraph).toMatchObject({ siteName: '먹자판', locale: 'ko_KR', url: p.alternates?.canonical })
    expect(printMeta('seoul-mapo', 'coffee').openGraph?.images).toEqual([expect.objectContaining({ url: '/seoul-mapo/coffee/opengraph-image' })])
  })

  it('가게마다 이름, 동네, 불린 횟수가 든 제목과 설명이 따로 있다', () => {
    const metas = shops.map((s) => ({ ...s, meta: shopMeta(s.region, s.menu, s.shop, archive.week) }))
    for (const { region, shop, path, meta } of metas) {
      expect(meta.title).toContain(shop.sign)
      expect(meta.title).toContain(region.nick)
      expect(meta.description).toContain(`${shop.times}번`)
      expect(meta.description).toContain('출처 GenRank.com')
      expect(meta.description).not.toMatch(/undefined|NaN/)
      expect(meta.alternates?.canonical).toBe(path)
    }
    // 한 가게가 밥집과 카페에 모두 오르면 주소가 하나다
    const byPath = new Map(metas.map((m) => [m.path, m.meta]))
    expect(new Set([...byPath.values()].map((m) => m.description)).size).toBe(byPath.size)
  })

  it('작품 소개에 누가 언제 펴는지와 무엇이 정해지는지가 있고, 앱 정보와 구조화 데이터도 같은 말을 쓴다', () => {
    expect(ABOUT).toContain('회사 동기 셋이 “아무거나”만 세 번째 말할 때')
    expect(ABOUT).toContain('갈 집과 쏠 사람')
    expect(ABOUT).toContain('출처 GenRank.com')
    expect(manifest().description).toBe(LINE)
    expect(JSON.stringify(siteSchema())).toContain(ABOUT)
  })

  it('판마다 누가 쏠지 묻는 말과, 이번 주에 가장 많이 불린 집이 설명에 있다', () => {
    const [bap, coffee] = [regionMeta('seoul-mapo', 'bap'), regionMeta('busan', 'coffee')]
    expect(bap.description).toMatch(/^오늘 마포 밥은 누가 쏠까요\? AI 하나에게 맛집을 물으면/)
    expect(coffee.description).toMatch(/^오늘 부산 커피는 누가 쏠까요\? AI 하나에게 카페를 물으면/)
    for (const [meta, pool] of [
      [bap, archive.pools['seoul-mapo']!.bap],
      [coffee, archive.pools['busan']!.coffee],
    ] as const) {
      expect(meta.description).toContain(pool.at(-1)!.sign)
      expect(meta.description).toMatch(/꼴찌가 (밥값|커피값)을 냅니다/)
    }
  })

  it('질문마다 물은 말 그대로의 제목과, AI가 맨 먼저 댄 집이 든 설명이 있다', () => {
    const meta = askMeta('seoul-mapo', 'bap')
    expect(meta.title).toBe('“마포 맛집 추천해 줘”에 AI 여섯 곳이 한 답')
    expect(meta.alternates?.canonical).toBe('/seoul-mapo/ask')
    for (const { sign } of archive.weeks['seoul-mapo']!.bap.at(-1)!.firsts.filter((f) => /openai|anthropic/.test(f.ai)))
      expect(meta.description).toContain(sign)
    expect(askMeta('busan', 'coffee')).toMatchObject({ title: '“부산 카페 추천해 줘”에 AI 여섯 곳이 한 답', alternates: { canonical: '/busan/coffee/ask' } })
  })

  it('대국마다 그날 쏘는 AI와 갈 집이 든 제목과 설명이 있다', () => {
    const where = { region: 'busan', day: '2026-12-28', menu: 'coffee' } as const
    const { game, winner, payer, shop } = matchOf(archive.pools['busan']!.coffee, modelsInOrder, where)
    const meta = matchMeta('busan', 'coffee', '2026-12-28')
    expect(meta.title).toMatch(new RegExp(`^12월 28일 부산 커피판 AI 대국, ${game.seats[payer]!.name}[이가] 쏩니다$`))
    expect(meta.description).toContain(`1등 ${game.seats[winner]!.name}`)
    expect(meta.description).toContain(game.board.shops[shop]!.sign)
    expect(meta.alternates?.canonical).toBe('/busan/coffee/match')
    expect(JSON.stringify(meta.openGraph?.images)).toContain('/busan/coffee/match/2026-12-28.png')
  })

  it('없는 동네는 빈 값을 낸다', () =>
    expect([regionMeta('nowhere', 'bap'), askMeta('nowhere', 'bap'), printMeta('nowhere', 'bap'), matchMeta('nowhere', 'bap', '2026-12-28')]).toEqual([
      {},
      {},
      {},
      {},
    ]))
})

describe('검색 엔진에 알리는 주소', () => {
  it('사이트맵에 모든 쪽이 한 번씩 들어간다', () => {
    const urls = sitemap().map((x) => new URL(x.url).pathname)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toEqual(expect.arrayContaining(['/', '/league', '/news', '/rules', '/docs', ...pages.map((p) => p.alternates!.canonical as string)]))
    expect(urls, '질문마다 주소가 있다').toEqual(expect.arrayContaining(regions.flatMap((r) => [askPath(r.slug, 'bap'), askPath(r.slug, 'coffee')])))
    expect(urls, '대국마다 주소가 있다').toEqual(expect.arrayContaining(regions.flatMap((r) => [matchPath(r.slug, 'bap'), matchPath(r.slug, 'coffee')])))
    expect(urls, '판에 오른 가게마다 주소가 있다').toEqual(expect.arrayContaining(shops.map((s) => s.path)))
  })

  it('구조화 데이터의 주소는 전부 온전한 주소다', () => {
    const { region, menu, shop } = shops[0]!
    const text = JSON.stringify([siteSchema(), boardSchema(regions[0]!, 'coffee'), askSchema(region, menu, [shop]), shopSchema(region, menu, shop)])
    for (const [, url] of text.matchAll(/"(?:url|item|image|sameAs)":"([^"]+)"/g)) expect(url).toMatch(/^https?:\/\//)
  })
})
