/**
 * 실제 동네 판으로 게임을 많이 돌려 규칙의 균형을 본다. API를 부르지 않는다.
 *   node scripts/simulate.ts [판 수]
 */
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Archive } from '../lib/board/archive.ts'
import { deal, rng, SHOP_CELLS } from '../lib/board/deal.ts'
import { aiAction, pickOpponents } from '../lib/game/ai.ts'
import { newGame, oddsOf, ownedBy, play, type Action, type Game, type Seat } from '../lib/game/engine.ts'
import { matchOf } from '../lib/game/match.ts'

const archive = JSON.parse(gunzipSync(readFileSync('data/boards.json.gz')).toString()) as Archive
const models = Object.keys(archive.models)
const games = Number(process.argv[2] ?? 6000)

type Next = () => number
const canAsk = (g: Game) => models.filter((ai) => oddsOf(g, ai).all > 0)
/** 아무 AI에게나 묻는다 */
const anyone = (g: Game, next: Next) => canAsk(g)[Math.floor(next() * canAsk(g).length)]!
/** 남의 가게에 설 쪽지가 가장 적은 AI에게 묻는다 */
const safest = (g: Game, next: Next) => {
  const risk = (ai: string) => oddsOf(g, ai).others / oddsOf(g, ai).all
  return canAsk(g)
    .map((ai) => [risk(ai) + next() * 0.001, ai] as const)
    .sort((a, b) => a[0] - b[0])[0]![1]
}
const anything = () => true
const never = () => false
/** 사고 나서 판돈의 넷에 하나는 남긴다 */
const careful = (g: Game, price: number) => g.players[g.turn]!.cash - price >= g.board.cash * 0.25

const STYLES: Record<string, [ask: typeof anyone, buy: (g: Game, price: number, next: Next) => boolean]> = {
  '골라 묻고 아껴 산다': [safest, careful],
  '골라 묻고 다 산다': [safest, anything],
  '아무에게나 묻고 다 산다': [anyone, anything],
  '아무에게나 묻고 반만 산다': [anyone, (_g, _p, next) => next() < 0.5],
  '아무에게나 묻고 안 산다': [anyone, never],
}

function act(g: Game, [ask, buy]: (typeof STYLES)[string], next: Next): Action {
  if (g.stage.name === 'ask') return { type: 'ask', ai: ask(g, next) }
  if (g.stage.name === 'offer') return { type: buy(g, g.board.shops[g.stage.shop]!.price, next) ? 'buy' : 'pass' }
  // 택시는 살 수 있는 가장 비싼 빈집으로, 없으면 출발로 간다
  const dear = (list: number[]) => list.sort((a, b) => g.board.shops[b]!.price - g.board.shops[a]!.price)[0]
  const target = dear(ownedBy(g, -1).filter((i) => buy(g, g.board.shops[i]!.price, next)))
  return { type: 'ride', to: target === undefined ? 0 : SHOP_CELLS[target]! }
}

const percent = (n: number, of: number) => `${((n / of) * 100).toFixed(0)}%`

for (const humans of [1, 4]) {
  for (const [name, style] of Object.entries(STYLES)) {
    const t = { win: 0, last: 0, broke: 0, any: 0, turns: 0, bought: 0, tolls: 0, same: 0, seat: [0, 0, 0, 0], early: 0 }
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
        // 넷이 할 때는 첫 자리만 이 방식으로 두고 나머지는 아무에게나 묻고 아껴 산다
        for (const f of play(g, !human ? aiAction(g) : act(g, g.turn === 0 ? style : [anyone, careful], next))) {
          if (f.event.type === 'answer') t.turns++
          if (f.event.type === 'answer' && f.event.same) t.same++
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
      `${humans === 1 ? '혼자' : '넷이'} · ${name} 1등 ${percent(t.win, games)} 꼴찌 ${percent(t.last, games)} 파산 ${percent(t.broke, games)} | 한 판: 묻기 ${(t.turns / games).toFixed(1)} 또 그 집 ${(t.same / games).toFixed(1)} 구입 ${(t.bought / games).toFixed(1)} 밥값 ${(t.tolls / games).toFixed(1)} 누군가 파산 ${percent(t.any, games)} 일찍 끝남 ${percent(t.early, games)} | 자리별 1등 ${t.seat.map((s) => percent(s, games)).join(' ')}`,
    )
  }
}

// 먼저 두는 자리가 유리하면 안 된다. 넷이 모두 같은 요령으로 둘 때 자리마다 1등을 하는 비율을 본다
for (const name of ['골라 묻고 다 산다', '골라 묻고 아껴 산다', '아무에게나 묻고 다 산다']) {
  const wins = [0, 0, 0, 0]
  for (let n = 0; n < games; n++) {
    const region = archive.regions[n % archive.regions.length]!
    const seats: Seat[] = Array.from({ length: 4 }, (_, i) => ({ kind: 'human', name: `${i}`, piece: '' }))
    let g = newGame(deal(archive.pools[region.slug]![n % 4 === 3 ? 'coffee' : 'bap'], n), seats, n * 7919)
    const next = rng(n)
    while (g.stage.name !== 'over') for (const f of play(g, act(g, STYLES[name]!, next))) g = f.game
    wins[g.stage.ranking[0]!]!++
  }
  console.log(`넷이 모두 ${name} · 자리별 1등 ${wins.map((w) => percent(w, games)).join(' ')}`)
}

const league = archive.regions.flatMap(({ slug }) =>
  Array.from({ length: Math.ceil(games / 750) }, (_, i) => matchOf(archive.pools[slug]!.bap, models, { region: slug, day: `모의 ${i}`, menu: 'bap' })),
)
const share = (of: (m: (typeof league)[number]) => boolean) => percent(league.filter(of).length, league.length)
console.log(
  `AI 여섯의 대국 ${league.length}판 · 누군가 파산 ${share((m) => m.game.players.some((p) => p.out))} |`,
  models
    .map((ai) => `${ai.split('/')[1]} 1등 ${share((m) => m.game.seats[m.winner]!.ai === ai)} 쏨 ${share((m) => m.game.seats[m.payer]!.ai === ai)}`)
    .join(', '),
)
