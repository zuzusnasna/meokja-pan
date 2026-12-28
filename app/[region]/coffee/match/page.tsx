import type { Metadata } from 'next'
import { MatchPage } from '@/components/MatchPage'
import { todayKst } from '@/lib/day'
import { matchMeta } from '@/lib/server/meta'
import { regionOf, regions } from '@/lib/server/boards'

export const revalidate = 3600
export const dynamicParams = false
export const generateStaticParams = () => regions.map((r) => ({ region: r.slug }))

type Props = { params: Promise<{ region: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => matchMeta((await params).region, 'coffee', todayKst())

export default async function CoffeeMatch({ params }: Props) {
  return <MatchPage region={regionOf((await params).region)!} menu="coffee" />
}
