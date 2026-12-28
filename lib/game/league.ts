import { faceOf } from '../ais.ts'
import type { Archive } from '../board/archive.ts'
import type { Shop } from '../board/pool.ts'
import { nextDay } from '../day.ts'
import { josa } from '../format.ts'
import { matchOf } from './match.ts'

/** 한 동네의 하루 대국 결과 */
export interface Result {
  region: string
  day: string
  winner: string
  payer: string
  /** 1등이 고른 집 */
  shop: Shop
}

export interface Standing {
  ai: string
  wins: number
  pays: number
  /** 판에 오른 열두 집 가운데 이 AI가 답변에서 불러 살 수 있던 집의 평균 */
  homes: number
}

/** 이번 측정으로 깐 판에서 대국을 치른 날. 새 측정이 나오면 처음부터 다시 센다. */
export function daysSince(week: string, today: string): string[] {
  const days = [week < today ? week : today]
  while (days.at(-1)! < today) days.push(nextDay(days.at(-1)!))
  return days.slice(-7)
}

/** 모든 동네의 밥판 대국을 모아 AI마다 몇 번 이기고 몇 번 쐈는지 센다. */
export function leagueOf({ regions, pools }: Pick<Archive, 'regions' | 'pools'>, models: string[], days: string[]): { results: Result[]; table: Standing[] } {
  const homes = new Map(models.map((ai) => [ai, 0]))
  const results = days.flatMap((day) =>
    regions.map(({ slug }): Result => {
      const { game, winner, payer, shop } = matchOf(pools[slug]!.bap, models, { region: slug, day, menu: 'bap' })
      for (const { ais } of game.board.shops) for (const ai of ais) if (homes.has(ai)) homes.set(ai, homes.get(ai)! + 1)
      return { region: slug, day, winner: game.seats[winner]!.ai!, payer: game.seats[payer]!.ai!, shop: game.board.shops[shop]! }
    }),
  )
  const table = models
    .map((ai) => ({
      ai,
      wins: results.filter((r) => r.winner === ai).length,
      pays: results.filter((r) => r.payer === ai).length,
      homes: homes.get(ai)! / results.length,
    }))
    .sort((a, b) => b.wins - a.wins || a.pays - b.pays)
  return { results, table }
}

/** AI 이름을 잇는다. 'GPT', 'GPT와 클로드', 'GPT와 클로드, 제미나이' */
export const namesOf = (table: Standing[]) =>
  table.map((t) => faceOf(t.ai).short).reduce((all, one, i) => (i === 1 ? `${josa(all, '과/와')} ${one}` : `${all}, ${one}`))

/** 지금까지 밥값을 가장 많이 낸 AI. 여럿이면 함께 적는다. */
export const topPayers = (table: Standing[]) => namesOf(table.filter((t) => t.pays === Math.max(...table.map((x) => x.pays))))
