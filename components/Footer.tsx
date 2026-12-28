import Link from 'next/link'
import type { Menu } from '@/lib/board/pool'
import { weekText } from '@/lib/format'
import { GENRANK, LEAGUE, printPath } from '@/lib/links'
import { REPO } from '@/lib/site'
import styles from './Footer.module.css'

export function Footer({ week, region, menu = 'bap' }: { week: string; region?: string; menu?: Menu }) {
  return (
    <footer className={styles.footer}>
      <nav aria-label="바닥글">
        <Link href="/">먹자판 처음으로</Link>
        <Link href={LEAGUE}>AI 밥값 리그</Link>
        <Link href="/news">이번 주 소식</Link>
        <Link href="/rules">규칙과 땅값</Link>
        {region && <Link href={printPath(region, menu)}>종이로 뽑기</Link>}
        <Link href="/docs">API 명세</Link>
        <a href={REPO} target="_blank" rel="noreferrer">
          소스 코드
        </a>
      </nav>
      <p>
        <a href={GENRANK} target="_blank" rel="noreferrer">
          출처: GenRank.com
        </a>
        , {weekText(week)} 측정. 매주 일요일에 새로 측정한 답변으로 판이 바뀝니다.
      </p>
      <p>가게 이름과 소개 문장은 AI가 답변에서 한 말입니다. 땅값은 게임용 값이며 맛이나 품질 순위가 아닙니다. 놀이 기록은 이 브라우저에만 남습니다.</p>
    </footer>
  )
}
