import { faceOf } from '../ais.ts'
import { deal, hash, rng, type Board } from '../board/deal.ts'
import type { Shop } from '../board/pool.ts'
import { newGame, type Game, type Seat } from './engine.ts'

/** 사람 자리의 말과 이름. 이름을 비워 두면 말 이름으로 부른다. */
export const HUMANS = [
  { piece: 'mandu', name: '만두' },
  { piece: 'pot', name: '뚝배기' },
  { piece: 'egg', name: '계란' },
  { piece: 'chili', name: '고추' },
] as const

export const NAME_MAX = 6

/** 같은 동네, 같은 날, 같은 판 번호면 누구에게나 같은 판이 깔린다. */
export const boardSeed = (region: string, day: string, menu: string, deal: number) => hash(`${region}:${day}:${menu}:${deal}`)

/** 고른 가게가 나오는 가장 앞 번호의 판 */
export function dealWith(shops: Shop[], slug: string, seedOf: (deal: number) => number): number {
  if (shops.some((s) => s.slug === slug)) for (let n = 1; n < 100; n++) if (deal(shops, seedOf(n)).shops.some((s) => s.slug === slug)) return n
  return 1
}

/** 빈 이름은 말 이름으로 채우고, 같은 이름이 둘이면 뒤에 번호를 붙인다. */
export function fillNames(names: string[], count: number): string[] {
  const used: string[] = []
  for (let i = 0; i < count; i++) {
    const base = (names[i] ?? '').trim().slice(0, NAME_MAX) || HUMANS[i]!.name
    let name = base
    for (let n = 2; used.includes(name); n++) name = `${base}${n}`
    used.push(name)
  }
  return used
}

/** 사람을 먼저 섞어 앉히고 남는 자리에 rivals를 앉힌다. 지난번에 쏜 사람(first)이 있으면 맨 앞에 앉힌다. */
export function seatTable(board: Board, names: string[], count: number, rivals: string[], seed: number, first: string | null = null): Game {
  const next = rng(seed)
  const humans = fillNames(names, count).map((name, i): Seat => ({ kind: 'human', name, piece: HUMANS[i]!.piece }))
  for (let i = humans.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[humans[i], humans[j]] = [humans[j]!, humans[i]!]
  }
  humans.sort((a, b) => Number(b.name === first) - Number(a.name === first))
  const ais = rivals.slice(0, 4 - count).map((ai): Seat => ({ kind: 'ai', ai, name: faceOf(ai).short, piece: faceOf(ai).can }))
  return newGame(board, [...humans, ...ais], seed)
}
