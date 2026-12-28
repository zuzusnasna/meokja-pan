import { todayKst } from '../day.ts'
import { daysSince, leagueOf } from '../game/league.ts'
import { archive, modelsInOrder } from './boards.ts'

interface Season {
  today: string
  days: string[]
  results: ReturnType<typeof leagueOf>['results']
  table: ReturnType<typeof leagueOf>['table']
}

let last: Season | null = null

/** 이번 측정 뒤로 치른 전국 대국. 하루에 한 번만 다시 센다. */
export function seasonOf(today = todayKst()): Season {
  if (last?.today !== today) {
    const days = daysSince(archive.week, today)
    last = { today, days, ...leagueOf(archive, modelsInOrder, days) }
  }
  return last
}
