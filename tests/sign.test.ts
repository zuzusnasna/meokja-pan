import { describe, expect, it } from 'vitest'
import { signLines } from '@/lib/board/sign'

describe('signLines: 간판 글자를 칸에 맞게 나눈다', () => {
  it.each([
    ['모연', ['모연']],
    ['마포옥', ['마포옥']],
    ['역전회관', ['역전', '회관']],
    ['장수갈매기', ['장수', '갈매기']],
    ['굴다리식당', ['굴다리', '식당']],
    ['마포원조떡볶이', ['마포원조', '떡볶이']],
    ['은하수 커피하우스', ['은하수', '커피', '하우스']],
    ['카페 노트릭', ['카페', '노트릭']],
    ['TAA', ['TAA']],
  ])('%s → %j', (sign, lines) => expect(signLines(sign).lines).toEqual(lines))

  it('긴 이름은 세 줄까지 쓴다', () => {
    const { lines } = signLines('가야밀냉면해물칼국수')
    expect(lines.length).toBeLessThanOrEqual(3)
    expect(lines.join('')).toBe('가야밀냉면해물칼국수')
  })

  it('가장 긴 줄이 길수록 글자가 작아진다', () => {
    expect(signLines('모연').size).toBeGreaterThan(signLines('굴다리식당').size)
    expect(signLines('굴다리식당').size).toBeGreaterThan(signLines('가야밀냉면해물칼국수').size)
  })
})
