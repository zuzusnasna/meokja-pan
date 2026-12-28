import type { Menu } from '../board/pool.ts'
import { josa } from '../format.ts'
import type { Game, Verdict } from './engine.ts'

export interface Pledge {
  /** 지장을 찍는 사람 */
  signer: string
  /** 밥값을 낼 사람. 혼자 둔 판이면 없다 */
  payer: string | null
  winner: string
  /** 각서 본문. 가게 이름 앞과 뒤로 나눈다 */
  before: string
  after: string
}

/** 누가 이겼고 몇이서 두었는지에 따라 각서 내용이 달라진다. 사람이 없으면 꼴찌 AI가 쓴다. */
export function pledgeOf(game: Game, { winner, payer }: Verdict, shop: string, nick: string, menu: Menu): Pledge {
  const humans = game.seats.filter((s) => s.kind === 'human').length
  const top = game.seats[winner]!
  const signer = game.seats[payer]!.name
  const bill = menu === 'coffee' ? '커피값' : '밥값'
  const who = `본인 ${josa(signer, '은/는')} ${nick} 먹자판에서 `
  const base = { signer, winner: top.name, payer: humans === 1 ? null : signer }
  const to = josa(shop, '으로/로').slice(shop.length)

  if (humans !== 1) {
    const last = top.kind === 'ai' && humans > 0 ? '사람 가운데 꼴찌를 하였으므로' : '꼴찌를 하였으므로'
    return { ...base, before: `${who}${last}, 1등 ${josa(top.name, '이/가')} 고른 `, after: `에서 ${josa(bill, '을/를')} 모두 낼 것을 약속합니다.` }
  }
  if (top.kind === 'human') return { ...base, before: `${who}AI 셋을 이겼으므로, 직접 고른 `, after: `${to} 꼭 먹으러 갈 것을 약속합니다.` }
  return { ...base, before: `${who}${top.name}에게 졌으므로, ${josa(top.name, '이/가')} 고른 `, after: `${to} 군말 없이 갈 것을 약속합니다.` }
}
