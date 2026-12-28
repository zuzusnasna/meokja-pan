import type { Metadata } from 'next'
import { BoardPage } from '@/components/BoardPage'
import { regionOf } from '@/lib/server/boards'
import { HOME_REGION } from '@/lib/site'

export const revalidate = 21600

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function Home() {
  return <BoardPage region={regionOf(HOME_REGION)!} menu="bap" home />
}
