import { describe, expect, it } from 'vitest'
import { paidText } from '@/lib/ledger'
import type { Treat } from '@/lib/store'

const at = (day: string) => Date.parse(`${day}T12:00:00+09:00`)
const treat = (day: string, payer: string | null): Treat => ({ at: at(day), region: 'seoul-mapo', nick: '마포', shop: '마포옥', winner: '만두', payer })

describe('이번 달에 누가 쐈나', () => {
  it('많이 쏜 사람부터 적는다', () => {
    const treats = [treat('2026-12-03', '민수'), treat('2026-12-10', '지영'), treat('2026-12-20', '지영')]
    expect(paidText(treats, at('2026-12-28'))).toBe('이번 달에는 지영이 2번, 민수가 1번 쐈습니다.')
  })

  it('지난달에 쏜 것은 세지 않는다', () => {
    expect(paidText([treat('2026-11-30', '민수')], at('2026-12-01'))).toBe('이번 달에는 아직 쏜 사람이 없습니다.')
  })

  it('혼자 둔 판은 쏜 사람으로 세지 않는다', () => {
    expect(paidText([treat('2026-12-01', null)], at('2026-12-02'))).toBe('이번 달에는 아직 쏜 사람이 없습니다.')
  })
})
