import { faceOf } from '../ais.ts'
import { hash, rng, type Board } from '../board/deal.ts'
import { pickOpponents } from './ai.ts'
import { newGame, type Game, type Seat } from './engine.ts'

/** 사람 자리의 말과 이름. 이름을 비워 두면 말 이름으로 부른다. */
export const HUMANS = [
  { piece: 'mandu', name: '만두' },
  { piece: 'pot', name: '뚝배기' },
  { piece: 'egg', name: '계란' },
  { piece: 'chili', name: '고추' },
] as const

export const NAME_MAX = 6

/** 같은 동네, 같은 주, 같은 판 번호면 누구에게나 같은 판이 깔린다. */
export const boardSeed = (region: string, week: string, menu: string, deal: number) => hash(`${region}:${week}:${menu}:${deal}`)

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

/** 사람을 먼저 섞어 앉히고 남는 자리에 AI를 앉힌다. */
export function seatTable(board: Board, names: string[], count: number, seed: number): Game {
  const next = rng(seed)
  const humans = fillNames(names, count).map((name, i): Seat => ({ kind: 'human', name, piece: HUMANS[i]!.piece }))
  for (let i = humans.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[humans[i], humans[j]] = [humans[j]!, humans[i]!]
  }
  const ais = pickOpponents(board, 4 - count, seed).map((ai): Seat => ({ kind: 'ai', ai, name: faceOf(ai).short, piece: faceOf(ai).can }))
  return newGame(board, [...humans, ...ais], seed)
}
