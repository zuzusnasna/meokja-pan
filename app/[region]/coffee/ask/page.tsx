import type { Metadata } from 'next'
import { AskPage } from '@/components/AskPage'
import { askMeta } from '@/lib/server/meta'
import { regionOf, regions } from '@/lib/server/boards'

export const revalidate = 3600
export const dynamicParams = false
export const generateStaticParams = () => regions.map((r) => ({ region: r.slug }))

type Props = { params: Promise<{ region: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => askMeta((await params).region, 'coffee')

export default async function CoffeeAsk({ params }: Props) {
  return <AskPage region={regionOf((await params).region)!} menu="coffee" />
}
