const KST = 9 * 3600_000
const DAY = 86_400_000

/** 한국 시간으로 오늘. 오늘의 판은 이 날짜로 깔린다. */
export const todayKst = (now = Date.now()) => new Date(now + KST).toISOString().slice(0, 10)

/** 다음 한국 시간 0시까지 남은 시간(ms) */
export const untilTomorrow = (now = Date.now()) => DAY - ((now + KST) % DAY)

/** '2026-12-28' → '12월 28일' */
export function dayText(day: string): string {
  const [, m, d] = day.split('-').map(Number)
  return `${m}월 ${d}일`
}

const shift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

/** '2026-12-31' → '2027-01-01' */
export const nextDay = (day: string) => shift(day, 1)

/** 그날이 든 한 주의 월요일부터 일요일까지 */
export function weekOf(day: string): string[] {
  const sinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => shift(day, i - sinceMonday))
}
