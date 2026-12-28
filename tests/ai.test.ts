import { describe, expect, it } from 'vitest'
import { SHOP_CELLS, type Board } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'
import { aiAction, pickOpponents } from '@/lib/game/ai'
import { newGame, play, type Game, type Seat } from '@/lib/game/engine'

const shops: Shop[] = Array.from({ length: 12 }, (_, i) => ({
  slug: `s${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: i % 2 ? ['gpt', 'claude'] : ['gemini'],
  hits: [1],
  asked: 4,
  times: 1,
  price: 30_000 + i * 1000,
  tier: Math.floor(i / 3) as Tier,
  fresh: false,
  quotes: [],
}))
const board: Board = { shops, cash: 200_000, salary: 50_000 }
const seats: Seat[] = [{ kind: 'ai', name: 'GPT', ai: 'gpt', piece: 'can' }, ...[1, 2, 3].map((i): Seat => ({ kind: 'human', name: `사람${i}`, piece: 'egg' }))]
const game = (stage: Game['stage'], cash = 200_000): Game => {
  const g = { ...newGame(board, seats, 1), stage }
  g.players[0]!.cash = cash
  return g
}

describe('aiAction: AI는 자기가 부른 집에만 돈을 건다', () => {
  it('부른 집이면 산다', () => expect(aiAction(game({ name: 'offer', shop: 1 }))).toEqual({ type: 'buy' }))
  it('부르지 않은 집은 지나가고, 이유를 남긴다', () => {
    const g = game({ name: 'offer', shop: 0 })
    expect(aiAction(g)).toEqual({ type: 'pass' })
    expect(play(g, { type: 'pass' })[0]!.event).toEqual({ type: 'passed', seat: 0, shop: 0, why: 'unknown' })
  })
  it('사고 나서 빈털터리가 되는 집은 사지 않는다', () => {
    const g = game({ name: 'offer', shop: 1 }, 35_000)
    expect(aiAction(g)).toEqual({ type: 'pass' })
    expect(play(g, { type: 'pass' })[0]!.event).toMatchObject({ why: 'cash' })
  })
  it('택시를 타면 살 수 있는 가장 비싼 자기 추천 집으로 간다', () => {
    expect(aiAction(game({ name: 'taxi' }))).toEqual({ type: 'ride', to: SHOP_CELLS[11] })
  })
  it('살 집이 없으면 자기 가게로, 그것도 없으면 출발로 간다', () => {
    const g = game({ name: 'taxi' }, 1000)
    expect(aiAction(g)).toEqual({ type: 'ride', to: 0 })
    g.plots[3] = { owner: 0, stamps: 1 }
    expect(aiAction(g)).toEqual({ type: 'ride', to: SHOP_CELLS[3] })
  })
})

describe('pickOpponents: 빈자리에 앉을 AI', () => {
  it('이 판의 가게를 많이 부른 AI부터 앉는다', () => {
    expect(pickOpponents(board, 2, 1).sort()).toEqual(['claude', 'gpt'])
    expect(pickOpponents(board, 3, 1).sort()).toEqual(['claude', 'gemini', 'gpt'])
  })
})
