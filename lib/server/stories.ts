import { faceOf } from '../ais.ts'
import type { Archive } from '../board/archive.ts'
import { spreadOf } from '../board/firsts.ts'
import type { Tally } from '../board/news.ts'
import { kinOf, metOf, pairsOf } from '../board/pairs.ts'
import type { Menu, Shop } from '../board/pool.ts'
import { echoAll, swayOf } from '../board/repeats.ts'

/** 신문에 싣는 가게. 어느 동네 어느 판에 있는지 함께 적는다. */
export interface Listed {
  shop: Shop
  region: { slug: string; nick: string }
  menu: Menu
}

const every = ({ regions, pools }: Archive, menu: Menu): Listed[] =>
  regions.flatMap(({ slug, nick }) => pools[slug]![menu].map((shop) => ({ shop, region: { slug, nick }, menu })))

const dear = (a: Listed, b: Listed) => b.shop.price - a.shop.price || (a.shop.slug < b.shop.slug ? -1 : 1)

/** 한 동네에서 한 집씩만 고른다. */
function onePerRegion(list: Listed[], n: number): Listed[] {
  const seen = new Set<string>()
  return list.filter((x) => !seen.has(x.region.slug) && seen.add(x.region.slug)).slice(0, n)
}

/** 측정한 데이터에서 이번 주 신문에 실을 이야기를 고른다. */
export function storiesOf(archive: Archive, order = Object.keys(archive.models)) {
  const { regions } = archive
  const bap = every(archive, 'bap').sort(dear)
  const coffee = every(archive, 'coffee').sort(dear)
  const models = Object.keys(archive.models).length
  const { tally, before, moves } = archive.news
  const asked = Object.fromEntries(regions.map(({ slug }) => [slug, archive.weeks[slug]!.bap]))
  const weeks = Object.values(asked)
  const pairs = pairsOf(weeks, order)
  const kin = kinOf(pairs)

  const dearest = onePerRegion(bap, 6)
  // 세 AI가 저마다 알맹이 있는 말을 한 집이라야 견주어 읽는 맛이 있다.
  const told = bap.find(
    (x) => x.shop.ais.length === models && x.shop.quotes.length >= 3 && x.shop.quotes.every((q) => q.text.length >= 20 && !q.text.endsWith('…')),
  )
  const at = (region: string, menu: Menu, slug: string) => (menu === 'bap' ? bap : coffee).find((x) => x.region.slug === region && x.shop.slug === slug)

  return {
    models,
    tally,
    /** AI를 둘씩 견주어 맨 먼저 댄 밥집이 얼마나 같았나 */
    pairs,
    /** 그 가운데 같은 회사의 두 AI. 같은 답이 적은 짝부터다 */
    kin,
    /** 가장 다른 짝이 그래도 같은 집을 댄 때 */
    met: kin[0] ? metOf(asked, kin[0].a, kin[0].b) : [],
    /** 동네마다 AI들이 맨 먼저 부른 밥집이 얼마나 갈렸나 */
    spread: spreadOf(weeks.map((w) => w.at(-1)!.firsts)),
    /** 네 번 되풀이해 물었을 때 맨 먼저 부른 밥집이 얼마나 바뀌었나 */
    sway: swayOf(weeks),
    /** 모든 동네를 합쳐, 같은 밥집이 얼마나 다시 나왔나 */
    echo: echoAll(Object.entries(archive.echo).map(([region, e]) => [region, e.bap])),
    dearest,
    /** 같은 집을 두고 세 AI가 한 말 */
    told: told ?? null,
    /** 부른 집 가운데 혼자 부른 집의 비율이 높은 AI부터 */
    tastes: tastesOf(tally.bap),
    fresh: onePerRegion(
      bap.filter((x) => x.shop.fresh && x.shop.quotes.length > 0),
      6,
    ),
    before,
    moves: moves.flatMap((m) => {
      const found = at(m.region, m.menu, m.slug)
      return found ? [{ ...found, from: m.from, to: m.to }] : []
    }),
  }
}

function tastesOf(t: Tally) {
  return Object.entries(t.called)
    .map(([ai, called]) => ({ ai, face: faceOf(ai), called, solo: t.solo[ai] ?? 0 }))
    .sort((a, b) => b.solo / b.called - a.solo / a.called)
}
