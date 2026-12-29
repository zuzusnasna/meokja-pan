import type { Menu } from './board/pool.ts'
import type { Game } from './game/engine.ts'
import type { Guess } from './guess.ts'
import type { Visit } from './visits.ts'

/** 이 브라우저에만 남는 것들. 저장이 막혀 있어도 게임은 된다. */
export interface SavedGame {
  region: string
  nick: string
  menu: Menu
  week: string
  /** 판을 깐 날 */
  day?: string
  deal: number
  game: Game
  at: number
}

/** 밥값 장부 한 줄 */
export interface Treat {
  at: number
  region: string
  nick: string
  shop: string
  /** GenRank.com 항목 주소 */
  slug?: string
  winner: string
  /** 혼자 둔 판이면 null */
  payer: string | null
  /** 가지 않았다고 답한 집 */
  skipped?: boolean
}

export interface Shelf {
  game: SavedGame
  names: string[]
  count: number
  muted: boolean
  fast: boolean
  /** 한 판을 끝까지 해 본 적이 있는지 */
  guide: boolean
  /** 마지막으로 둔 동네. 첫 화면에서 바로 돌아가게 한다 */
  last: { region: string; nick: string; menu: Menu }
  treats: Treat[]
  visits: Visit[]
  /** 내일 대국에서 쏠 것 같은 AI를 찍은 것 */
  guesses: Guess[]
}

/** 저장 모양이 바뀌면 숫자를 올린다. 예전 모양은 읽지 않는다. */
export const keyOf = (name: string) => `meokja-pan:1:${name}`

export function load<K extends keyof Shelf>(name: K): Shelf[K] | null {
  try {
    const raw = localStorage.getItem(keyOf(name))
    const value = raw === null ? null : (JSON.parse(raw) as Shelf[K])
    // 주사위로 두던 판은 지금 규칙으로 이어 둘 수 없다
    return name === 'game' && value !== null && !('said' in (value as SavedGame).game) ? null : value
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
