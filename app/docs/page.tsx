import Link from 'next/link'
import { Footer } from '@/components/Footer'
import { Logo } from '@/components/Header'
import { Swagger } from '@/components/Swagger'
import { archive } from '@/lib/server/boards'
import { HOME_IMAGE, pageMeta } from '@/lib/server/meta'
import styles from './docs.module.css'

export const metadata = pageMeta({
  title: 'API 명세',
  description: '동네 판에 오를 가게를 돌려주는 먹자판 API의 OpenAPI 명세. 동네를 고르고 바로 불러 볼 수 있습니다. 데이터 출처 GenRank.com.',
  url: '/docs',
  image: HOME_IMAGE,
})

export default function Docs() {
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <Link href="/">한 판 하러 가기</Link>
      </header>
      <article className={styles.paper}>
        <h1 className="sr">API 명세</h1>
        <Swagger url="/openapi.json" />
      </article>
      <Footer week={archive.week} />
    </main>
  )
}
