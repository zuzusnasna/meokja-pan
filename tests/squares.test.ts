import { describe, expect, it } from 'vitest'
import { squares, squaresBox } from '@/lib/squares'

describe('네모 하나가 한 번인 그림', () => {
  const boxes = (path: string) => path.match(/M/g)?.length ?? 0
  it('from부터 to 앞까지 네모를 놓는다', () => {
    expect(boxes(squares(0, 293))).toBe(293)
    expect(boxes(squares(1, 293))).toBe(292)
    expect(squares(5, 5)).toBe('')
  })

  it('한 줄에 서른 개씩 놓고, 줄 수만큼 높아진다', () => {
    expect(squares(30, 31)).toMatch(/^M1\.5 13\.5/)
    expect(squaresBox(30).height).toBeLessThan(squaresBox(31).height)
    expect(squaresBox(31).height).toBe(squaresBox(60).height)
  })
})
