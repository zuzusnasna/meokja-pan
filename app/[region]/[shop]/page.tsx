import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ShopPage } from '@/components/ShopPage'
import { shopOf } from '@/lib/links'
import { archive, poolsOf, regionOf } from '@/lib/server/boards'
import { shopMeta } from '@/lib/server/meta'

export const revalidate = 3600
/** 가게 약 2,800곳은 처음 열릴 때 만들어 두고 그 뒤로는 만든 것을 보여 준다. */
export const generateStaticParams = () => []

type Props = { params: Promise<{ region: string; shop: string }> }

/** 가장 최근 판에서 찾고, 없으면 저장해 둔 판에서 찾는다. */
async function find({ params }: Props) {
  const { region: slug, shop: key } = await params
  const region = regionOf(slug)
  if (!region) return null
  const now = (await poolsOf(slug))!
  const found = shopOf(now.pools, slug, key)
  if (found) return { ...found, region, week: now.week, pool: now.pools[found.menu] }
  const saved = shopOf(archive.pools[slug]!, slug, key)
  return saved && { ...saved, region, week: archive.week, pool: archive.pools[slug]![saved.menu] }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props)
  return found ? shopMeta(found.region, found.menu, found.shop, found.week) : { title: '이번 주 판에는 없는 집' }
}

export default async function Page(props: Props) {
  const found = await find(props)
  if (!found) notFound()
  return <ShopPage {...found} />
}
