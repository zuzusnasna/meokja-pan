import { describe, expect, it } from 'vitest'
import { isShop, shopKey, signName } from '@/lib/board/names'

describe('signName: 간판에 적을 짧은 이름', () => {
  it.each([
    ['달밤국수', '달밤국수'],
    ['호랑이분식 마포본점', '호랑이분식'],
    ['호랑이분식 마포직영점', '호랑이분식'],
    ['호랑이분식 본점', '호랑이분식'],
    ['모란면옥 (마포본점)', '모란면옥'],
    ['모란면옥 (익산)', '모란면옥'],
    ['은하수 커피하우스 서울숲점', '은하수 커피하우스'],
    ['반점', '반점'],
    ['만리장성 반점', '만리장성 반점'],
    ['산골식당[드라이버] 강남역점', '산골식당'],
  ])('%s → %s', (full, sign) => expect(signName(full)).toBe(sign))

  it('동네 이름이 끝에 붙어 있으면 뗀다', () => {
    expect(signName('산타루치아 의정부', ['의정부'])).toBe('산타루치아')
    expect(signName('의정부 부대찌개', ['의정부'])).toBe('의정부 부대찌개')
  })

  it('영문 이름 뒤 괄호에 한글 이름이 있으면 한글을 쓴다', () => {
    expect(signName('Moon Bar (문바)')).toBe('문바')
  })
})

describe('shopKey: 같은 집인지 가리는 열쇠', () => {
  it('띄어쓰기와 지점 이름이 달라도 같은 집이다', () => {
    expect(shopKey('달밤 국수 연남점')).toBe(shopKey('달밤국수'))
    expect(shopKey('모란면옥 (본점)')).toBe(shopKey('모란면옥 마포본점'))
  })
  it('다른 집은 다르다', () => expect(shopKey('달밤국수')).not.toBe(shopKey('달밤국밥')))
})

describe('isShop: 판에 올릴 수 있는 집', () => {
  it.each(['달밤국수', '두부마을', '카페152길'])('%s는 가게다', (n) => expect(isShop(n)).toBe(true))
  it.each(['공덕 족발골목', '망원시장', '전포카페거리', '스타벅스 종로점', '아웃백스테이크하우스 부평점', '식신', 'A'])(
    '%s는 판에 올리지 않는다',
    (n) => expect(isShop(n)).toBe(false),
  )
})
