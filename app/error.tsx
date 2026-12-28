'use client'

import Link from 'next/link'
import { Figure } from '@/components/Figure'
import { Logo } from '@/components/Header'
import styles from './not-found.module.css'

/** 화면을 그리다 멈췄을 때. 두던 판은 브라우저에 남아 있어서 다시 열면 이어진다. */
export default function Broken({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main>
      <div className={styles.table}>
        <header>
          <Logo small />
        </header>
        <div className={styles.cell} role="alert">
          <Figure kind="egg" />
          <h1>판을 펴다가 멈췄습니다</h1>
          <p>두던 판은 이 휴대폰에 남아 있습니다. 다시 펴면 이어서 할 수 있습니다.</p>
          <button type="button" onClick={retry}>
            다시 펴기
          </button>
          <Link href="/" className={styles.quiet}>
            처음으로
          </Link>
        </div>
      </div>
    </main>
  )
}
