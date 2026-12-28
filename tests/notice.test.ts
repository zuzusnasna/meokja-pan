import { describe, expect, it } from 'vitest'
import { noticeOf, type Trouble } from '@/lib/notice'

const about = { nick: '마포', week: '2026-12-27' }
const ALL: Trouble[] = ['slow', 'late', 'offline', 'down', 'limit', 'early', 'few']

describe('자료가 늦거나 끊겼을 때 하는 말', () => {
  it('까닭마다 다른 말을 하고, 지금 할 수 있는 일을 함께 적는다', () => {
    const said = ALL.map((t) => noticeOf(t, about))
    expect(new Set(said.map((n) => n.title)).size).toBe(ALL.length)
    for (const { title, body } of said) {
      expect(title.length).toBeGreaterThan(5)
      expect(body).toMatch(/판|답/)
    }
  })
  it('저장해 둔 판이 언제 것인지 밝힌다', () => {
    for (const t of ['late', 'down', 'limit', 'early', 'few'] as const) expect(noticeOf(t, about).body).toContain('12월 27일')
  })
  it('기다려도 달라지지 않는 일에는 다시 확인 버튼을 두지 않는다', () => {
    expect(ALL.filter((t) => noticeOf(t, about).retry)).toEqual(['late', 'offline', 'down', 'early'])
  })
  it('가게가 모자란 동네는 이름을 말한다', () => expect(noticeOf('few', about).title).toContain('마포'))
})
