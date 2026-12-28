import { shopOf } from '@/lib/links'
import { archive, regionOf } from '@/lib/server/boards'
import { shareCard, shareSize, shopCard } from '@/lib/server/shareCard'
import { HOME_REGION } from '@/lib/site'

export const alt = '먹자판. 이 가게의 간판과, AI마다 몇 번 불렀는지 바를 정 자로 센 표'
export const size = shareSize
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ region: string; shop: string }> }) {
  const { region: slug, shop: key } = await params
  const region = regionOf(slug)
  const found = region && shopOf(archive.pools[slug]!, slug, key)
  return found ? shopCard(region, found.menu, found.shop) : shareCard(region?.slug ?? HOME_REGION, 'bap')
}
