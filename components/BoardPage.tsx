import { faceOf } from '@/lib/ais'
import type { Menu } from '@/lib/board/pool'
import type { Region } from '@/lib/regions'
import { archive, poolsOf, regions } from '@/lib/server/boards'
import { DataStory } from './DataStory'
import { Footer } from './Footer'
import { HowTo } from './HowTo'
import { RegionIndex } from './RegionIndex'
import { Streets } from './Streets'
import { Table } from './Table'

/** 동네판 한 쪽. 위에서 바로 놀고, 아래에 땅값의 근거와 다른 동네가 이어진다. */
export async function BoardPage({ region, menu, home = false }: { region: Region; menu: Menu; home?: boolean }) {
  const { week, pools } = (await poolsOf(region.slug))!
  const shops = pools[menu]
  const models = Object.keys(archive.models).sort((a, b) => ORDER.indexOf(faceOf(a).can) - ORDER.indexOf(faceOf(b).can))
  const links = regions.map(({ slug, nick, group }) => ({ slug, nick, group }))
  const what = menu === 'bap' ? '맛집' : '카페'
  return (
    <main>
      <Table
        key={`${region.slug}-${menu}`}
        headline={home ? '우리 동네 맛집, 이긴 사람이 고르고 진 사람이 쏩니다' : `${region.nick} ${what}, 이긴 사람이 고르고 진 사람이 쏩니다`}
        region={{ slug: region.slug, nick: region.nick }}
        regions={links}
        menu={menu}
        week={week}
        shops={shops}
        models={models}
      />
      <HowTo shop={shops[shops.length - 2]!} />
      <DataStory region={region} menu={menu} shops={shops} models={models} week={week} />
      <Streets region={region} menu={menu} shops={shops} models={models} week={week} />
      <RegionIndex current={home ? null : region.slug} menu={menu} />
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}

const ORDER = ['tuna', 'peach', 'fish', 'ham', 'corn', 'snail']
