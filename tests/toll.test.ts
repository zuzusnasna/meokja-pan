import { describe, expect, it } from 'vitest'
import type { Shop } from '../lib/board/pool.ts'
import { tollAt } from '../lib/game/engine.ts'

const shop = { price: 87_000 } as Shop

describe('밥값', () => {
  it('땅값의 절반에서 시작해 도장마다 절반씩 더 받는다', () => {
    expect([0, 1, 2, 3].map((n) => tollAt(shop, n))).toEqual([44_000, 65_000, 87_000, 109_000])
  })
  it('한 변을 다 가지면 두 배다', () => {
    expect(tollAt(shop, 0, true)).toBe(87_000)
    expect(tollAt(shop, 3, true)).toBe(218_000)
  })
  it('천원 아래는 반올림한다', () => {
    expect(tollAt({ price: 21_000 } as Shop, 1)).toBe(16_000)
  })
})
