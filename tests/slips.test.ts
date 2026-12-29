import { describe, expect, it } from 'vitest'
import type { Shop } from '@/lib/board/pool'
import { draw, facesOf, slipsOf } from '@/lib/board/slips'

const shop = (hits: Record<string, number>) => ({ ais: Object.keys(hits), hits: Object.values(hits) }) as Shop

describe('AI마다 든 쪽지', () => {
  it('댄 횟수만큼 들어 있고, 한 번도 안 댄 집은 없다', () => {
    const shops = [shop({ gpt: 6, claude: 1 }), shop({ claude: 3 }), shop({ gpt: 1 })]
    expect(slipsOf(shops, 'gpt')).toEqual([6, 0, 1])
    expect(slipsOf(shops, 'claude')).toEqual([1, 3, 0])
    expect(slipsOf(shops, 'gemini')).toEqual([0, 0, 0])
  })

  it('쪽지 한 장을 뽑으면 많이 든 집일수록 잘 나온다', () => {
    expect(draw([6, 0, 2], 0)).toBe(0)
    expect(draw([6, 0, 2], 0.74)).toBe(0)
    expect(draw([6, 0, 2], 0.76)).toBe(2)
    expect(draw([0, 0], 0.5)).toBeNull()
  })
})

describe('종이로 접는 AI 주사위의 여섯 면', () => {
  it('댄 비율대로 면을 나눈다', () => {
    expect(facesOf([6, 0, 1, 1])).toEqual([0, 0, 0, 0, 2, 3])
    expect(facesOf([3, 3])).toEqual([0, 0, 0, 1, 1, 1])
    expect(facesOf([0, 5])).toEqual([1, 1, 1, 1, 1, 1])
  })

  it('여섯 곳이 넘으면 많이 댄 집부터 한 면씩 준다', () => {
    expect(facesOf([1, 1, 3, 2, 2, 2, 1, 1])).toHaveLength(6)
    expect(facesOf([1, 1, 3, 2, 2, 2, 1, 1])).toEqual(expect.arrayContaining([2, 3, 4, 5]))
  })

  it('이 판의 집을 하나도 모르는 AI는 주사위가 없다', () => {
    expect(facesOf([0, 0, 0])).toEqual([])
  })
})
