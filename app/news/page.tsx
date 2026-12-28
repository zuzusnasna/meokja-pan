import { JsonLd } from '@/components/JsonLd'
import { Newspaper } from '@/components/Newspaper'
import { count, native, percent, weekText } from '@/lib/format'
import { archive, modelsInOrder, regions } from '@/lib/server/boards'
import { pageMeta } from '@/lib/server/meta'
import { newsSchema } from '@/lib/server/schema'
import { storiesOf } from '@/lib/server/stories'

const { sway, echo } = storiesOf(archive)
const title = `이번 주 먹자신문: 같은 AI에게 맛집을 네 번 물었더니`
const description = `동네 ${regions.length}곳의 맛집을 AI ${native(modelsInOrder.length)} 곳에 네 번씩 물었습니다. 네 번 다 같은 밥집을 댄 경우는 ${percent(sway.kept, sway.asked)}, 나온 밥집 ${count(echo.total)}곳 가운데 ${percent(echo.once, echo.total)}는 한 번 나오고 끝이었습니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`

export const metadata = pageMeta({ title, description, url: '/news' })

export default function News() {
  return (
    <>
      <JsonLd data={newsSchema(title, description)} />
      <Newspaper />
    </>
  )
}
