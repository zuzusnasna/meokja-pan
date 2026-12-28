import { JsonLd } from '@/components/JsonLd'
import { Newspaper } from '@/components/Newspaper'
import { native, weekText } from '@/lib/format'
import { archive, modelsInOrder, regions } from '@/lib/server/boards'
import { pageMeta } from '@/lib/server/meta'
import { newsSchema } from '@/lib/server/schema'

const title = `이번 주 먹자신문: AI ${native(modelsInOrder.length)} 곳이 입을 모은 밥집`
const description = `동네 ${regions.length}곳의 밥집과 카페를 두고 AI들이 한 말을 매주 모아 싣습니다. AI가 모두 부른 집, 혼자만 부른 집, 이번 주에 처음 불린 집, 땅값이 오르내린 집. ${weekText(archive.week)} 측정, 출처 GenRank.com.`

export const metadata = pageMeta({ title, description, url: '/news' })

export default function News() {
  return (
    <>
      <JsonLd data={newsSchema(title, description)} />
      <Newspaper />
    </>
  )
}
