import { rng, SHOP_CELLS, type Board } from '../board/deal.ts'
import { MAX_STAMPS, ownedBy, type Action, type Game } from './engine.ts'

/** 사고 나서도 이만큼은 남겨 둔다. 처음 받은 돈의 10%. */
const reserve = (g: Game) => g.board.cash * 0.1

/**
 * AI 자리의 행동. 규칙은 하나다. 자기가 답변에서 부른 집에만 돈을 건다.
 */
export function aiAction(g: Game): Action {
  const { ai } = g.seats[g.turn]!
  const { cash } = g.players[g.turn]!
  const wants = (i: number) => {
    const shop = g.board.shops[i]!
    return ai !== undefined && shop.ais.includes(ai) && cash - shop.price >= reserve(g)
  }

  if (g.stage.name === 'offer') return wants(g.stage.shop) ? { type: 'buy' } : { type: 'pass' }
  if (g.stage.name === 'taxi') {
    const dearest = (list: number[]) => list.sort((a, b) => g.board.shops[b]!.price - g.board.shops[a]!.price)[0]
    const target =
      dearest(g.plots.flatMap((p, i) => (p.owner === -1 && wants(i) ? [i] : []))) ??
      dearest(ownedBy(g, g.turn).filter((i) => g.plots[i]!.stamps < MAX_STAMPS))
    return { type: 'ride', to: target === undefined ? 0 : SHOP_CELLS[target]! }
  }
  return { type: 'roll' }
}

/** 이 판의 가게를 많이 부른 AI부터 앉힌다. 수가 같으면 씨앗으로 고른다. */
export function pickOpponents(board: Board, n: number, seed: number): string[] {
  const next = rng(seed)
  const picks = new Map<string, number>()
  for (const s of board.shops) for (const ai of s.ais) picks.set(ai, (picks.get(ai) ?? 0) + 1)
  return [...picks]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([ai, count]) => ({ ai, rank: count + next() * 0.9 }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, n)
    .map((x) => x.ai)
}
