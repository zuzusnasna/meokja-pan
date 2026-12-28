import { describe, expect, it } from 'vitest'
import type { Menu, Shop } from '@/lib/board/pool'
import { shopOf, shopPath } from '@/lib/links'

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
