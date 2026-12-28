import { LAYOUT, rng, SHOP_CELLS, type Board } from '../board/deal.ts'
import type { Shop } from '../board/pool.ts'

/**
 * 먹자판 규칙. 화면을 모르는 순수 함수다.
 * play()는 받은 판을 바꾸지 않고, 벌어진 일을 하나씩 그 직후의 판과 함께 돌려준다.
 */
export const ROUNDS = 8
export const MAX_STAMPS = 3
const TOLL_RATE = 0.5
/** 늦게 두는 자리일수록 살 집이 줄어드는 만큼 더 갖고 시작한다. scripts/simulate.ts로 맞춘 값이다 */
const LATE_BONUS = 10_000
const RESALE = 0.5
const MAX_AGAIN = 2

export interface Seat {
  kind: 'human' | 'ai'
  name: string
  piece: string
  /** AI 자리면 model_id */
  ai?: string
}

export interface Player {
  cash: number
  at: number
  resting: boolean
  /** 0이면 놀고 있는 사람, 1부터는 파산한 순서 */
  out: number
}

export interface Plot {
  /** 주인 자리 번호. 없으면 -1 */
  owner: number
  stamps: number
}

export type Stage = { name: 'roll' } | { name: 'offer'; shop: number } | { name: 'taxi' } | { name: 'over'; ranking: number[] }

export interface Game {
  board: Board
  seats: Seat[]
  players: Player[]
  plots: Plot[]
  /** 한마디 카드 더미. 가게 번호가 들어 있다 */
  deck: number[]
  turn: number
  round: number
  /** 이번 차례에 같은 눈으로 더 굴린 횟수 */
  again: number
  seed: number
  dice: [number, number] | null
  stage: Stage
}

export type Action = { type: 'roll'; dice?: [number, number] } | { type: 'buy' } | { type: 'pass' } | { type: 'ride'; to: number }

export type Event =
  | { type: 'turn'; seat: number; round: number }
  | { type: 'dice'; seat: number; dice: [number, number] }
  | { type: 'move'; seat: number; path: number[] }
  | { type: 'salary'; seat: number; amount: number }
  | { type: 'offer'; seat: number; shop: number }
  | { type: 'bought'; seat: number; shop: number; price: number }
  | { type: 'passed'; seat: number; shop: number; why: 'choice' | 'cash' | 'unknown' }
  | { type: 'bill'; seat: number; to: number; shop: number; amount: number }
  | { type: 'sold'; seat: number; shop: number; amount: number }
  | { type: 'paid'; seat: number; to: number; shop: number; amount: number }
  | { type: 'broke'; seat: number }
  | { type: 'stamp'; seat: number; shop: number; stamps: number }
  | { type: 'visit'; seat: number; shop: number }
  | { type: 'card'; seat: number; shop: number }
  | { type: 'rest'; seat: number }
  | { type: 'skip'; seat: number }
  | { type: 'party'; seat: number; paid: number[] }
  | { type: 'taxi'; seat: number }
  | { type: 'ride'; seat: number; to: number }
  | { type: 'again'; seat: number }
  | { type: 'over'; ranking: number[] }

export interface Frame {
  event: Event
  game: Game
}

const thousand = (n: number) => Math.round(n / 1000) * 1000

/** 회식 칸에서 한 사람에게 걷는 돈 */
export const partyFee = (board: Board) => Math.max(5_000, thousand(board.salary / 5))

export function newGame(board: Board, seats: Seat[], seed: number): Game {
  const next = rng(seed)
  const told = board.shops.map((s, i) => (s.quotes.length > 0 ? i : -1)).filter((i) => i >= 0)
  const deck = told.length > 0 ? told : board.shops.map((_, i) => i)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return {
    board,
    seats,
    players: seats.map((_, i) => ({ cash: board.cash + i * LATE_BONUS, at: 0, resting: false, out: 0 })),
    plots: board.shops.map(() => ({ owner: -1, stamps: 0 })),
    deck,
    turn: 0,
    round: 1,
    again: 0,
    seed: Math.floor(next() * 4294967296),
    dice: null,
    stage: { name: 'roll' },
  }
}

const sideOf = (shop: number) => Math.floor(shop / 3)

/** 한 변의 세 집을 모두 가졌는지 */
export function hasSide(game: Game, shop: number): boolean {
  const { owner } = game.plots[shop]!
  return owner >= 0 && game.plots.every((p, i) => sideOf(i) !== sideOf(shop) || p.owner === owner)
}

/** 밥값. 단골 도장 하나마다 반씩 더 받고, 한 변을 다 가지면 두 배를 받는다. */
export const tollAt = (shop: Shop, stamps: number, side = false) => thousand(shop.price * TOLL_RATE * (side ? 2 : 1) * (1 + 0.5 * stamps))

export const tollOf = (game: Game, shop: number) => tollAt(game.board.shops[shop]!, game.plots[shop]!.stamps, hasSide(game, shop))

export const ownedBy = (game: Game, seat: number) => game.plots.flatMap((p, i) => (p.owner === seat ? [i] : []))

export function assetsOf(game: Game, seat: number): number {
  return game.players[seat]!.cash + ownedBy(game, seat).reduce((sum, i) => sum + game.board.shops[i]!.price, 0)
}

/** 1등부터 꼴찌까지. 파산한 사람은 뒤로 가고, 먼저 파산할수록 더 뒤다. */
export function rankingOf(game: Game): number[] {
  const { players } = game
  return players
    .map((_, i) => i)
    .sort((a, b) => {
      const oa = players[a]!.out
      const ob = players[b]!.out
      if (oa || ob) return oa && ob ? ob - oa : oa ? 1 : -1
      return assetsOf(game, b) - assetsOf(game, a) || ownedBy(game, b).length - ownedBy(game, a).length || b - a
    })
}

export interface Verdict {
  winner: number
  /** 사람 가운데 가장 뒤처진 자리. AI끼리 둔 판이면 꼴찌 AI */
  payer: number
  /** 1등이 고를 수 있는 가게. 비싼 집부터 */
  choices: number[]
}

export function verdict(game: Game): Verdict {
  const ranking = game.stage.name === 'over' ? game.stage.ranking : rankingOf(game)
  const winner = ranking[0]!
  const payer = [...ranking].reverse().find((s) => game.seats[s]!.kind === 'human') ?? ranking[ranking.length - 1]!
  const mine = ownedBy(game, winner)
  const choices = (mine.length > 0 ? mine : game.board.shops.map((_, i) => i)).sort((a, b) => game.board.shops[b]!.price - game.board.shops[a]!.price)
  return { winner, payer, choices }
}

const copy = (g: Game): Game => ({
  ...g,
  players: g.players.map((p) => ({ ...p })),
  plots: g.plots.map((p) => ({ ...p })),
  deck: [...g.deck],
  stage: g.stage.name === 'over' ? { name: 'over', ranking: [...g.stage.ranking] } : { ...g.stage },
})

export function play(before: Game, action: Action): Frame[] {
  const g = copy(before)
  const frames: Frame[] = []
  const emit = (event: Event) => void frames.push({ event, game: copy(g) })
  const seat = g.turn
  const me = g.players[seat]!
  const shopAt = (i: number) => g.board.shops[i]!

  const finish = () => {
    g.stage = { name: 'over', ranking: rankingOf(g) }
    emit({ type: 'over', ranking: g.stage.ranking })
  }

  const nextTurn = () => {
    g.again = 0
    const alive = g.players.filter((p) => !p.out).length
    const humans = g.seats.flatMap((s, i) => (s.kind === 'human' ? [g.players[i]!] : []))
    // 사람이 모두 파산하면 끝난다. 처음부터 AI끼리 두는 판은 끝까지 둔다
    if (alive <= 1 || (humans.length > 0 && humans.every((p) => p.out))) return finish()
    for (;;) {
      g.turn = (g.turn + 1) % g.seats.length
      if (g.turn === 0 && ++g.round > ROUNDS) {
        g.round = ROUNDS
        return finish()
      }
      const p = g.players[g.turn]!
      if (p.out) continue
      if (p.resting) {
        p.resting = false
        emit({ type: 'skip', seat: g.turn })
        continue
      }
      g.stage = { name: 'roll' }
      return emit({ type: 'turn', seat: g.turn, round: g.round })
    }
  }

  const endMove = () => {
    const double = g.dice !== null && g.dice[0] === g.dice[1]
    if (double && !me.resting && !me.out && g.again < MAX_AGAIN) {
      g.again++
      g.stage = { name: 'roll' }
      return emit({ type: 'again', seat })
    }
    nextTurn()
  }

  const walk = (steps: number) => {
    const path = Array.from({ length: steps }, (_, i) => (me.at + i + 1) % LAYOUT.length)
    me.at = path[path.length - 1] ?? me.at
    emit({ type: 'move', seat, path })
    if (path.includes(0)) {
      me.cash += g.board.salary
      emit({ type: 'salary', seat, amount: g.board.salary })
    }
  }

  const settle = (shop: number) => {
    const plot = g.plots[shop]!
    const owner = plot.owner
    const amount = tollOf(g, shop)
    emit({ type: 'bill', seat, to: owner, shop, amount })
    const cheapest = () => ownedBy(g, seat).sort((a, b) => shopAt(a).price - shopAt(b).price)[0]
    for (let s = cheapest(); me.cash < amount && s !== undefined; s = cheapest()) {
      const back = thousand(shopAt(s).price * RESALE)
      g.plots[s] = { owner: -1, stamps: 0 }
      me.cash += back
      emit({ type: 'sold', seat, shop: s, amount: back })
    }
    const paid = Math.min(me.cash, amount)
    me.cash -= paid
    g.players[owner]!.cash += paid
    emit({ type: 'paid', seat, to: owner, shop, amount: paid })
    if (paid < amount) {
      me.out = 1 + g.players.filter((p) => p.out).length
      emit({ type: 'broke', seat })
    }
  }

  const land = () => {
    const cell = LAYOUT[me.at]!
    if (cell.kind === 'card') {
      const shop = g.deck.shift()!
      g.deck.push(shop)
      emit({ type: 'card', seat, shop })
      walk((SHOP_CELLS[shop]! - me.at + LAYOUT.length) % LAYOUT.length)
      return land()
    }
    if (cell.kind === 'corner') {
      if (cell.corner === 'taxi') {
        g.stage = { name: 'taxi' }
        return emit({ type: 'taxi', seat })
      }
      if (cell.corner === 'wait') {
        me.resting = true
        emit({ type: 'rest', seat })
      }
      if (cell.corner === 'party') {
        const fee = partyFee(g.board)
        const paid = g.players.map((p, i) => (i === seat || p.out ? 0 : Math.min(fee, p.cash)))
        paid.forEach((n, i) => (g.players[i]!.cash -= n))
        me.cash += paid.reduce((a, b) => a + b, 0)
        emit({ type: 'party', seat, paid })
      }
      return endMove()
    }
    const plot = g.plots[cell.shop]!
    if (plot.owner === -1) {
      if (me.cash >= shopAt(cell.shop).price) {
        g.stage = { name: 'offer', shop: cell.shop }
        return emit({ type: 'offer', seat, shop: cell.shop })
      }
      emit({ type: 'passed', seat, shop: cell.shop, why: 'cash' })
    } else if (plot.owner === seat) {
      if (plot.stamps < MAX_STAMPS) {
        plot.stamps++
        emit({ type: 'stamp', seat, shop: cell.shop, stamps: plot.stamps })
      } else emit({ type: 'visit', seat, shop: cell.shop })
    } else settle(cell.shop)
    endMove()
  }

  const { stage } = g
  if (action.type === 'roll' && stage.name === 'roll') {
    const next = rng(g.seed)
    const dice = action.dice ?? [1 + Math.floor(next() * 6), 1 + Math.floor(next() * 6)]
    g.seed = Math.floor(next() * 4294967296)
    g.dice = dice
    emit({ type: 'dice', seat, dice })
    walk(dice[0] + dice[1])
    land()
  } else if (action.type === 'buy' && stage.name === 'offer') {
    const { shop } = stage
    const { price } = shopAt(shop)
    me.cash -= price
    g.plots[shop] = { owner: seat, stamps: 0 }
    emit({ type: 'bought', seat, shop, price })
    endMove()
  } else if (action.type === 'pass' && stage.name === 'offer') {
    const { ai } = g.seats[seat]!
    const why = ai === undefined ? 'choice' : shopAt(stage.shop).ais.includes(ai) ? 'cash' : 'unknown'
    emit({ type: 'passed', seat, shop: stage.shop, why })
    endMove()
  } else if (action.type === 'ride' && stage.name === 'taxi' && LAYOUT[action.to] && action.to !== me.at) {
    me.at = action.to
    emit({ type: 'ride', seat, to: action.to })
    if (action.to === 0) {
      me.cash += g.board.salary
      emit({ type: 'salary', seat, amount: g.board.salary })
    }
    land()
  }
  return frames
}
