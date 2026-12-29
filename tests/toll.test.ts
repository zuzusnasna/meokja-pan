import { describe, expect, it } from 'vitest'
import type { Shop } from '../lib/board/pool.ts'
import { tollAt } from '../lib/game/engine.ts'

const shop = { price: 87_000 } as Shop

describe('밥값', () => {
  it('땅값의 35%에서 시작해 도장마다 그 절반씩 더 받는다', () => {
    expect([0, 1, 2, 3].map((n) => tollAt(shop, n))).toEqual([30_000, 46_000, 61_000, 76_000])
  })
  it('한 변을 다 가지면 두 배다', () => {
    expect(tollAt(shop, 0, true)).toBe(61_000)
    expect(tollAt(shop, 3, true)).toBe(152_000)
  })
  it('천원 아래는 반올림한다', () => {
    expect(tollAt({ price: 21_000 } as Shop, 1)).toBe(11_000)
  })
})
