import type { Metadata } from 'next'
import { Newspaper } from '@/components/Newspaper'
import { weekText } from '@/lib/format'
import { archive } from '@/lib/server/boards'

const title = '이번 주 먹자신문: AI 여섯 곳이 입을 모은 밥집'
const description = `동네 75곳의 밥집과 카페를 두고 AI들이 한 말을 매주 모아 싣습니다. AI가 모두 부른 집, 혼자만 부른 집, 이번 주에 처음 불린 집, 땅값이 오르내린 집. ${weekText(archive.week)} 측정, 출처 GenRank.com.`

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/news' },
  openGraph: { title, description, url: '/news' },
}

export default function News() {
  return <Newspaper />
}
