import type { Menu } from '@/lib/board/pool'
import { echoAll } from '@/lib/board/repeats'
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

/** 동네판 한 쪽. 위에서 바로 굴리고, 아래에 되풀이해 물은 결과와 땅값의 근거, 다른 동네가 이어진다. */
export async function BoardPage({ region, menu, home = false }: { region: Region; menu: Menu; home?: boolean }) {
  const { week, pools, weeks, echo } = (await poolsOf(region.slug))!
  const shops = pools[menu]
  const links = regions.map(({ slug, nick, group }) => ({ slug, nick, group }))
  const what = menu === 'bap' ? '맛집' : '카페'
  const { always, asks } = echoAll(Object.entries(archive.echo).map(([slug, e]) => [slug, e[menu]]))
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
      <Repeats region={region} menu={menu} weeks={weeks[menu]} echo={echo[menu]} models={models} all={{ places: regions.length, always, asks }} />
      <HowTo shop={shops[shops.length - 2]!} />
      <DataStory region={region} menu={menu} shops={shops} models={models} week={week} />
      <Streets region={region} menu={menu} shops={shops} models={models} week={week} />
      <RegionIndex current={home ? null : region.slug} menu={menu} />
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}
