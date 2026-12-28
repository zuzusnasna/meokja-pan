import Link from 'next/link'
import { Figure } from '@/components/Figure'
import { Footer } from '@/components/Footer'
import { Logo } from '@/components/Header'
import { RegionIndex } from '@/components/RegionIndex'
import styles from '@/app/not-found.module.css'
import { archive } from '@/lib/server/boards'

/** 판은 매주 바뀌므로 지난주에 있던 집이 이번 주에는 없을 수 있다. */
export default function NoShop() {
  return (
    <main>
      <div className={styles.table}>
        <header>
          <Logo small />
        </header>
        <div className={styles.cell}>
          <Figure kind="snail" />
          <h1>이번 주 판에는 없는 집입니다</h1>
          <p>AI의 답에 나온 집으로 매주 판을 새로 만들어서, 지난주에 있던 집이 빠지기도 합니다. 동네를 골라 이번 주 판을 보세요.</p>
          <Link href="/">오늘의 판 보기</Link>
        </div>
      </div>
      <RegionIndex current={null} menu="bap" />
      <Footer week={archive.week} />
    </main>
  )
}
