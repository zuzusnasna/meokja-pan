import { describe, expect, it } from 'vitest'
import { lastPayer, paidText, stateOf } from '@/lib/ledger'
import type { Treat } from '@/lib/store'

const at = (day: string) => Date.parse(`${day}T12:00:00+09:00`)
const treat = (day: string, payer: string | null): Treat => ({ at: at(day), region: 'seoul-mapo', nick: '마포', shop: '마포옥', winner: '만두', payer })

describe('이번 달에 누가 걸렸나', () => {
  it('많이 걸린 사람부터 적는다', () => {
    const treats = [treat('2026-12-03', '민수'), treat('2026-12-10', '지영'), treat('2026-12-20', '지영')]
    expect(paidText(treats, at('2026-12-28'))).toBe('이번 달에는 지영이 2번, 민수가 1번 걸렸습니다.')
  })

  it('지난달 것은 세지 않는다', () => {
    expect(paidText([treat('2026-11-30', '민수')], at('2026-12-01'))).toBe('이번 달에는 아직 걸린 사람이 없습니다.')
  })

  it('혼자 둔 판은 세지 않는다', () => {
    expect(paidText([treat('2026-12-01', null)], at('2026-12-02'))).toBe('이번 달에는 아직 걸린 사람이 없습니다.')
  })
})

describe('안 간 밥', () => {
  const skipped = { ...treat('2026-12-10', '지영'), skipped: true }

  it('안 갔다고 한 밥은 걸린 횟수에 넣지 않는다', () => {
    expect(paidText([treat('2026-12-03', '지영'), skipped], at('2026-12-28'))).toBe('이번 달에는 지영이 1번 걸렸습니다.')
  })

  it('쐈는지, 쏠 차례인지, 안 갔는지를 나눠 적는다', () => {
    const owed = { ...treat('2026-12-10', '지영'), slug: 'mapo-ok' }
    const visit = { region: 'seoul-mapo', slug: 'mapo-ok', sign: '마포옥', at: at('2026-12-11') }
    expect(stateOf(owed, [])).toBe('지영이 쏠 차례')
    expect(stateOf(owed, [visit])).toBe('지영이 쏨')
    expect(stateOf(owed, [{ ...visit, at: at('2026-12-01') }])).toBe('지영이 쏠 차례')
    expect(stateOf(skipped, [])).toBe('안 감')
    expect(stateOf({ ...owed, payer: null }, [])).toBe('혼자 갈 집')
    expect(stateOf({ ...owed, payer: null }, [visit])).toBe('혼자 감')
  })
})

describe('지난번에 쏜 사람', () => {
  it('가장 최근에 쏜 사람 하나다', () => {
    expect(lastPayer([treat('2026-12-03', '민수'), treat('2026-12-10', '지영')])).toBe('지영')
    expect(lastPayer([])).toBeNull()
  })
  it('안 갔다고 한 판과 혼자 둔 판은 건너뛴다', () => {
    expect(lastPayer([treat('2026-12-03', '민수'), { ...treat('2026-12-10', '지영'), skipped: true }, treat('2026-12-11', null)])).toBe('민수')
  })
})
