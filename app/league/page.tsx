import type { Metadata } from 'next'
import { JsonLd } from '@/components/JsonLd'
import { League } from '@/components/League'
import { todayKst } from '@/lib/day'
import { josa, native, weekText } from '@/lib/format'
import { topPayers } from '@/lib/game/league'
import { dayImage, LEAGUE } from '@/lib/links'
import { archive, regions } from '@/lib/server/boards'
import { seasonOf } from '@/lib/server/league'
import { pageMeta } from '@/lib/server/meta'
import { leagueSchema } from '@/lib/server/schema'

/** 0시에 날이 바뀌면 바로 새 결과를 보여 준다. */
export const dynamic = 'force-dynamic'

const about = () => {
  const { days, results, table } = seasonOf()
  const title = `AI 밥값 리그: ${josa(topPayers(table), '이/가')} 가장 많이 쐈습니다`
  const description = `동네 ${regions.length}곳에서 날마다 AI ${josa(native(table.length), '이/가')} 자기가 추천한 맛집에 돈을 걸고 한 판씩 둡니다. ${days.length}일 동안 둔 ${results.length}판의 1등과 꼴찌, 동네마다 오늘 누가 쏘는지 봅니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`
  return { title, description }
}

export const generateMetadata = (): Metadata => pageMeta({ ...about(), url: LEAGUE, image: dayImage(LEAGUE, todayKst()) })

export default function LeaguePage() {
  const { title, description } = about()
  return (
    <>
      <JsonLd data={leagueSchema(title, description)} />
      <League />
    </>
  )
}
