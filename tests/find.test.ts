import { describe, expect, it } from 'vitest'
import { findRegions } from '@/lib/find'
import { regions } from '@/lib/server/boards'

const found = (text: string) => findRegions(regions, text).map((r) => r.region.nick)

describe('동네 찾기', () => {
  it('구 이름이 아니라 부르는 이름으로도 찾는다', () => {
    expect(found('홍대')).toEqual(['마포'])
    expect(found('판교')).toEqual(['분당'])
    expect(found('해운대')[0]).toBe('해운대')
  })
  it('왜 그 동네가 나왔는지 함께 알린다', () => {
    expect(findRegions(regions, '연남')[0]).toMatchObject({ via: '연남' })
    expect(findRegions(regions, '마포')[0]).toMatchObject({ via: null })
  })
  it('시도 이름을 넣으면 그 안의 동네가 모두 나온다', () => expect(found('제주')).toContain('제주'))
  it('띄어쓰기와 뒤에 붙은 동, 구, 역은 상관하지 않는다', () => {
    expect(found(' 연남동 ')).toEqual(['마포'])
    expect(found('강남역')).toContain('강남')
    expect(found('마포구')).toEqual(['마포'])
  })
  it('없는 동네는 빈 목록이다', () => {
    expect(found('뉴욕')).toEqual([])
    expect(found('')).toEqual([])
    expect(found('ㅎ')).toEqual([])
  })
})
