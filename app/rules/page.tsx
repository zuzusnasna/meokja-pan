import type { Metadata } from 'next'
import { RuleBook } from '@/components/RuleBook'

const title = '먹자판 규칙과 땅값 계산법'
const description = '먹자판을 두는 법과 땅값, 밥값을 정하는 식. AI 답변에서 가게를 고르는 방법과 데이터의 한계도 적었습니다. 데이터 출처 GenRank.com.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/rules' },
  openGraph: { title, description, url: '/rules' },
}

export default function Rules() {
  return <RuleBook />
}
