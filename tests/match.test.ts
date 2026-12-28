import { describe, expect, it } from 'vitest'
import { assetsOf, play } from '@/lib/game/engine'
import { aiAction } from '@/lib/game/ai'
import { logOf, matchOf, matchTable, momentsOf, wealthOf } from '@/lib/game/match'
import { archive, modelsInOrder as models, regions } from '@/lib/server/boards'

const day = '2026-12-28'
const at = (region: string, on = day, menu: 'bap' | 'coffee' = 'bap') => ({ region, day: on, menu })
const mapo = matchOf(archive.pools['seoul-mapo']!.bap, models, at('seoul-mapo'))
const all = regions.map((r) => ({ region: r.slug, match: matchOf(archive.pools[r.slug]!.bap, models, at(r.slug)) }))

describe('AI 여섯이 두는 판', () => {
  it('사람이 없어도 여덟 라운드를 다 두거나 한 자리만 남을 때까지 이어진다', () => {
    for (const { match } of all) {
      const { game } = match
      expect(game.stage.name).toBe('over')
      const alive = game.players.filter((p) => !p.out).length
      expect(game.round === 8 || alive === 1, `${game.round}라운드, ${alive}자리`).toBe(true)
    }
  })

  it('측정한 AI가 모두 한 자리씩 앉는다', () => {
    const { seats } = matchTable(archive.pools['seoul-mapo']!.bap, models, at('seoul-mapo'))
    expect(seats.map((s) => s.kind)).toEqual(models.map(() => 'ai'))
    expect(seats.map((s) => s.ai).sort()).toEqual([...models].sort())
  })

  it('같은 날 같은 동네면 결과가 같고, 날이나 동네나 차림이 다르면 다른 판이다', () => {
    const shops = archive.pools['seoul-mapo']!
    expect(matchOf(shops.bap, models, at('seoul-mapo'))).toEqual(mapo)
    const dice = (m: ReturnType<typeof matchOf>) => m.frames.flatMap((f) => (f.event.type === 'dice' ? [f.event.dice.join('')] : [])).join(' ')
    expect(dice(matchOf(shops.bap, models, at('seoul-mapo', '2026-12-29')))).not.toBe(dice(mapo))
    expect(dice(matchOf(shops.coffee, models, at('seoul-mapo', day, 'coffee')))).not.toBe(dice(mapo))
    expect(new Set(all.map(({ match }) => dice(match))).size).toBe(regions.length)
  })

  it('AI를 어떤 순서로 넘겨도 같은 판이다', () => {
    expect(matchOf(archive.pools['seoul-mapo']!.bap, [...models].reverse(), at('seoul-mapo'))).toEqual(mapo)
  })

  it('AI는 자기가 답변에서 부른 집만 산다', () => {
    let bought = 0
    for (const { match } of all)
      for (const { event, game } of match.frames)
        if (event.type === 'bought') {
          bought++
          expect(game.board.shops[event.shop]!.ais).toContain(game.seats[event.seat]!.ai)
        }
    expect(bought).toBeGreaterThan(regions.length)
  })

  it('저장된 장면을 처음부터 다시 두어도 같은 판으로 끝난다', () => {
    let g = mapo.opening
    while (g.stage.name !== 'over') g = play(g, aiAction(g)).at(-1)!.game
    expect(g).toEqual(mapo.game)
  })
})

describe('대국의 결과', () => {
  it('1등은 재산이 가장 많고, 꼴찌는 맨 뒤이며, 갈 집은 1등이 가진 가장 비싼 집이다', () => {
    for (const { match } of all) {
      const { game, ranking, winner, payer, shop } = match
      expect(ranking[0]).toBe(winner)
      expect(ranking.at(-1)).toBe(payer)
      expect(assetsOf(game, winner)).toBe(Math.max(...ranking.map((s) => assetsOf(game, s))))
      const homes = game.plots.flatMap((p, i) => (p.owner === winner ? [game.board.shops[i]!.price] : []))
      if (homes.length > 0) {
        expect(game.plots[shop]!.owner).toBe(winner)
        expect(game.board.shops[shop]!.price).toBe(Math.max(...homes))
      }
    }
  })

  it('승부가 갈린 장면을 일어난 순서대로 셋까지 고른다', () => {
    for (const { match } of all) {
      const moments = momentsOf(match)
      expect(moments.length).toBeGreaterThan(0)
      expect(moments.length).toBeLessThanOrEqual(3)
      expect(moments.map((m) => m.round)).toEqual([...moments.map((m) => m.round)].sort((a, b) => a - b))
      for (const m of moments) expect(m.text).not.toMatch(/undefined|NaN/)
    }
  })

  it('가장 크게 낸 밥값은 늘 장면에 들어간다', () => {
    const paid = mapo.frames.flatMap((f) => (f.event.type === 'paid' ? [f.event] : [])).sort((a, b) => b.amount - a.amount)[0]!
    const sign = mapo.game.board.shops[paid.shop]!.sign
    expect(momentsOf(mapo).some((m) => m.kind === 'bill' && m.text.includes(sign))).toBe(true)
  })
})

describe('이긴 까닭과 진 까닭', () => {
  it('한 곳도 사지 못한 꼴찌는 그 까닭을 적고, 파산까지 했으면 한 줄로 적는다', () => {
    const poor = all.filter(({ match }) => !match.frames.some((f) => f.event.type === 'bought' && f.event.seat === match.payer))
    expect(poor.length).toBeGreaterThan(0)
    for (const { match } of poor) {
      const mine = momentsOf(match).filter((m) => m.seat === match.payer && m.kind !== 'bill')
      const broke = match.game.players[match.payer]!.out > 0
      expect(mine.map((m) => m.kind)).toEqual([broke ? 'broke' : 'none'])
      expect(mine[0]!.text).toMatch(broke ? /한 곳도 사지 못한 채 파산했습니다/ : /한 곳도 사지 못했습니다/)
    }
    for (const { match } of all.filter((x) => !poor.includes(x))) expect(momentsOf(match).some((m) => m.kind === 'none')).toBe(false)
  })

  it('1라운드에 앞서 끝까지 간 1등은 한 번도 내주지 않았다고 적는다', () => {
    const texts = all.flatMap(({ match }) => momentsOf(match).filter((m) => m.kind === 'lead'))
    for (const m of texts) expect(m.text).toMatch(m.round === 1 ? /한 번도 내주지 않았습니다/ : /제치고 앞섰습니다/)
    expect(texts.some((m) => m.round > 1)).toBe(true)
  })
})

describe('기보', () => {
  it('차례마다 누가 몇을 굴려 무엇을 했는지 한 줄씩 남긴다', () => {
    for (const { match } of all.slice(0, 10)) {
      const log = logOf(match)
      expect(log.length).toBe(match.frames.filter((f) => f.event.type === 'turn' || f.event.type === 'skip').length + 1)
      expect(log[0]).toMatchObject({ round: 1, seat: 0 })
      for (const t of log) {
        expect(t.notes.length, JSON.stringify(t)).toBeGreaterThan(0)
        expect(t.notes.join(' ')).not.toMatch(/undefined|NaN/)
      }
    }
  })

  it('재산은 시작부터 끝까지 라운드마다 한 번씩 재고, 마지막은 결과와 같다', () => {
    const wealth = wealthOf(mapo)
    expect(wealth).toHaveLength(models.length)
    for (const [seat, line] of wealth.entries()) {
      expect(line).toHaveLength(mapo.game.round + 1)
      expect(line[0]).toBe(assetsOf(mapo.opening, seat))
      expect(line.at(-1)).toBe(mapo.game.players[seat]!.out ? 0 : assetsOf(mapo.game, seat))
    }
  })
})
