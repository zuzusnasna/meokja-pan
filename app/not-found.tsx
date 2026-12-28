import type { Metadata } from 'next'
import Link from 'next/link'
import { Figure } from '@/components/Figure'
import { Footer } from '@/components/Footer'
import { Logo } from '@/components/Header'
import { RegionIndex } from '@/components/RegionIndex'
import { archive } from '@/lib/server/boards'
import styles from './not-found.module.css'

export const metadata: Metadata = { title: '없는 칸' }

export default function NotFound() {
  return (
    <main>
      <div className={styles.table}>
        <header>
          <Logo small />
        </header>
        <div className={styles.cell}>
          <Figure kind="mandu" />
          <h1>판에 없는 칸입니다</h1>
          <p>주소가 바뀌었거나, 아직 판을 깔지 않은 동네입니다. 아래에서 가까운 동네를 고르세요.</p>
          <Link href="/">출발로 돌아가기</Link>
        </div>
      </div>
      <RegionIndex current={null} menu="bap" />
      <Footer week={archive.week} />
    </main>
  )
}
