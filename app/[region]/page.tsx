import type { Metadata } from 'next'
import { BoardPage } from '@/components/BoardPage'
import { regionMeta } from '@/lib/server/meta'
import { regionOf, regions } from '@/lib/server/boards'

export const revalidate = 21600
export const dynamicParams = false
export const generateStaticParams = () => regions.map((r) => ({ region: r.slug }))

type Props = { params: Promise<{ region: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => regionMeta((await params).region, 'bap')

export default async function RegionPage({ params }: Props) {
  return <BoardPage region={regionOf((await params).region)!} menu="bap" />
}
