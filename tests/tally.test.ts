import { describe, expect, it } from 'vitest'
import { strokesOf } from '@/lib/tally'

describe('바를 정 자로 횟수를 센다', () => {
  it('획 하나가 한 번이고 다섯 획이면 글자 하나가 찬다', () => {
    expect([0, 1, 4, 5].map((n) => strokesOf(n).length)).toEqual([0, 1, 4, 5])
  })
  it('여섯 번째 획은 옆 칸에서 다시 시작한다', () => {
    const six = strokesOf(6)
    const x = (d: string) => Number(/^M([\d.]+)/.exec(d)![1])
    expect(x(six[5]!) - x(six[0]!)).toBe(24)
  })
})
