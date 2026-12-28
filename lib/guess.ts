import type { Menu } from './board/pool.ts'

/** 내일 대국에서 밥값을 낼 AI를 미리 찍은 것. 이 브라우저에만 남는다. */
export interface Guess {
  region: string
  menu: Menu
  /** 맞힐 날 */
  day: string
  ai: string
  /** 그날 실제로 쏜 AI. 아직이면 없다 */
  payer?: string
}

type Here = Pick<Guess, 'region' | 'menu'>

const isHere = (g: Guess, here: Here) => g.region === here.region && g.menu === here.menu

/** 날이 된 것은 그날 쏜 AI를 적는다. 바뀐 것이 없으면 받은 목록을 그대로 돌려준다. */
export function settle(list: Guess[], here: Here, today: string, payerOn: (day: string) => string): Guess[] {
  const due = (g: Guess) => isHere(g, here) && g.payer === undefined && g.day <= today
  return list.some(due) ? list.map((g) => (due(g) ? { ...g, payer: payerOn(g.day) } : g)) : list
}

/** 하루에 하나만 찍는다. 다시 누르면 바꾼다. */
export const pick = (list: Guess[], here: Here, day: string, ai: string): Guess[] =>
  [...list.filter((g) => !isHere(g, here) || g.day !== day), { region: here.region, menu: here.menu, day, ai }].slice(-100)

export const guessFor = (list: Guess[], here: Here, day: string) => list.find((g) => isHere(g, here) && g.day === day) ?? null

export function scoreOf(list: Guess[]): { tried: number; hit: number } {
  const done = list.filter((g) => g.payer !== undefined)
  return { tried: done.length, hit: done.filter((g) => g.payer === g.ai).length }
}
