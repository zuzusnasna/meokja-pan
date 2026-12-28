import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8')

/** 날짜에 따라 달라지는 쪽 */
const DAILY = ['', '[region]/', '[region]/coffee/', '[region]/match/', '[region]/coffee/match/', '[region]/print/', '[region]/coffee/print/'].map(
  (path) => `app/${path}page.tsx`,
)

it('0시가 지나 작업이 쪽을 열 때는, 어제 만든 쪽이 모두 새로 만들 때를 넘겼다', () => {
  const [, minute, hour] = /cron: '(\d+) (\d+)/.exec(read('.github/workflows/daily.yml'))!
  const sinceMidnight = (((Number(hour) + 9) % 24) * 60 + Number(minute)) * 60
  for (const file of DAILY) expect(Number(/revalidate = (\d+)/.exec(read(file))![1]), file).toBeLessThan(sinceMidnight)
})
