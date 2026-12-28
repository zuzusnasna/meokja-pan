import type { Metadata } from 'next'
import { PrintPage } from '@/components/PrintPage'
import { printMeta } from '@/lib/server/meta'
import { regionOf, regions } from '@/lib/server/boards'

export const revalidate = 21600
export const dynamicParams = false
export const generateStaticParams = () => regions.map((r) => ({ region: r.slug }))

type Props = { params: Promise<{ region: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => printMeta((await params).region, 'coffee')

export default async function RegionPrint({ params }: Props) {
  return <PrintPage region={regionOf((await params).region)!} menu="coffee" />
}
