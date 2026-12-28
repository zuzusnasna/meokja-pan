/** 49000 → '4만 9천원' */
export function won(n: number): string {
  const sign = n < 0 ? '-' : ''
  const a = Math.abs(n)
  if (a === 0) return '0원'
  if (a % 1000 !== 0) return `${sign}${a.toLocaleString('ko-KR')}원`
  const man = Math.floor(a / 10_000)
  const chun = (a % 10_000) / 1000
  return `${sign}${[man && `${man.toLocaleString('ko-KR')}만`, chun && `${chun}천`].filter(Boolean).join(' ')}원`
}

/** 끝소리: 0 받침 없음, 1 받침 있음, 2 ㄹ 받침 */
function ending(word: string): 0 | 1 | 2 {
  const last = word.replace(/[^가-힣A-Za-z0-9]+$/u, '').slice(-1)
  const code = last.charCodeAt(0)
  if (code >= 0xac00 && code <= 0xd7a3) {
    const batchim = (code - 0xac00) % 28
    return batchim === 0 ? 0 : batchim === 8 ? 2 : 1
  }
  if (/[178]/.test(last) || /[lr]/i.test(last)) return 2
  return /[036]/.test(last) || /[mn]/i.test(last) ? 1 : 0
}

/** josa('마포옥', '은/는') → '마포옥은'. 앞의 것이 받침 있을 때 쓰는 조사다. */
export function josa(word: string, pair: string): string {
  const [closed, open] = pair.split('/') as [string, string]
  const end = ending(word)
  const useClosed = pair === '으로/로' ? end === 1 : end !== 0
  return word + (useClosed ? closed : open)
}

export function weekText(week: string): string {
  const [y, m, d] = week.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}

/** 17194 → '1만 7,194' */
export function count(n: number): string {
  const man = Math.floor(n / 10_000)
  const rest = n % 10_000
  return [man && `${man.toLocaleString('ko-KR')}만`, (rest || !man) && rest.toLocaleString('ko-KR')].filter(Boolean).join(' ')
}

/** 몫을 백분율로. 1%가 안 되면 소수 첫째 자리까지 적는다. */
export function percent(part: number, whole: number): string {
  const p = whole === 0 ? 0 : (part / whole) * 100
  return `${p > 0 && p < 1 ? p.toFixed(1) : Math.round(p)}%`
}

/** 6 → '여섯'. 열이 넘으면 숫자로 적는다. */
export const native = (n: number) => ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][n] ?? String(n)
