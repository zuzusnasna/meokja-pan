import { describe, expect, it } from 'vitest'
import { SHOP_CELLS, type Board } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'
import {
  assetsOf,
  MAX_STAMPS,
  newGame,
  oddsOf,
  play,
  rankingOf,
  ROUNDS,
  tollOf,
  verdict,
  type Action,
  type Event,
  type Game,
  type Seat,
} from '@/lib/game/engine'

/** gpt는 열두 집을 한 번씩, claude는 2번 집을 세 번과 4번 집을 한 번 댔다. gemini가 댄 집은 이 판에 없다. */
const claude: Record<number, number> = { 2: 3, 4: 1 }

const shops: Shop[] = Array.from({ length: 12 }, (_, i) => ({
  slug: `s${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: claude[i] ? ['claude', 'gpt'] : ['gpt'],
  hits: claude[i] ? [claude[i], 1] : [1],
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
/** 답을 정해 두고 묻는다 */
const ask = (shop: number, ai = 'gpt'): Action => ({ type: 'ask', ai, shop })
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
    expect(g).toMatchObject({ turn: 0, round: 1, said: null, stage: { name: 'ask' } })
  })
})

describe('AI에게 묻기', () => {
  it('AI가 댄 집까지 걸어간다', () => {
    const { g, events } = run(start(), ask(2))
    expect(events[0]).toEqual({ type: 'answer', seat: 0, ai: 'gpt', shop: 2, same: false })
    expect(events[1]).toEqual({ type: 'move', seat: 0, path: [1, 2, 3] })
    expect(g.players[0]!.at).toBe(SHOP_CELLS[2])
    expect(g.said).toEqual({ ai: 'gpt', shop: 2 })
  })
  it('쪽지가 많은 집일수록 자주 나온다. 쪽지 한 장이 그 집을 한 번 댄 것이다', () => {
    const drawn: number[] = Array(12).fill(0)
    for (let seed = 0; seed < 4000; seed++) {
      const { events } = run({ ...start(), seed }, { type: 'ask', ai: 'claude' })
      drawn[(events[0] as { shop: number }).shop]!++
    }
    expect(drawn[2]! / 4000).toBeCloseTo(3 / 4, 1)
    expect(drawn[2]! + drawn[4]!).toBe(4000)
  })
  it('씨앗이 같으면 같은 답이 나온다', () => {
    const told = (seed: number) => run({ ...start(), seed }, { type: 'ask', ai: 'gpt' }).events[0]
    expect(told(7)).toEqual(told(7))
    expect(new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(told(i)))).size).toBeGreaterThan(6)
  })
  it('지금 선 집을 또 대면 다음 모퉁이로 간다', () => {
    const { g, events } = run(at(start(), 0, SHOP_CELLS[2]!), ask(2))
    expect(events[0]).toMatchObject({ type: 'answer', shop: 2, same: true })
    expect(events[1]).toEqual({ type: 'move', seat: 0, path: [4] })
    expect(g.players[0]!.at).toBe(4)
  })
  it('출발을 지나거나 밟으면 월급을 받는다', () => {
    expect(run(at(start(), 0, SHOP_CELLS[10]!), ask(0)).g.players[0]!.cash).toBe(250_000)
    expect(run(at(start(), 0, SHOP_CELLS[11]!), ask(11)).events).toContainEqual({ type: 'salary', seat: 0, amount: 50_000 })
  })
  it('이 판에 댄 집이 없는 AI에게 사람은 물을 수 없고, 그 AI는 모퉁이로만 다닌다', () => {
    expect(play(start(), { type: 'ask', ai: 'gemini' })).toEqual([])
    const seats = people(3).map((s, i) => (i === 3 ? { ...s, ai: 'gemini' } : s))
    const { events } = run({ ...start({}, seats), turn: 3 }, { type: 'ask', ai: 'gemini' })
    expect(events.slice(0, 2)).toEqual([
      { type: 'answer', seat: 3, ai: 'gemini', shop: null, same: false },
      { type: 'move', seat: 3, path: [1, 2, 3, 4] },
    ])
  })
  it('묻기 전에 남의 가게에 설 몫과 내 가게에 설 몫을 쪽지 수로 셈한다', () => {
    const g = own(own(start(), 1, 2), 0, 4)
    expect(oddsOf(g, 'claude')).toEqual({ all: 4, others: 3, mine: 1 })
    expect(oddsOf({ ...g, turn: 1 }, 'claude')).toEqual({ all: 4, others: 1, mine: 3 })
    expect(oddsOf(g, 'gpt')).toEqual({ all: 12, others: 1, mine: 1 })
    expect(oddsOf(g, 'gemini')).toEqual({ all: 0, others: 0, mine: 0 })
  })
})

describe('가게', () => {
  it('빈 가게는 땅값을 내고 산다', () => {
    const { g, events } = run(start(), ask(2), { type: 'buy' })
    expect(g.plots[2]).toEqual({ owner: 0, stamps: 0 })
    expect(g.players[0]!.cash).toBe(170_000)
    expect(events).toContainEqual({ type: 'bought', seat: 0, shop: 2, price: 30_000 })
    expect(g.turn).toBe(1)
  })
  it('지나가면 아무 일도 없이 차례가 넘어간다', () => {
    const { g, events } = run(start(), ask(2), { type: 'pass' })
    expect(g.plots[2]!.owner).toBe(-1)
    expect(events).toContainEqual({ type: 'passed', seat: 0, shop: 2, why: 'choice' })
  })
  it('돈이 모자라면 묻지 않고 지나간다', () => {
    const { g, events } = run(at(start(), 0, 0, 5_000), ask(2))
    expect(events).toContainEqual({ type: 'passed', seat: 0, shop: 2, why: 'cash' })
    expect(g.turn).toBe(1)
  })
  it('남의 가게에서는 땅값의 35%를 밥값으로 낸다', () => {
    const { g } = run(own(start(), 1, 9), ask(9))
    expect(g.players.map((p) => p.cash)).toEqual([165_000, 235_000, 200_000, 200_000])
  })
  it('한 변을 다 가지면 밥값이 두 배, 도장마다 50%씩 더한다', () => {
    const g = own(start(), 1, 9)
    expect(tollOf(g, 9)).toBe(35_000)
    expect(tollOf(own(g, 1, 9, 10, 11), 9)).toBe(70_000)
    expect(tollOf({ ...g, plots: g.plots.map((p, i) => (i === 9 ? { owner: 1, stamps: 2 } : p)) }, 9)).toBe(70_000)
  })
  it('내 가게에 다시 서면 단골 도장을 받고, 셋이 끝이다', () => {
    let g = own(start(), 0, 2)
    for (let i = 1; i <= MAX_STAMPS + 1; i++) {
      g = run(at({ ...g, turn: 0, stage: { name: 'ask' }, round: 1 }, 0, 0), ask(2)).g
      expect(g.plots[2]!.stamps).toBe(Math.min(i, MAX_STAMPS))
    }
  })
})

describe('돈이 모자랄 때', () => {
  it('싼 가게부터 반값에 팔아 밥값을 낸다', () => {
    const g = own(own(at(start(), 0, 0, 20_000), 1, 11), 0, 3, 4)
    const { g: end, events } = run(g, ask(11)) // 가게 11의 밥값은 4만 2천원
    expect(events.filter((e) => e.type === 'sold')).toEqual([
      { type: 'sold', seat: 0, shop: 3, amount: 20_000 },
      { type: 'sold', seat: 0, shop: 4, amount: 25_000 },
    ])
    expect(end.players[0]).toMatchObject({ cash: 23_000, out: 0 })
    expect(end.players[1]!.cash).toBe(242_000)
    expect(end.plots[3]).toEqual({ owner: -1, stamps: 0 })
  })
  it('다 팔아도 모자라면 있는 돈을 다 주고 파산한다', () => {
    const { g, events } = run(own(at(start(), 0, 0, 10_000), 1, 11), ask(11))
    expect(g.players[0]).toMatchObject({ cash: 0, out: 1 })
    expect(g.players[1]!.cash).toBe(210_000)
    expect(events).toContainEqual({ type: 'broke', seat: 0 })
    expect(g.turn).toBe(1)
  })
  it('파산한 사람은 차례를 건너뛴다', () => {
    const g = start()
    g.players[1]!.out = 1
    expect(run(g, ask(2), { type: 'pass' }).g.turn).toBe(2)
  })
})

describe('모퉁이', () => {
  /** 지금 선 집을 또 대게 해서 다음 모퉁이로 보낸다 */
  const next = (g: Game, seat: number, shop: number, cash?: number) => run(at(g, seat, SHOP_CELLS[shop]!, cash), ask(shop))
  it('웨이팅: 다음 차례를 한 번 쉰다', () => {
    let { g, events } = next(start(), 0, 2)
    expect(events).toContainEqual({ type: 'rest', seat: 0 })
    ;({ g, events } = run({ ...g, turn: 3 }, ask(2), { type: 'pass' }))
    expect(events).toContainEqual({ type: 'skip', seat: 0 })
    expect(g).toMatchObject({ turn: 1, round: 2 })
    expect(g.players[0]!.resting).toBe(false)
  })
  it('회식: 모두에게서 만원씩 걷고, 없는 사람은 있는 만큼만 낸다', () => {
    const { g, events } = next(at(start(), 2, 0, 3_000), 0, 5)
    expect(g.players.map((p) => p.cash)).toEqual([223_000, 190_000, 0, 190_000])
    expect(events).toContainEqual({ type: 'party', seat: 0, paid: [0, 10_000, 3_000, 10_000] })
  })
  it('택시: 고른 칸으로 바로 간다', () => {
    let { g, types } = next(start(), 0, 8)
    expect(g.stage).toEqual({ name: 'taxi' })
    ;({ g, types } = run(g, { type: 'ride', to: SHOP_CELLS[11]! }, { type: 'buy' }))
    expect(types).toContain('ride')
    expect(g.plots[11]!.owner).toBe(0)
  })
  it('출발: 밟으면 월급을 받고 차례가 넘어간다', () => {
    const { g } = next(start(), 0, 11)
    expect(g).toMatchObject({ turn: 1, stage: { name: 'ask' } })
    expect(g.players[0]).toMatchObject({ at: 0, cash: 250_000 })
  })
})

describe('끝', () => {
  it(`${ROUNDS}바퀴 차례가 끝나면 현금과 땅값을 더해 등수를 매긴다`, () => {
    let g = own({ ...start(), round: ROUNDS, turn: 3 }, 2, 11)
    g = run(at(g, 3, 0), ask(2), { type: 'pass' }).g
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
    const g = own(at(start({}, people(1)), 0, 0, 1_000), 1, 11)
    expect(run(g, ask(11)).g.stage.name).toBe('over')
  })
  it('처음부터 사람이 없는 판은 끝까지 이어진다', () => {
    const { g } = run(start({}, people(0)), ask(2), { type: 'pass' })
    expect(g).toMatchObject({ turn: 1, stage: { name: 'ask' } })
  })
  it('끝난 판에서는 아무것도 하지 않는다', () => {
    const g = { ...start(), stage: { name: 'over' as const, ranking: [0, 1, 2, 3] } }
    expect(play(g, { type: 'ask', ai: 'gpt' })).toEqual([])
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
    const g = run(start(), ask(2)).g
    expect(play(g, { type: 'ask', ai: 'gpt' })).toEqual([])
    expect(play({ ...g, stage: { name: 'taxi' } }, { type: 'ride', to: 99 })).toEqual([])
  })
  it('받은 판을 바꾸지 않는다', () => {
    const g = start()
    const before = structuredClone(g)
    play(g, ask(2))
    expect(g).toEqual(before)
  })
})
