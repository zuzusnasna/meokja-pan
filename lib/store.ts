import type { Menu } from './board/pool.ts'
import type { Game } from './game/engine.ts'

/** 이 브라우저에만 남는 것들. 저장이 막혀 있어도 게임은 된다. */
export interface SavedGame {
  region: string
  nick: string
  menu: Menu
  week: string
  deal: number
  game: Game
  at: number
}

/** 쏜 기록장 한 줄 */
export interface Treat {
  at: number
  region: string
  nick: string
  shop: string
  winner: string
  /** 혼자 둔 판이면 null */
  payer: string | null
}

interface Shelf {
  game: SavedGame
  names: string[]
  count: number
  muted: boolean
  fast: boolean
  /** 놀이 설명서를 본 적이 있는지 */
  guide: boolean
  treats: Treat[]
}

/** 저장 모양이 바뀌면 숫자를 올린다. 예전 모양은 읽지 않는다. */
export const keyOf = (name: string) => `meokja-pan:1:${name}`

export function load<K extends keyof Shelf>(name: K): Shelf[K] | null {
  try {
    const raw = localStorage.getItem(keyOf(name))
    return raw === null ? null : (JSON.parse(raw) as Shelf[K])
  } catch {
    return null
  }
}

export function save<K extends keyof Shelf>(name: K, value: Shelf[K] | null) {
  try {
    if (value === null) localStorage.removeItem(keyOf(name))
    else localStorage.setItem(keyOf(name), JSON.stringify(value))
  } catch {
    /* 저장 공간이 없거나 막혀 있다 */
  }
}
