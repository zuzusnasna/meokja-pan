import type { Menu } from '@/lib/board/pool'
import { kinOf, pairsOf } from '@/lib/board/pairs'
import { todayKst } from '@/lib/day'
import type { Region } from '@/lib/regions'
import { archive, modelsInOrder as models, poolsOf, regions } from '@/lib/server/boards'
import { boardSchema, siteSchema } from '@/lib/server/schema'
import { DataStory } from './DataStory'
import { Footer } from './Footer'
import { HowTo } from './HowTo'
import { JsonLd } from './JsonLd'
import { RegionIndex } from './RegionIndex'
import { Repeats } from './Repeats'
import { Streets } from './Streets'
import { Table } from './Table'

const kinIn = (menu: Menu) =>
  kinOf(
    pairsOf(
      Object.values(archive.weeks).map((w) => w[menu]),
      models,
    ),
  )
/** 같은 회사의 두 AI를 전국에서 견준 결과. 어느 동네 쪽이나 같다 */
const KIN = { bap: kinIn('bap'), coffee: kinIn('coffee') }

/** 동네판 한 쪽. 위에서 바로 굴리고, 아래에 AI마다 답이 다르다는 것과 땅값의 근거, 다른 동네가 이어진다. */
export async function BoardPage({ region, menu, home = false }: { region: Region; menu: Menu; home?: boolean }) {
  const { week, pools, weeks, echo } = (await poolsOf(region.slug))!
  const shops = pools[menu]
  const links = regions.map(({ slug, nick, group }) => ({ slug, nick, group }))
  const what = menu === 'bap' ? '맛집' : '카페'
  return (
    <main>
      <JsonLd data={home ? siteSchema() : boardSchema(region, menu)} />
      <Table
        key={`${region.slug}-${menu}`}
        headline={`${home ? '동네' : region.nick} ${what} 걸고 한 판, 꼴찌가 쏩니다`}
        region={{ slug: region.slug, nick: region.nick }}
        home={home}
        regions={links}
        menu={menu}
        week={week}
        day={todayKst()}
        shops={shops}
        models={models}
      />
      <Repeats region={region} menu={menu} weeks={weeks[menu]} echo={echo[menu]} models={models} kin={KIN[menu]} />
      <HowTo shop={shops[shops.length - 2]!} />
      <DataStory region={region} menu={menu} shops={shops} models={models} week={week} />
      <Streets region={region} menu={menu} shops={shops} models={models} week={week} />
      <RegionIndex current={home ? null : region.slug} menu={menu} />
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}
