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

describe('넓은 쪽지에 적는 간판', () => {
  it('판의 칸에서는 두 줄로 나누던 이름도 한 줄로 크게 적는다', () => {
    expect(signLines('월화식당').lines).toEqual(['월화', '식당'])
    expect(signLines('월화식당', true).lines).toEqual(['월화식당'])
    expect(signLines('마포양지설렁탕', true).lines).toEqual(['마포양지설렁탕'])
  })

  it('한 줄로 적으면 글자가 너무 작아지는 이름은 나눈다', () => {
    expect(signLines('마포원조떡볶이 공덕본점', true).lines).toHaveLength(2)
  })
})
