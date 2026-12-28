import { describe, expect, it } from 'vitest'
import type { Menu, Shop } from '@/lib/board/pool'
import { dayImage, dayOfImage, LEAGUE, matchPath, shopOf, shopPath } from '@/lib/links'

const shop = (slug: string) => ({ slug, sign: slug }) as Shop
const pools: Record<Menu, Shop[]> = {
  bap: [shop('역전회관-마포본점-seoul-mapo'), shop('굴다리식당-seoul-mapo')],
  coffee: [shop('앤트러사이트-seoul-mapo')],
}

describe('가게마다 따로 열리는 주소', () => {
  it('동네 아래에 가게 이름만 남긴다', () => {
    expect(decodeURIComponent(shopPath('seoul-mapo', '역전회관-마포본점-seoul-mapo'))).toBe('/seoul-mapo/역전회관-마포본점')
  })

  it('주소에 그대로 넣을 수 있게 바꿔 적는다', () => {
    expect(shopPath('seoul-mapo', '굴다리식당-seoul-mapo')).toMatch(/^\/seoul-mapo\/[A-Za-z0-9%-]+$/)
  })

  it('동네 이름이 붙지 않은 항목도 주소가 된다', () => {
    expect(decodeURIComponent(shopPath('busan', '굴다리식당-seoul-mapo'))).toBe('/busan/굴다리식당-seoul-mapo')
  })

  it('주소에서 밥집과 카페를 되찾는다', () => {
    const last = (path: string) => path.split('/').at(-1)!
    const found = shopOf(pools, 'seoul-mapo', last(shopPath('seoul-mapo', '역전회관-마포본점-seoul-mapo')))
    expect(found).toEqual({ menu: 'bap', shop: pools.bap[0] })
    expect(shopOf(pools, 'seoul-mapo', '앤트러사이트')?.menu).toBe('coffee')
  })

  it('판에 없는 집이나 깨진 주소는 null이다', () => {
    expect(shopOf(pools, 'seoul-mapo', '없는집')).toBeNull()
    expect(shopOf(pools, 'seoul-mapo', '%E0%A4%A')).toBeNull()
  })
})

describe('날마다 바뀌는 쪽의 공유 그림 주소', () => {
  it('쪽 주소 아래에 날짜를 적는다', () => {
    expect(dayImage(matchPath('busan', 'coffee'), '2026-12-28')).toBe('/busan/coffee/match/2026-12-28.png')
    expect(dayImage(LEAGUE, '2027-01-01')).toBe('/league/2027-01-01.png')
  })

  it('주소에서 날짜를 되찾고, 없는 날이나 다른 글자는 null이다', () => {
    expect(dayOfImage('2026-12-28.png')).toBe('2026-12-28')
    for (const bad of ['2026-12-28', '2026-13-40.png', '2026-02-30.png', 'abc.png', '../2026-12-28.png']) expect(dayOfImage(bad), bad).toBeNull()
  })
})
