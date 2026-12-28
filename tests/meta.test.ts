import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { regions } from '@/lib/server/boards'
import { printMeta, regionMeta } from '@/lib/server/meta'
import { boardSchema, siteSchema } from '@/lib/server/schema'

const pages = regions.flatMap((r) => (['bap', 'coffee'] as const).flatMap((m) => [regionMeta(r.slug, m), printMeta(r.slug, m)]))

describe('쪽마다 다른 제목과 설명', () => {
  it('제목, 설명, 대표 주소가 겹치는 쪽이 없다', () => {
    for (const list of [pages.map((p) => p.title), pages.map((p) => p.description), pages.map((p) => p.alternates?.canonical)])
      expect(new Set<unknown>(list).size).toBe(regions.length * 4)
  })

  it('설명마다 출처를 밝히고 조사를 틀리지 않는다', () => {
    for (const p of pages) {
      expect(p.description).toContain('출처 GenRank.com')
      expect(p.description).not.toMatch(/카페으로|맛집로|undefined/)
    }
  })

  it('공유할 때 쓰는 이름과 그림을 빠뜨리지 않는다', () => {
    for (const p of pages) expect(p.openGraph).toMatchObject({ siteName: '먹자판', locale: 'ko_KR', url: p.alternates?.canonical })
    expect(printMeta('seoul-mapo', 'coffee').openGraph?.images).toEqual([expect.objectContaining({ url: '/seoul-mapo/coffee/opengraph-image' })])
  })

  it('없는 동네는 빈 값을 낸다', () => expect([regionMeta('nowhere', 'bap'), printMeta('nowhere', 'bap')]).toEqual([{}, {}]))
})

describe('검색 엔진에 알리는 주소', () => {
  it('사이트맵에 모든 쪽이 한 번씩 들어간다', () => {
    const urls = sitemap().map((x) => new URL(x.url).pathname)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toEqual(expect.arrayContaining(['/', '/news', '/rules', '/docs', ...pages.map((p) => p.alternates!.canonical as string)]))
  })

  it('구조화 데이터의 주소는 전부 온전한 주소다', () => {
    const text = JSON.stringify([siteSchema(), boardSchema(regions[0]!, 'coffee')])
    for (const [, url] of text.matchAll(/"(?:url|item|image)":"([^"]+)"/g)) expect(url).toMatch(/^https?:\/\//)
  })
})
