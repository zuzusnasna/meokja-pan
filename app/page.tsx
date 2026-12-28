import type { Metadata } from 'next'
import { BoardPage } from '@/components/BoardPage'
import { regionOf } from '@/lib/server/boards'
import { HOME_REGION } from '@/lib/site'

// 0시에 판이 바뀐다. 어제 만든 쪽을 5분 넘게 붙들지 않는다
export const revalidate = 300

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function Home() {
  return <BoardPage region={regionOf(HOME_REGION)!} menu="bap" home />
}
