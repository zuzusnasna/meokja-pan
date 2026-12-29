import Link from 'next/link'
import type { Menu } from '@/lib/board/pool'
import { todayKst } from '@/lib/day'
import { boardPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { modelsInOrder as models, poolsOf } from '@/lib/server/boards'
import { matchSchema } from '@/lib/server/schema'
import { Footer } from './Footer'
import { Logo } from './Header'
import { JsonLd } from './JsonLd'
import { MatchBook } from './MatchBook'
import styles from './MatchPage.module.css'

/** 오늘의 AI 대국 기보. 누가 쏘는지부터 차례마다 어느 집을 댔는지까지 적는다. */
export async function MatchPage({ region, menu }: { region: Region; menu: Menu }) {
  const { week, pools } = (await poolsOf(region.slug))!
  return (
    <main className={styles.page}>
      <JsonLd data={matchSchema(region, menu)} />
      <header className={styles.top}>
        <Logo small />
        <Link href={boardPath(region.slug, menu)}>{region.nick} 판으로</Link>
      </header>
      <MatchBook region={{ slug: region.slug, nick: region.nick }} menu={menu} week={week} day={todayKst()} shops={pools[menu]} models={models} />
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}
