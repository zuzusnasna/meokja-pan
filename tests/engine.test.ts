import { describe, expect, it } from 'vitest'
import { SHOP_CELLS, type Board } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'
import { assetsOf, MAX_STAMPS, newGame, play, rankingOf, ROUNDS, tollOf, verdict, type Action, type Event, type Game, type Seat } from '@/lib/game/engine'

const shops: Shop[] = Array.from({ length: 12 }, (_, i) => ({
  slug: `s${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: ['gpt'],
  hits: [1],
  asked: 4,
  times: 1,
  price: (i + 1) * 10_000,
  tier: Math.floor(i / 3) as Tier,
  fresh: false,
  quotes: [{ ai: 'gpt', text: '진한 국물이 좋습니다.', q: 'q' }],
}))
const board: Board = { shops, cash: 200_000, salary: 50_000 }
const people = (n: number): Seat[] =>
  Array.from({ length: 4 }, (_, i) => (i < n ? { kind: 'human', name: `사람${i}`, piece: 'mandu' } : { kind: 'ai', name: `AI${i}`, ai: 'gpt', piece: 'can' }))

/** 셈을 쉽게 하려고 넷 모두 20만원으로 맞춘 판 */
const start = (over: Partial<Game> = {}, seats = people(4)): Game => {
  const g = newGame(board, seats, 1)
  return { ...g, players: g.players.map((p) => ({ ...p, cash: 200_000 })), ...over }
}
/** 시험하기 좋게 한 사람을 원하는 칸에 세운다. */
const at = (g: Game, seat: number, cell: number, cash?: number): Game => ({
  ...g,
  players: g.players.map((p, i) => (i === seat ? { ...p, at: cell, cash: cash ?? p.cash } : p)),
})
const own = (g: Game, seat: number, ...list: number[]): Game => ({ ...g, plots: g.plots.map((p, i) => (list.includes(i) ? { ...p, owner: seat } : p)) })
const roll = (a: number, b: number): Action => ({ type: 'roll', dice: [a, b] })
const run = (g: Game, ...actions: Action[]) => {
  const events: Event[] = []
  for (const a of actions) for (const f of play(g, a)) (events.push(f.event), (g = f.game))
  return { g, events, types: events.map((e) => e.type) }
}

describe('시작', () => {
  it('출발에 서서 판돈을 받는다. 늦게 두는 자리는 1만원씩 더 받는다', () => {
    const g = newGame(board, people(4), 1)
    expect(g.players.map((p) => p.cash)).toEqual([200_000, 210_000, 220_000, 230_000])
    expect(g.players.every((p) => p.at === 0 && !p.resting && !p.out)).toBe(true)
    expect(g).toMatchObject({ turn: 0, round: 1, stage: { name: 'roll' } })
  })
})

describe('이동과 월급', () => {
  it('주사위 두 개를 더한 만큼 움직인다', () => {
    const { g, events } = run(at(start(), 0, 0), roll(1, 3))
    expect(g.players[0]!.at).toBe(4)
    expect(events).toContainEqual({ type: 'move', seat: 0, path: [1, 2, 3, 4] })
  })
  it('출발을 지나거나 밟으면 월급을 받는다', () => {
    expect(run(at(start(), 0, 17), roll(1, 2)).g.players[0]!.cash).toBe(250_000)
    expect(run(at(start(), 0, 17), roll(2, 4)).events).toContainEqual({ type: 'salary', seat: 0, amount: 50_000 })
  })
  it('같은 눈이면 한 번 더 굴리고, 세 번째부터는 넘어간다', () => {
    let { g, types } = run(at(start(), 0, 0), roll(1, 1), { type: 'pass' })
    expect(types).toContain('again')
    expect(g).toMatchObject({ turn: 0, stage: { name: 'roll' } })
    ;({ g } = run(at(g, 0, 0), roll(1, 1), { type: 'pass' }))
    expect(g.turn).toBe(0)
    ;({ g } = run(at(g, 0, 0), roll(1, 1), { type: 'pass' }))
    expect(g.turn).toBe(1)
  })
})

describe('가게', () => {
  it('빈 가게는 땅값을 내고 산다', () => {
    const { g, events } = run(start(), roll(1, 3), { type: 'buy' })
    expect(g.plots[2]).toEqual({ owner: 0, stamps: 0 })
    expect(g.players[0]!.cash).toBe(170_000)
    expect(events).toContainEqual({ type: 'bought', seat: 0, shop: 2, price: 30_000 })
    expect(g.turn).toBe(1)
  })
  it('지나가면 아무 일도 없이 차례가 넘어간다', () => {
    const { g, events } = run(start(), roll(1, 3), { type: 'pass' })
    expect(g.plots[2]!.owner).toBe(-1)
    expect(events).toContainEqual({ type: 'passed', seat: 0, shop: 2, why: 'choice' })
  })
  it('돈이 모자라면 묻지 않고 지나간다', () => {
    const { g, events } = run(at(start(), 0, 0, 5_000), roll(1, 3))
    expect(events).toContainEqual({ type: 'passed', seat: 0, shop: 2, why: 'cash' })
    expect(g.turn).toBe(1)
  })
  it('남의 가게에서는 땅값의 절반을 밥값으로 낸다', () => {
    const { g } = run(own(start(), 1, 2), roll(1, 3))
    expect(g.players.map((p) => p.cash)).toEqual([185_000, 215_000, 200_000, 200_000])
  })
  it('한 변을 다 가지면 밥값이 두 배, 도장마다 50%씩 더한다', () => {
    const g = own(start(), 1, 2)
    expect(tollOf(g, 2)).toBe(15_000)
    expect(tollOf(own(g, 1, 0, 1, 2), 2)).toBe(30_000)
    expect(tollOf({ ...g, plots: g.plots.map((p, i) => (i === 2 ? { owner: 1, stamps: 2 } : p)) }, 2)).toBe(30_000)
  })
  it('내 가게에 다시 서면 단골 도장을 받고, 셋이 끝이다', () => {
    let g = own(start(), 0, 2)
    for (let i = 1; i <= MAX_STAMPS + 1; i++) {
      g = run(at({ ...g, turn: 0, stage: { name: 'roll' }, round: 1 }, 0, 0), roll(1, 3)).g
      expect(g.plots[2]!.stamps).toBe(Math.min(i, MAX_STAMPS))
    }
  })
})

describe('돈이 모자랄 때', () => {
  it('싼 가게부터 반값에 팔아 밥값을 낸다', () => {
    let g = own(at(start(), 0, 14, 20_000), 1, 11)
    g = own(g, 0, 3, 4)
    const { g: end, events } = run(g, roll(2, 3)) // 19번 칸, 가게 11, 밥값 6만원
    expect(events.filter((e) => e.type === 'sold')).toEqual([
      { type: 'sold', seat: 0, shop: 3, amount: 20_000 },
      { type: 'sold', seat: 0, shop: 4, amount: 25_000 },
    ])
    expect(end.players[0]).toMatchObject({ cash: 5_000, out: 0 })
    expect(end.players[1]!.cash).toBe(260_000)
    expect(end.plots[3]).toEqual({ owner: -1, stamps: 0 })
  })
  it('다 팔아도 모자라면 있는 돈을 다 주고 파산한다', () => {
    const { g, events } = run(own(at(start(), 0, 14, 10_000), 1, 11), roll(2, 3))
    expect(g.players[0]).toMatchObject({ cash: 0, out: 1 })
    expect(g.players[1]!.cash).toBe(210_000)
    expect(events).toContainEqual({ type: 'broke', seat: 0 })
    expect(g.turn).toBe(1)
  })
  it('파산한 사람은 차례를 건너뛴다', () => {
    const g = start()
    g.players[1]!.out = 1
    expect(run(g, roll(1, 3), { type: 'pass' }).g.turn).toBe(2)
  })
})

describe('모서리와 한마디', () => {
  it('웨이팅: 다음 차례를 한 번 쉰다', () => {
    let { g, events } = run(start(), roll(2, 3))
    expect(events).toContainEqual({ type: 'rest', seat: 0 })
    g = { ...g, turn: 3, stage: { name: 'roll' } }
    ;({ g, events } = run(at(g, 3, 0), roll(1, 3), { type: 'pass' }))
    expect(events).toContainEqual({ type: 'skip', seat: 0 })
    expect(g).toMatchObject({ turn: 1, round: 2 })
    expect(g.players[0]!.resting).toBe(false)
  })
  it('회식: 모두에게서 만원씩 걷고, 없는 사람은 있는 만큼만 낸다', () => {
    const { g, events } = run(at(at(start(), 0, 4), 2, 0, 3_000), roll(2, 4))
    expect(g.players.map((p) => p.cash)).toEqual([223_000, 190_000, 0, 190_000])
    expect(events).toContainEqual({ type: 'party', seat: 0, paid: [0, 10_000, 3_000, 10_000] })
  })
  it('택시: 고른 칸으로 바로 간다', () => {
    let { g, types } = run(at(start(), 0, 9), roll(2, 4))
    expect(g.stage).toEqual({ name: 'taxi' })
    ;({ g, types } = run(g, { type: 'ride', to: SHOP_CELLS[11]! }, { type: 'buy' }))
    expect(types).toContain('ride')
    expect(g.plots[11]!.owner).toBe(0)
  })
  it('한마디: 카드에 적힌 집으로 가서 그 칸의 규칙을 따른다', () => {
    const g = own({ ...start(), deck: [2, 0, 1] }, 1, 2)
    const { g: end, events } = run(g, roll(1, 2))
    expect(events).toContainEqual({ type: 'card', seat: 0, shop: 2 })
    expect(end.players[0]).toMatchObject({ at: SHOP_CELLS[2], cash: 185_000 })
    expect(end.deck).toEqual([0, 1, 2])
  })
})

describe('끝', () => {
  it(`${ROUNDS}바퀴 차례가 끝나면 현금과 땅값을 더해 등수를 매긴다`, () => {
    let g = own({ ...start(), round: ROUNDS, turn: 3 }, 2, 11)
    g = run(at(g, 3, 0), roll(1, 3), { type: 'pass' }).g
    expect(g.stage).toEqual({ name: 'over', ranking: [2, 3, 1, 0] })
    expect(assetsOf(g, 2)).toBe(320_000)
  })
  it('먼저 파산한 사람이 꼴찌다', () => {
    const g = start()
    g.players[2]!.out = 1
    g.players[0]!.out = 2
    expect(rankingOf(g).slice(-2)).toEqual([0, 2])
  })
  it('사람이 모두 파산하면 바로 끝난다', () => {
    const g = own(at(start({}, people(1)), 0, 14, 1_000), 1, 11)
    expect(run(g, roll(2, 3)).g.stage.name).toBe('over')
  })
  it('처음부터 사람이 없는 판은 끝까지 이어진다', () => {
    const { g } = run(start({}, people(0)), roll(1, 3), { type: 'pass' })
    expect(g).toMatchObject({ turn: 1, stage: { name: 'roll' } })
  })
  it('끝난 판에서는 아무것도 하지 않는다', () => {
    const g = { ...start(), stage: { name: 'over' as const, ranking: [0, 1, 2, 3] } }
    expect(play(g, { type: 'roll' })).toEqual([])
  })
})

describe('verdict: 누가 고르고 누가 쏘나', () => {
  const over = (ranking: number[], seats = people(4), g = start({}, seats)) => verdict({ ...g, stage: { name: 'over', ranking } })
  it('1등이 자기 가게 중에서 고르고, 꼴찌가 쏜다', () => {
    const g = own(start(), 2, 4, 9)
    expect(over([2, 0, 1, 3], people(4), g)).toEqual({ winner: 2, payer: 3, choices: [9, 4] })
  })
  it('AI가 꼴찌면 사람 가운데 가장 뒤처진 사람이 쏜다', () => {
    expect(over([0, 1, 2, 3], people(2)).payer).toBe(1)
    expect(over([3, 0, 1, 2], people(1)).payer).toBe(0)
  })
  it('1등에게 가게가 없으면 판 위의 가게 전부에서 고른다', () => expect(over([0, 1, 2, 3]).choices).toHaveLength(12))
})

describe('잘못된 동작', () => {
  it('차례에 맞지 않는 동작은 무시한다', () => {
    expect(play(start(), { type: 'buy' })).toEqual([])
    const g = run(start(), roll(1, 3)).g
    expect(play(g, { type: 'roll' })).toEqual([])
    expect(play({ ...g, stage: { name: 'taxi' } }, { type: 'ride', to: 99 })).toEqual([])
  })
  it('받은 판을 바꾸지 않는다', () => {
    const g = start()
    const before = structuredClone(g)
    play(g, roll(1, 3))
    expect(g).toEqual(before)
  })
})
