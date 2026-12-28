import { askCard, shareSize } from '@/lib/server/shareCard'

export const alt = '먹자판. 만두가 우리 동네 카페 추천해 달라고 묻고, AI 통조림 여섯이 저마다 맨 먼저 댄 집을 적은 표'
export const size = shareSize
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ region: string }> }) {
  return askCard((await params).region, 'coffee')
}
