import { describe, expect, it } from 'vitest'
import { nextDay } from '@/lib/day'
import { guessFor, pick, scoreOf, settle, type Guess } from '@/lib/guess'

const here = { region: 'seoul-mapo', menu: 'bap' } as const
const guess = (day: string, ai: string, over: Partial<Guess> = {}): Guess => ({ ...here, day, ai, ...over })
/** 29일에는 gpt, 30일에는 corn이 쏜다 */
const payerOn = (day: string) => ({ '2026-12-29': 'gpt', '2026-12-30': 'corn' })[day] ?? 'claude'

describe('내일 쏠 AI 맞히기', () => {
  it('그날이 되면 실제로 쏜 AI를 적고, 아직 오지 않은 날은 그대로 둔다', () => {
    const list = [guess('2026-12-29', 'gpt'), guess('2026-12-30', 'gpt')]
    expect(settle(list, here, '2026-12-29', payerOn)).toEqual([guess('2026-12-29', 'gpt', { payer: 'gpt' }), guess('2026-12-30', 'gpt')])
  })

  it('며칠 뒤에 와도 그날의 결과로 셈한다', () => {
    const got = settle([guess('2026-12-29', 'corn'), guess('2026-12-30', 'corn')], here, '2027-01-01', payerOn)
    expect(got.map((g) => g.payer)).toEqual(['gpt', 'corn'])
    expect(scoreOf(got)).toEqual({ tried: 2, hit: 1 })
  })

  it('다른 동네에서 찍은 것은 건드리지 않는다', () => {
    const other = guess('2026-12-29', 'gpt', { region: 'busan' })
    expect(settle([other], here, '2026-12-29', payerOn)).toEqual([other])
  })

  it('바뀐 것이 없으면 받은 목록을 그대로 돌려준다', () => {
    const list = [guess('2026-12-30', 'gpt'), guess('2026-12-29', 'gpt', { payer: 'gpt' })]
    expect(settle(list, here, '2026-12-29', payerOn)).toBe(list)
  })

  it('이 동네에서 그날을 찍은 것을 찾는다', () => {
    const list = [guess('2026-12-29', 'gpt', { region: 'busan' }), guess('2026-12-29', 'corn')]
    expect(guessFor(list, here, '2026-12-29')?.ai).toBe('corn')
    expect(guessFor(list, here, '2026-12-30')).toBeNull()
  })

  it('하루에 하나만 찍고, 다시 누르면 바꾼다. 다른 날과 다른 동네에서 찍은 것은 남는다', () => {
    const others = [guess('2026-12-28', 'gpt', { payer: 'gpt' }), guess('2026-12-29', 'gpt', { region: 'busan' })]
    const once = pick(others, here, '2026-12-29', 'gpt')
    expect(once).toEqual([...others, guess('2026-12-29', 'gpt')])
    expect(pick(once, here, '2026-12-29', 'corn')).toEqual([...others, guess('2026-12-29', 'corn')])
  })

  it('다음 날은 달과 해를 넘어간다', () => {
    expect(nextDay('2026-12-28')).toBe('2026-12-29')
    expect(nextDay('2026-12-31')).toBe('2027-01-01')
  })
})
