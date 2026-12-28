/**
 * 실제 동네 판으로 게임을 많이 돌려 규칙의 균형을 본다. API를 부르지 않는다.
 *   node scripts/simulate.ts [판 수]
 */
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Archive } from '../lib/board/archive.ts'
import { deal, rng } from '../lib/board/deal.ts'
import { aiAction, pickOpponents } from '../lib/game/ai.ts'
import { newGame, play, type Action, type Game, type Seat } from '../lib/game/engine.ts'

const archive = JSON.parse(gunzipSync(readFileSync('data/boards.json.gz')).toString()) as Archive
const games = Number(process.argv[2] ?? 6000)

type Style = (g: Game, next: () => number) => Action
const seatOf = (g: Game) => g.players[g.turn]!
const taxi = (g: Game): Action => aiAction({ ...g, seats: g.seats.map((s) => ({ ...s, ai: s.ai ?? 'none' })) })
const STYLES: Record<string, Style> = {
  '다 산다': (g) => (g.stage.name === 'offer' ? { type: 'buy' } : g.stage.name === 'taxi' ? taxi(g) : { type: 'roll' }),
  '아껴 산다': (g) =>
    g.stage.name === 'offer'
      ? seatOf(g).cash - g.board.shops[g.stage.shop]!.price >= g.board.cash * 0.25
        ? { type: 'buy' }
        : { type: 'pass' }
      : g.stage.name === 'taxi'
        ? taxi(g)
        : { type: 'roll' },
  반반: (g, next) => (g.stage.name === 'offer' ? { type: next() < 0.5 ? 'buy' : 'pass' } : g.stage.name === 'taxi' ? taxi(g) : { type: 'roll' }),
  '안 산다': (g) => (g.stage.name === 'offer' ? { type: 'pass' } : g.stage.name === 'taxi' ? { type: 'ride', to: 0 } : { type: 'roll' }),
}

const percent = (n: number, of: number) => `${((n / of) * 100).toFixed(0)}%`

for (const humans of [1, 4]) {
  for (const [name, style] of Object.entries(STYLES)) {
    const t = { win: 0, last: 0, broke: 0, any: 0, turns: 0, bought: 0, tolls: 0, seat: [0, 0, 0, 0], early: 0 }
    for (let n = 0; n < games; n++) {
      const region = archive.regions[n % archive.regions.length]!
      const board = deal(archive.pools[region.slug]![n % 4 === 3 ? 'coffee' : 'bap'], n)
      const rivals = pickOpponents(board, 4 - humans, n)
      const seats: Seat[] = Array.from({ length: 4 }, (_, i) =>
        i < humans ? { kind: 'human', name: `${i}`, piece: '' } : { kind: 'ai', name: `${i}`, piece: '', ai: rivals[i - humans]! },
      )
      let g = newGame(board, seats, n * 7919)
      const next = rng(n)
      while (g.stage.name !== 'over') {
        const human = g.seats[g.turn]!.kind === 'human'
        // 넷이 할 때는 첫 자리만 이 방식으로 두고 나머지는 아껴 산다.
        const act = !human ? aiAction(g) : g.turn === 0 ? style(g, next) : STYLES['아껴 산다']!(g, next)
        for (const f of play(g, act)) {
          if (f.event.type === 'dice') t.turns++
          if (f.event.type === 'bought') t.bought++
          if (f.event.type === 'paid') t.tolls++
          g = f.game
        }
      }
      const { ranking } = g.stage
      t.seat[ranking[0]!]!++
      if (ranking[0] === 0) t.win++
      if (ranking[3] === 0) t.last++
      if (g.players[0]!.out) t.broke++
      if (g.players.some((p) => p.out)) t.any++
      if (g.round < 8) t.early++
    }
    console.log(
      `${humans === 1 ? '혼자' : '넷이'} · ${name.padEnd(5)} 1등 ${percent(t.win, games)} 꼴찌 ${percent(t.last, games)} 파산 ${percent(t.broke, games)} | 한 판: 굴림 ${(t.turns / games).toFixed(1)} 구입 ${(t.bought / games).toFixed(1)} 밥값 ${(t.tolls / games).toFixed(1)} 누군가 파산 ${percent(t.any, games)} 일찍 끝남 ${percent(t.early, games)} | 자리별 1등 ${t.seat.map((s) => percent(s, games)).join(' ')}`,
    )
  }
}
