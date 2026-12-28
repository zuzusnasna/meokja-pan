import { describe, expect, it } from 'vitest'
import type { Treat } from '@/lib/store'
import { askAbout, countIn, stamp, visited, type Visit } from '@/lib/visits'

const v = (region: string, slug: string, at = 1): Visit => ({ region, slug, sign: slug, at })
const t = (slug: string, at: number, extra: Partial<Treat> = {}): Treat => ({
  at,
  region: 'mapo',
  nick: '마포',
  shop: slug,
  slug,
  winner: '민수',
  payer: '지영',
  ...extra,
})
const HOUR = 3600_000

describe('발도장', () => {
  it('다녀온 집에 찍고, 다시 누르면 지운다', () => {
    const one = stamp([], v('mapo', '마포옥'))
    expect(visited(one, 'mapo', '마포옥')).toBe(true)
    expect(visited(one, 'busan', '마포옥'), '다른 동네의 같은 주소는 다른 집이다').toBe(false)
    expect(stamp(one, v('mapo', '마포옥', 9))).toEqual([])
  })
  it('지금 판에 오른 집 가운데 몇 곳에 다녀왔는지 센다', () => {
    const all = [v('mapo', '가'), v('mapo', '나'), v('mapo', '없어진집'), v('busan', '다')]
    expect(countIn(all, 'mapo', ['가', '나', '다', '라'])).toBe(2)
  })
})

describe('지난번에 고른 집에 다녀왔는지 묻는다', () => {
  const now = 100 * HOUR
  it('한 시간이 지난 가장 최근 집을 묻는다', () => {
    expect(askAbout([t('가', now - 30 * HOUR), t('나', now - 2 * HOUR)], [], now)?.slug).toBe('나')
    expect(askAbout([t('가', now - 30 * HOUR), t('나', now - HOUR / 2)], [], now)?.slug).toBe('가')
  })
  it('이미 찍었거나 안 갔다고 한 집, 두 주가 지난 집은 묻지 않는다', () => {
    expect(askAbout([t('가', now - 2 * HOUR)], [v('mapo', '가')], now)).toBeNull()
    expect(askAbout([t('가', now - 2 * HOUR, { skipped: true })], [], now)).toBeNull()
    expect(askAbout([t('가', now - 15 * 24 * HOUR)], [], now)).toBeNull()
  })
  it('가게 주소를 적지 않던 때의 기록은 건너뛴다', () => {
    const { slug: _, ...old } = t('가', now - 2 * HOUR)
    expect(askAbout([old], [], now)).toBeNull()
  })
})
