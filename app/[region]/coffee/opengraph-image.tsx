import { regions } from '@/lib/server/boards'
import { shareCard, shareSize } from '@/lib/server/shareCard'

export const alt = '먹자판. AI가 추천한 우리 동네 카페 간판 여섯 개와, 답이 적힌 쪽지가 꽂힌 열린 통조림'
export const size = shareSize
export const contentType = 'image/png'
export const generateStaticParams = () => regions.map((r) => ({ region: r.slug }))

export default async function Image({ params }: { params: Promise<{ region: string }> }) {
  return shareCard((await params).region, 'coffee')
}
