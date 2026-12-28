import { describe, expect, it } from 'vitest'
import { dayText, todayKst, untilTomorrow } from '@/lib/day'

describe('오늘의 판이 바뀌는 때', () => {
  it('한국 시간 0시에 날짜가 바뀐다', () => {
    expect(todayKst(Date.parse('2026-12-28T14:59:59Z'))).toBe('2026-12-28')
    expect(todayKst(Date.parse('2026-12-28T15:00:00Z'))).toBe('2026-12-29')
  })
  it('다음 0시까지 남은 시간을 센다', () => {
    expect(untilTomorrow(Date.parse('2026-12-28T14:59:59Z'))).toBe(1000)
    expect(untilTomorrow(Date.parse('2026-12-28T15:00:00Z'))).toBe(86_400_000)
  })
  it('월과 일로 읽는다', () => expect(dayText('2026-12-28')).toBe('12월 28일'))
})
