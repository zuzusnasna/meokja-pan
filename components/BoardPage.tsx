import type { Menu } from '@/lib/board/pool'
import { questionOf } from '@/lib/board/firsts'
import { kinOf, pairsOf } from '@/lib/board/pairs'
import { todayKst } from '@/lib/day'
import type { Region } from '@/lib/regions'
import { archive, modelsInOrder as models, poolsOf, regions } from '@/lib/server/boards'
import { boardSchema, siteSchema } from '@/lib/server/schema'
import { DataStory } from './DataStory'
import { Footer } from './Footer'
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

/** 이 판을 펴는 사람과 때 */
const SCENE = {
  bap: '금요일 저녁 일곱 시, 동기 셋이 “아무거나”만 세\u00a0번째. 갈\u00a0집과 쏠\u00a0사람을 한 판에 정하세요.',
  coffee: '점심 먹고 나온 넷이 커피값 앞에서 눈치만 볼 때. 갈\u00a0카페와 쏠\u00a0사람을 한 판에 정하세요.',
}

/** 동네판 한 쪽. 위에서 바로 묻고, 아래에 AI마다 답이 다르다는 것과 땅값의 근거, 다른 동네가 이어진다. */
export async function BoardPage({ region, menu, home = false }: { region: Region; menu: Menu; home?: boolean }) {
  const { week, pools, weeks, echo } = (await poolsOf(region.slug))!
  const shops = pools[menu]
  const links = regions.map(({ slug, nick, group }) => ({ slug, nick, group }))
  return (
    <main>
      <JsonLd data={home ? siteSchema() : boardSchema(region, menu)} />
      <Table
        key={`${region.slug}-${menu}`}
        scene={SCENE[menu]}
        region={{ slug: region.slug, nick: region.nick }}
        home={home}
        regions={links}
        menu={menu}
        question={questionOf(region.questions, menu)}
        week={week}
        day={todayKst()}
        shops={shops}
        models={models}
      />
      <Repeats region={region} menu={menu} weeks={weeks[menu]} echo={echo[menu]} models={models} kin={KIN[menu]} />
      <DataStory region={region} menu={menu} shops={shops} models={models} week={week} />
      <Streets region={region} menu={menu} shops={shops} models={models} week={week} />
      <RegionIndex current={home ? null : region.slug} menu={menu} />
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}
