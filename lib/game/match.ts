import { faceOf } from '../ais.ts'
import { deal, hash, LAYOUT, rng } from '../board/deal.ts'
import type { Menu, Shop } from '../board/pool.ts'
import { josa, native, won } from '../format.ts'
import { aiAction } from './ai.ts'
import { assetsOf, newGame, ownedBy, play, verdict, type Frame, type Game, type Seat } from './engine.ts'
import { pledgeOf } from './pledge.ts'
import { boardSeed } from './table.ts'

/**
 * 오늘의 AI 대국. 측정한 AI가 모두 앉아 오늘의 판을 사람보다 먼저 한 번 둔다.
 * AI가 직접 두는 것은 아니다. 저마다 제 통에서 쪽지를 뽑아(aiAction) 자기가 답변에서 댄 집으로만 다니고, 어느 쪽지가 나올지는 날짜로 정한다.
 */
export interface Match {
  /** 첫 쪽지를 뽑기 전의 판. 여기서부터 다시 두면 같은 판이 된다 */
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

/** 같은 날 같은 동네면 누가 열어도 같은 자리, 같은 쪽지다. */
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

/** 1등이 이긴 까닭과 꼴찌가 진 까닭을 한 문장씩. 둘 다 자기가 댄 집에서 나온다. */
export function whyOf({ frames, game, winner, payer }: Match): { winner: string; payer: string } {
  const name = (seat: number) => game.seats[seat]!.name
  const tolls = frames.flatMap(({ event: e }) => (e.type === 'paid' ? [e] : []))
  const total = (list: typeof tolls) => won(list.reduce((sum, e) => sum + e.amount, 0))

  const best = [
    ...Map.groupBy(
      tolls.filter((e) => e.to === winner),
      (e) => e.shop,
    ),
  ]
    .map(([shop, list]) => ({ shop, list, sum: list.reduce((n, e) => n + e.amount, 0) }))
    .sort((a, b) => b.sum - a.sum)[0]
  const homes = ownedBy(game, winner).length
  const top = best
    ? `${game.board.shops[best.shop]!.sign}에서만 밥값을 ${native(best.list.length)} 번, 모두 ${total(best.list)} 받았습니다`
    : homes > 0
      ? `가게 ${native(homes)} 곳을 사고 돈을 지켰습니다`
      : '밥값을 가장 적게 냈습니다'

  const paid = tolls.filter((e) => e.seat === payer)
  const last =
    paid.length > 0 ? `남이 산 집을 ${native(paid.length)} 번 대고 밥값으로 ${josa(total(paid), '을/를')} 냈습니다` : '밥값을 한 번도 받지 못했습니다'
  return { winner: `${josa(name(winner), '은/는')} ${top}`, payer: `${josa(name(payer), '은/는')} ${last}` }
}

export interface Moment {
  round: number
  kind: 'bill' | 'broke' | 'lead' | 'side' | 'same'
  /** 이야기의 주인공 자리 */
  seat: number
  text: string
}

const SIDES = ['노랑', '초록', '파랑', '빨강']

/**
 * 승부가 갈린 장면을 일어난 순서대로 셋까지 고른다.
 * 가장 큰 밥값, 같은 집만 되풀이해 댄 AI, 파산, 1등이 마지막으로 앞지른 때, 한 골목을 다 가진 때 순으로 먼저 고른다.
 */
export function momentsOf({ opening, frames, winner }: Match): Moment[] {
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
  /** 자리마다 어느 집을 몇 번 댔나 */
  const told = opening.seats.map(() => new Map<number, number>())
  let habit = { times: 0, at: 0, round: 0, seat: 0, shop: 0 }

  frames.forEach(({ event: e, game: g }, at) => {
    const { round } = g
    if (e.type === 'paid' && e.amount > bill.amount) bill = { amount: e.amount, at, round, seat: e.seat, to: e.to, shop: e.shop }
    if (e.type === 'answer' && e.shop !== null) {
      const times = (told[e.seat]!.get(e.shop) ?? 0) + 1
      told[e.seat]!.set(e.shop, times)
      if (times > habit.times) habit = { times, at, round, seat: e.seat, shop: e.shop }
    }
    if (e.type === 'broke') found.push({ at, round, rank: 2, kind: 'broke', seat: e.seat, text: `${josa(name(e.seat), '이/가')} 파산했습니다` })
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
      rank: 0,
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
  if (habit.times > 3)
    found.push({
      ...{ at: habit.at, round: habit.round, seat: habit.seat },
      rank: 1,
      kind: 'same',
      text: `${josa(name(habit.seat), '이/가')} ${josa(board.shops[habit.shop]!.sign, '을/를')} ${native(habit.times)} 번째 댔습니다`,
    })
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
  /** 제 통에서 나온 집. 쉬었거나 아는 집이 없으면 null */
  said: string | null
  notes: string[]
}

/** 차례마다 어느 집을 대서 무슨 일이 있었는지 적는다. */
export function logOf({ opening, frames }: Match): Turn[] {
  const { seats, board } = opening
  const name = (seat: number) => seats[seat]!.name
  const sign = (shop: number) => board.shops[shop]!.sign
  const log: Turn[] = [{ round: 1, seat: opening.turn, said: null, notes: [] }]
  for (const { event: e, game } of frames) {
    if (e.type === 'turn' || e.type === 'skip') log.push({ round: game.round, seat: e.seat, said: null, notes: [] })
    const now = log.at(-1)!
    const note = (text: string) => void now.notes.push(text)
    switch (e.type) {
      case 'answer':
        if (e.shop !== null) now.said = sign(e.shop)
        if (e.same) note('서 있던 집을 또 대서 모퉁이로')
        if (e.shop === null) note('아는 집이 없어 모퉁이로')
        break
      case 'skip':
        note('줄을 서느라 쉼')
        break
      case 'salary':
        // 지나가며 받는 월급은 매번 있는 일이라 적지 않는다
        if (game.players[e.seat]!.at === 0) note(`출발에 서서 월급 ${won(e.amount)}`)
        break
      case 'ride': {
        const cell = LAYOUT[e.to]!
        note(`택시로 ${cell.kind === 'shop' ? sign(cell.shop) : '출발'}까지`)
        break
      }
      case 'bought':
        note(`${won(e.price)}에 삼`)
        break
      case 'passed':
        note('돈이 모자라 지나감')
        break
      case 'stamp':
        note(`단골 도장 ${e.stamps}개`)
        break
      case 'visit':
        note('도장을 다 모은 단골집')
        break
      case 'paid':
        note(`${name(e.to)}에게 밥값 ${won(e.amount)}`)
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
