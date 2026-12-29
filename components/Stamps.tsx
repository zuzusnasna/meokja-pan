'use client'

import type { Shop } from '@/lib/board/pool'
import { josa } from '@/lib/format'
import { countIn } from '@/lib/visits'
import { Foot } from './Foot'
import styles from './Stamps.module.css'
import { useVisits } from './useVisits'

/** 이 동네 판에 오른 집 가운데 실제로 다녀온 집만큼 찍히는 쿠폰 */
export function Stamps({ region, shops }: { region: { slug: string; nick: string }; shops: Shop[] }) {
  const { visits } = useVisits()
  const done = countIn(
    visits,
    region.slug,
    shops.map((s) => s.slug),
  )
  return (
    <div className={styles.stamps}>
      <p>
        {region.nick} 발도장{' '}
        <b>
          {shops.length}곳 중 {done}곳
        </b>
        {done === shops.length && ` ${josa(`${region.nick} 판`, '을/를')} 다 돌았습니다!`}
      </p>
      <span aria-hidden="true">
        {shops.map((s, i) => (
          <i key={s.slug} className={i < done ? styles.done : ''}>
            <Foot />
          </i>
        ))}
      </span>
    </div>
  )
}
