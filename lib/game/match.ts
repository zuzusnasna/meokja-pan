import { faceOf } from '../ais.ts'
import { deal, hash, LAYOUT, rng } from '../board/deal.ts'
import type { Menu, Shop } from '../board/pool.ts'
import { josa, native, won } from '../format.ts'
import { aiAction } from './ai.ts'
import { assetsOf, newGame, play, verdict, type Frame, type Game, type Seat } from './engine.ts'
import { pledgeOf } from './pledge.ts'
import { boardSeed } from './table.ts'

/**
 * 오늘의 AI 대국. 측정한 AI가 모두 앉아 오늘의 판을 사람보다 먼저 한 번 둔다.
 * AI가 직접 두는 것은 아니다. 저마다 자기가 답변에서 부른 집에만 돈을 거는 규칙(aiAction)으로 두고 주사위는 날짜로 정한다.
 */
export interface Match {
  /** 첫 주사위를 굴리기 전의 판. 여기서부터 다시 두면 같은 판이 된다 */
  opening: Game
  frames: Frame[]
  /** 끝난 판 */
  game: Game
  /** 1등부터 꼴찌까지의 자리 번호 */
  ranking: number[]
  winner: number
  payer: number
  /** 1등이 고른 집. 가진 집 가운데 가장 비싼 집이다 */
  shop: number
}

export interface Where {
  region: string
  day: string
  menu: Menu
}

/** 같은 날 같은 동네면 누가 열어도 같은 자리, 같은 주사위다. */
export function matchTable(shops: Shop[], models: string[], { region, day, menu }: Where): Game {
  const seed = hash(`대국:${region}:${day}:${menu}`)
  const next = rng(seed)
  const order = [...models].sort()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  const seats = order.map((ai): Seat => ({ kind: 'ai', ai, name: faceOf(ai).short, piece: faceOf(ai).can }))
  return newGame(deal(shops, boardSeed(region, day, menu, 1)), seats, seed)
}

export function matchOf(shops: Shop[], models: string[], where: Where): Match {
  const opening = matchTable(shops, models, where)
  const frames: Frame[] = []
  let game = opening
  while (game.stage.name !== 'over') {
    frames.push(...play(game, aiAction(game)))
    game = frames.at(-1)!.game
  }
  const { winner, payer, choices } = verdict(game)
  const { ranking } = game.stage
  return { opening, frames, game, ranking, winner, payer, shop: choices[0]! }
}

/** 꼴찌를 한 AI가 쓰는 각서의 글. 사람이 쓰는 것과 같다. */
export const pledgeIn = ({ game, winner, payer, shop }: Match, nick: string, menu: Menu) =>
  pledgeOf(game, { winner, payer, choices: [shop] }, game.board.shops[shop]!.sign, nick, menu)

/** 자리마다 시작할 때와 라운드가 끝날 때의 재산. 파산하면 0이다. */
export function wealthOf({ opening, frames, game }: Match): number[][] {
  const lines = opening.seats.map((_, i) => [assetsOf(opening, i)])
  const worth = (g: Game, i: number) => (g.players[i]!.out ? 0 : assetsOf(g, i))
  let before = opening
  for (const { game: g } of frames) {
    if (g.round > before.round) lines.forEach((line, i) => line.push(worth(before, i)))
    before = g
  }
  lines.forEach((line, i) => line.push(worth(game, i)))
  return lines
}

export interface Moment {
  round: number
  kind: 'bill' | 'broke' | 'lead' | 'side' | 'none'
  /** 이야기의 주인공 자리 */
  seat: number
  text: string
}

const SIDES = ['노랑', '초록', '파랑', '빨강']

/**
 * 승부가 갈린 장면을 일어난 순서대로 셋까지 고른다.
 * 한 곳도 사지 못한 꼴찌, 가장 큰 밥값, 파산, 1등이 마지막으로 앞지른 때, 한 골목을 다 가진 때 순으로 먼저 고른다.
 */
export function momentsOf({ opening, frames, game, winner, payer }: Match): Moment[] {
  const { seats, board } = opening
  const name = (seat: number) => seats[seat]!.name
  const lead = (g: Game) => {
    const worth = g.players.map((p, i) => (p.out ? 0 : assetsOf(g, i)))
    return worth.indexOf(Math.max(...worth))
  }
  const found: (Moment & { at: number; rank: number })[] = []
  let bill = { amount: 0, at: 0, round: 0, seat: 0, to: 0, shop: 0 }
  let ahead: { at: number; round: number; over: number } | null = null
  let first = lead(opening)
  const full = new Set<number>()
  const buyers = new Set(frames.flatMap(({ event: e }) => (e.type === 'bought' ? [e.seat] : [])))

  frames.forEach(({ event: e, game: g }, at) => {
    const { round } = g
    if (e.type === 'paid' && e.amount > bill.amount) bill = { amount: e.amount, at, round, seat: e.seat, to: e.to, shop: e.shop }
    if (e.type === 'broke') {
      const none = buyers.has(e.seat) ? '' : '한 곳도 사지 못한 채 '
      found.push({ at, round, rank: none && e.seat === payer ? 0 : 2, kind: 'broke', seat: e.seat, text: `${josa(name(e.seat), '이/가')} ${none}파산했습니다` })
    }
    if (e.type === 'bought') {
      const side = Math.floor(e.shop / 3)
      if (!full.has(side) && g.plots.slice(side * 3, side * 3 + 3).every((p) => p.owner === e.seat)) {
        full.add(side)
        found.push({ at, round, rank: 4, kind: 'side', seat: e.seat, text: `${josa(name(e.seat), '이/가')} ${SIDES[side]} 골목 세 집을 모두 가졌습니다` })
      }
    }
    const now = lead(g)
    if (now === first) return
    if (now === winner) ahead = { at, round, over: first }
    first = now
  })

  if (bill.amount > 0)
    found.push({
      ...{ at: bill.at, round: bill.round, seat: bill.seat },
      rank: 1,
      kind: 'bill',
      text: `${josa(name(bill.seat), '이/가')} ${name(bill.to)}의 ${board.shops[bill.shop]!.sign}에서 밥값 ${josa(won(bill.amount), '을/를')} 냈습니다`,
    })
  const last = ahead as { at: number; round: number; over: number } | null
  if (last)
    found.push({
      ...{ at: last.at, round: last.round, seat: winner },
      rank: 3,
      kind: 'lead',
      text:
        last.round === 1
          ? `${josa(name(winner), '이/가')} 앞선 뒤로 1등을 한 번도 내주지 않았습니다`
          : `${josa(name(winner), '이/가')} ${josa(name(last.over), '을/를')} 제치고 앞섰습니다`,
    })
  if (!buyers.has(payer) && !game.players[payer]!.out) {
    const past = frames.filter(({ event: e }) => e.type === 'passed' && e.seat === payer && e.why === 'unknown').length
    found.push({
      ...{ at: frames.length, round: game.round, seat: payer },
      rank: 0,
      kind: 'none',
      text: `${josa(name(payer), '은/는')} 끝내 한 곳도 사지 못했습니다${past > 2 ? `. 부른 적 없는 집 앞만 ${native(past)} 번 지났습니다` : ''}`,
    })
  }
  return found
    .sort((a, b) => a.rank - b.rank || b.at - a.at)
    .slice(0, 3)
    .sort((a, b) => a.at - b.at)
    .map(({ round, kind, seat, text }) => ({ round, kind, seat, text }))
}

/** 기보 한 줄. 한 자리의 차례 하나다. */
export interface Turn {
  round: number
  seat: number
  /** 굴린 눈. 같은 눈이 나와 더 굴렸으면 여럿이다 */
  dice: [number, number][]
  notes: string[]
}

/** 차례마다 몇을 굴려 무엇을 했는지 적는다. */
export function logOf({ opening, frames }: Match): Turn[] {
  const { seats, board } = opening
  const name = (seat: number) => seats[seat]!.name
  const sign = (shop: number) => board.shops[shop]!.sign
  const log: Turn[] = [{ round: 1, seat: opening.turn, dice: [], notes: [] }]
  for (const { event: e, game } of frames) {
    if (e.type === 'turn' || e.type === 'skip') log.push({ round: game.round, seat: e.seat, dice: [], notes: [] })
    const now = log.at(-1)!
    const note = (text: string) => void now.notes.push(text)
    switch (e.type) {
      case 'dice':
        now.dice.push(e.dice)
        break
      case 'skip':
        note('줄을 서느라 쉼')
        break
      case 'salary':
        // 지나가며 받는 월급은 매번 있는 일이라 적지 않는다
        if (game.players[e.seat]!.at === 0) note(`출발에 서서 월급 ${won(e.amount)}`)
        break
      case 'card':
        note(`한마디 카드를 뽑아 ${josa(sign(e.shop), '으로/로')}`)
        break
      case 'ride': {
        const cell = LAYOUT[e.to]!
        note(`택시로 ${cell.kind === 'shop' ? sign(cell.shop) : '출발'}까지`)
        break
      }
      case 'bought':
        note(`${josa(sign(e.shop), '을/를')} ${won(e.price)}에 삼`)
        break
      case 'passed':
        note(`${sign(e.shop)} 지나감, ${e.why === 'unknown' ? '부른 적 없는 집' : '돈이 모자람'}`)
        break
      case 'stamp':
        note(`${sign(e.shop)}에 단골 도장 ${e.stamps}개`)
        break
      case 'visit':
        note(`단골집 ${sign(e.shop)}에 들름`)
        break
      case 'paid':
        note(`${name(e.to)}의 ${sign(e.shop)}에서 밥값 ${won(e.amount)}`)
        break
      case 'sold':
        note(`${josa(sign(e.shop), '을/를')} ${won(e.amount)}에 넘김`)
        break
      case 'broke':
        note('파산')
        break
      case 'party':
        note(`회식비 ${won(e.paid.reduce((a, b) => a + b, 0))} 걷음`)
        break
      case 'rest':
        note('웨이팅에 걸림')
        break
    }
  }
  return log
}
