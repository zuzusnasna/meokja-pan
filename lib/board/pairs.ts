import { faceOf } from '../ais.ts'
import { same, type Asked } from './repeats.ts'

/** 두 AI에게 같은 주에 같은 동네를 물은 결과 */
export interface Pair {
  a: string
  b: string
  /** 둘 다 답한 횟수 */
  asked: number
  /** 그 가운데 맨 먼저 댄 집이 같았던 횟수 */
  same: number
}

/** AI를 둘씩 짝지어, 맨 먼저 댄 집이 몇 번 같았는지 센다. 모든 동네와 모든 주를 합친다. */
export function pairsOf(all: Asked[][], models: string[]): Pair[] {
  const asks = all.flat().map(({ firsts }) => new Map(firsts.map((f) => [f.ai, f])))
  return models.flatMap((a, i) =>
    models.slice(i + 1).map((b) => {
      const both = asks.flatMap((said) => (said.has(a) && said.has(b) ? [[said.get(a)!, said.get(b)!] as const] : []))
      return { a, b, asked: both.length, same: both.filter(([x, y]) => same(x, y)).length }
    }),
  )
}

export const pairOf = (pairs: Pair[], a: string, b: string) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a)) ?? null

/** 같은 답이 많은 짝부터 */
export const closest = (pairs: Pair[]) => pairs.filter((p) => p.asked > 0).sort((p, q) => q.same / q.asked - p.same / p.asked)

/** 한 회사가 만든 두 AI끼리만, 같은 답이 적은 짝부터 */
export const kinOf = (pairs: Pair[]) =>
  closest(pairs)
    .filter(({ a, b }) => faceOf(a).maker !== '' && faceOf(a).maker === faceOf(b).maker)
    .reverse()

/** 두 AI가 같은 집을 맨 먼저 댄 것이 언제 어느 동네의 무슨 집이었는지 */
export const metOf = (weeks: Record<string, Asked[]>, a: string, b: string) =>
  Object.entries(weeks).flatMap(([region, list]) =>
    list.flatMap(({ week, firsts }) => {
      const [x, y] = [a, b].map((ai) => firsts.find((f) => f.ai === ai))
      return x && y && same(x, y) ? [{ region, week, sign: x.sign }] : []
    }),
  )
