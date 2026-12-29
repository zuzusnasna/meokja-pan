import { LAYOUT, rng, SHOP_CELLS, type Board } from '../board/deal.ts'
import type { Shop } from '../board/pool.ts'
import { countOf, draw, slipsOf } from '../board/slips.ts'

/**
 * 먹자판 규칙. 화면을 모르는 순수 함수다.
 * 주사위가 없다. 제 차례에 AI 하나를 골라 물으면, 그 AI가 실제 답변에서 댄 집 하나가 나오고 말이 그 집으로 간다.
 * play()는 받은 판을 바꾸지 않고, 벌어진 일을 하나씩 그 직후의 판과 함께 돌려준다.
 */
export const ROUNDS = 8
export const MAX_STAMPS = 3
const TOLL_RATE = 0.35
/** 늦게 두는 자리일수록 살 집이 줄어드는 만큼 더 갖고 시작한다. scripts/simulate.ts로 맞춘 값이다 */
const LATE_BONUS = 10_000
const RESALE = 0.5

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

export type Stage = { name: 'ask' } | { name: 'offer'; shop: number } | { name: 'taxi' } | { name: 'over'; ranking: number[] }

export interface Game {
  board: Board
  seats: Seat[]
  players: Player[]
  plots: Plot[]
  turn: number
  round: number
  seed: number
  /** 마지막으로 들은 답. 이 판에 댄 집이 없는 AI였으면 shop이 null이다 */
  said: { ai: string; shop: number | null } | null
  stage: Stage
}

/** 묻는 동작의 shop은 답을 정해 두고 시험할 때만 쓴다 */
export type Action = { type: 'ask'; ai: string; shop?: number } | { type: 'buy' } | { type: 'pass' } | { type: 'ride'; to: number }

export type Event =
  | { type: 'turn'; seat: number; round: number }
  /** ai가 shop을 댔다. 이미 서 있는 집을 또 댔으면 same이고, 이 판에 댄 집이 없으면 shop이 null이다 */
  | { type: 'answer'; seat: number; ai: string; shop: number | null; same: boolean }
  | { type: 'move'; seat: number; path: number[] }
  | { type: 'salary'; seat: number; amount: number }
  | { type: 'offer'; seat: number; shop: number }
  | { type: 'bought'; seat: number; shop: number; price: number }
  | { type: 'passed'; seat: number; shop: number; why: 'choice' | 'cash' }
  | { type: 'bill'; seat: number; to: number; shop: number; amount: number }
  | { type: 'sold'; seat: number; shop: number; amount: number }
  | { type: 'paid'; seat: number; to: number; shop: number; amount: number }
  | { type: 'broke'; seat: number }
  | { type: 'stamp'; seat: number; shop: number; stamps: number }
  | { type: 'visit'; seat: number; shop: number }
  | { type: 'rest'; seat: number }
  | { type: 'skip'; seat: number }
  | { type: 'party'; seat: number; paid: number[] }
  | { type: 'taxi'; seat: number }
  | { type: 'ride'; seat: number; to: number }
  | { type: 'over'; ranking: number[] }

export interface Frame {
  event: Event
  game: Game
}

const thousand = (n: number) => Math.round(n / 1000) * 1000

/** 회식 칸에서 한 사람에게 걷는 돈 */
export const partyFee = (board: Board) => Math.max(5_000, thousand(board.salary / 5))

export function newGame(board: Board, seats: Seat[], seed: number): Game {
  return {
    board,
    seats,
    players: seats.map((_, i) => ({ cash: board.cash + i * LATE_BONUS, at: 0, resting: false, out: 0 })),
    plots: board.shops.map(() => ({ owner: -1, stamps: 0 })),
    turn: 0,
    round: 1,
    seed: seed >>> 0,
    said: null,
    stage: { name: 'ask' },
  }
}

/** 앞에 있는 가장 가까운 모퉁이 */
const nextCorner = (cell: number) => ((Math.floor(cell / 4) + 1) * 4) % LAYOUT.length

const sideOf = (shop: number) => Math.floor(shop / 3)

/** 한 변의 세 집을 모두 가졌는지 */
export function hasSide(game: Game, shop: number): boolean {
  const { owner } = game.plots[shop]!
  return owner >= 0 && game.plots.every((p, i) => sideOf(i) !== sideOf(shop) || p.owner === owner)
}

/** 밥값. 단골 도장 하나마다 반씩 더 받고, 한 변을 다 가지면 두 배를 받는다. */
export const tollAt = (shop: Shop, stamps: number, side = false) => thousand(shop.price * TOLL_RATE * (side ? 2 : 1) * (1 + 0.5 * stamps))

export const tollOf = (game: Game, shop: number) => tollAt(game.board.shops[shop]!, game.plots[shop]!.stamps, hasSide(game, shop))

/** 그 자리가 가진 가게. seat가 -1이면 주인 없는 가게 */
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

/** 지금 차례인 사람이 그 AI에게 물었을 때, 쪽지 all장 가운데 남의 가게에 서게 되는 것과 내 가게에 서게 되는 것 */
export function oddsOf(game: Game, ai: string): { all: number; others: number; mine: number } {
  const slips = slipsOf(game.board.shops, ai)
  const count = (of: (owner: number) => boolean) => countOf(slips.filter((_, i) => of(game.plots[i]!.owner)))
  return { all: countOf(slips), others: count((o) => o >= 0 && o !== game.turn), mine: count((o) => o === game.turn) }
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
      g.stage = { name: 'ask' }
      return emit({ type: 'turn', seat: g.turn, round: g.round })
    }
  }

  /** 앞으로만 걷는다. 출발을 지나면 월급을 받는다 */
  const walkTo = (cell: number) => {
    const steps = (cell - me.at + LAYOUT.length) % LAYOUT.length
    const path = Array.from({ length: steps }, (_, i) => (me.at + i + 1) % LAYOUT.length)
    me.at = cell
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
      return nextTurn()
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
    nextTurn()
  }

  const { stage } = g
  if (action.type === 'ask' && stage.name === 'ask') {
    const { ai } = action
    const next = rng(g.seed)
    const shop = action.shop ?? draw(slipsOf(g.board.shops, ai), next())
    // 이 판에 댄 집이 없는 AI에게 사람은 물을 수 없다. 그 AI가 직접 앉아 있으면 모퉁이로만 다닌다
    if (shop === null && g.seats[seat]!.kind === 'human') return []
    g.seed = Math.floor(next() * 4294967296)
    g.said = { ai, shop }
    const same = shop !== null && SHOP_CELLS[shop] === me.at
    emit({ type: 'answer', seat, ai, shop, same })
    walkTo(shop === null || same ? nextCorner(me.at) : SHOP_CELLS[shop]!)
    land()
  } else if (action.type === 'buy' && stage.name === 'offer') {
    const { shop } = stage
    const { price } = shopAt(shop)
    me.cash -= price
    g.plots[shop] = { owner: seat, stamps: 0 }
    emit({ type: 'bought', seat, shop, price })
    nextTurn()
  } else if (action.type === 'pass' && stage.name === 'offer') {
    emit({ type: 'passed', seat, shop: stage.shop, why: g.seats[seat]!.kind === 'human' ? 'choice' : 'cash' })
    nextTurn()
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
