import { describe, expect, it } from 'vitest'
import { faceOf } from '@/lib/ais'
import { josa } from '@/lib/format'
import { daysSince, leagueOf, topPayers } from '@/lib/game/league'
import { matchOf } from '@/lib/game/match'
import { archive, modelsInOrder as models, regions } from '@/lib/server/boards'

const days = ['2026-12-27', '2026-12-28']
const league = leagueOf(archive, models, days)

describe('AI 밥값 리그', () => {
  it('동네마다 날마다 한 판씩이다', () => {
    expect(league.results).toHaveLength(regions.length * days.length)
    expect(league.table.reduce((n, t) => n + t.wins, 0)).toBe(league.results.length)
    expect(league.table.reduce((n, t) => n + t.pays, 0)).toBe(league.results.length)
  })

  it('동네 쪽에서 보는 대국과 결과가 같다', () => {
    const m = matchOf(archive.pools['busan']!.bap, models, { region: 'busan', day: '2026-12-28', menu: 'bap' })
    expect(league.results.find((r) => r.region === 'busan' && r.day === '2026-12-28')).toMatchObject({
      winner: m.game.seats[m.winner]!.ai,
      payer: m.game.seats[m.payer]!.ai,
      shop: m.game.board.shops[m.shop],
    })
  })

  it('판에 오른 열두 집 가운데 그 AI가 살 수 있던 집을 평균으로 낸다', () => {
    const ai = models[0]!
    const boards = days.flatMap((day) =>
      regions.map((r) => matchOf(archive.pools[r.slug]!.bap, models, { region: r.slug, day, menu: 'bap' }).opening.board.shops),
    )
    const mean = boards.reduce((n, shops) => n + shops.filter((s) => s.ais.includes(ai)).length, 0) / boards.length
    expect(league.table.find((t) => t.ai === ai)!.homes).toBeCloseTo(mean)
    for (const t of league.table) expect(t.homes).toBeGreaterThan(0)
  })

  it('1등을 많이 한 AI부터, 같으면 덜 쏜 AI부터 늘어놓는다', () => {
    const { table } = league
    expect(table).toHaveLength(models.length)
    table.slice(1).forEach((t, i) => expect(table[i]!.wins > t.wins || (table[i]!.wins === t.wins && table[i]!.pays <= t.pays)).toBe(true))
  })
})

describe('daysSince: 이번 측정 뒤로 치른 날', () => {
  it('측정한 날부터 오늘까지다', () => expect(daysSince('2026-12-27', '2026-12-30')).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']))
  it('한 주를 넘기면 마지막 이레만 센다', () => {
    const got = daysSince('2026-12-27', '2027-01-08')
    expect(got).toHaveLength(7)
    expect(got.at(-1)).toBe('2027-01-08')
  })
  it('측정한 날보다 앞선 날짜가 와도 그날 하루는 센다', () => expect(daysSince('2026-12-27', '2026-12-26')).toEqual(['2026-12-26']))
})

describe('가장 많이 쏜 AI의 이름', () => {
  const stand = (ai: string, pays: number) => ({ ai, pays, wins: 0, homes: 0 })
  it('하나면 이름만, 여럿이면 함께 적는다', () => {
    const [a, b, c] = models as [string, string, string]
    expect(topPayers([stand(a, 3), stand(b, 1)])).toBe(faceOf(a).short)
    expect(topPayers([stand(a, 3), stand(b, 3), stand(c, 1)])).toBe(`${josa(faceOf(a).short, '과/와')} ${faceOf(b).short}`)
    expect(topPayers([stand(a, 3), stand(b, 3), stand(c, 3)])).toBe(`${josa(faceOf(a).short, '과/와')} ${faceOf(b).short}, ${faceOf(c).short}`)
  })
})
