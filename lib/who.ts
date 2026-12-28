import { faceOf } from './ais.ts'
import type { Shop } from './board/pool.ts'
import { josa, native } from './format.ts'

/** 어느 AI가 이 집을 불렀고 어느 AI는 부르지 않았는지 한두 문장으로 적는다. */
export function whoText(shop: Pick<Shop, 'ais' | 'hits' | 'asked'>, models: string[]): string {
  const name = (m: string) => faceOf(m).name
  const said = models.filter((m) => shop.ais.includes(m))
  const silent = models.filter((m) => !shop.ais.includes(m))
  const steady = said.filter((m) => shop.hits[shop.ais.indexOf(m)]! >= shop.asked)
  const lines =
    silent.length === 0
      ? [`AI ${native(models.length)} 곳이 모두 한 번은 부른 집입니다.`]
      : said.length === 1
        ? [`${name(said[0]!)}만 부른 집입니다.`, `나머지 ${native(silent.length)} 곳의 답에는 나오지 않았습니다.`]
        : [`AI ${native(said.length)} 곳이 불렀습니다.`, `${silent.map(name).join(', ')}의 답에는 나오지 않았습니다.`]
  if (steady.length > 0) lines.push(`${josa(steady.map(name).join(', '), '은/는')} 물을 때마다 이 집을 불렀습니다.`)
  return lines.join(' ')
}
