import Link from 'next/link'
import type { Menu } from '@/lib/board/pool'
import { weekText } from '@/lib/format'
import { lidprint } from '@/lib/fingerprint'
import { pledgeIn, type Match } from '@/lib/game/match'
import { shopPath } from '@/lib/links'
import styles from './AiPledge.module.css'

interface Props {
  match: Match
  region: { slug: string; nick: string }
  menu: Menu
  day: string
}

/** 대국에서 꼴찌를 한 AI의 각서. 지장 대신 깡통 뚜껑을 찍는다. */
export function AiPledge({ match, region, menu, day }: Props) {
  const shop = match.game.board.shops[match.shop]!
  const { signer, before, after } = pledgeIn(match, region.nick, menu)
  return (
    <article className={styles.paper} aria-label={`${signer}의 각서`}>
      <h3>각 서</h3>
      <p className={styles.body}>
        {before}
        <Link href={shopPath(region.slug, shop.slug)}>{shop.sign}</Link>
        {after}
      </p>
      <div className={styles.sign}>
        <p>
          {weekText(day)}
          <br />
          서약인 <b>{signer}</b>
        </p>
        <svg viewBox="0 0 100 124" className={styles.lid} role="img" aria-label={`${signer}의 깡통 뚜껑 도장`}>
          {lidprint(signer).map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </div>
      <p className={styles.why}>지문이 없어 깡통 뚜껑을 찍었습니다.</p>
    </article>
  )
}
