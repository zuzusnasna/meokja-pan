import { describe, expect, it } from 'vitest'
import type { Treat } from '@/lib/store'
import { arrive, countIn, owedOf, stamp, visited, type Visit } from '@/lib/visits'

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

describe('아직 안 쏜 밥', () => {
  const now = 1000 * HOUR
  it('각서만 쓰고 아직 다녀오지 않은 집 가운데 가장 최근 것 하나를 알려 준다', () => {
    expect(owedOf([t('가', now - 30 * HOUR), t('나', now - HOUR / 60)], [], now)?.slug, '각서를 쓴 바로 뒤에도 나온다').toBe('나')
  })
  it('쐈다고 찍거나 안 갔다고 한 것, 두 주가 지난 것은 빼고 그 앞의 것을 알려 준다', () => {
    const treats = [t('가', now - 30 * HOUR), t('나', now - 2 * HOUR)]
    expect(owedOf(treats, arrive([], v('mapo', '나', now)), now)?.slug).toBe('가')
    expect(owedOf([treats[0]!, { ...treats[1]!, skipped: true }], [], now)?.slug).toBe('가')
    expect(owedOf([t('가', now - 15 * 24 * HOUR)], [], now)).toBeNull()
  })
  it('전에 다녀온 집이라도 새로 쓴 각서는 다시 쏴야 한다', () => {
    const before = [v('mapo', '가', now - 100 * HOUR)]
    expect(owedOf([t('가', now - HOUR)], before, now)?.slug).toBe('가')
    const after = arrive(before, v('mapo', '가', now))
    expect(after, '발도장은 하나로 남는다').toEqual([v('mapo', '가', now)])
    expect(owedOf([t('가', now - HOUR)], after, now)).toBeNull()
  })
  it('가게 주소를 적지 않던 때의 기록은 건너뛴다', () => {
    const { slug: _, ...old } = t('가', now - 2 * HOUR)
    expect(owedOf([old], [], now)).toBeNull()
  })
})
