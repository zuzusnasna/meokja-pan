import { faceOf } from '@/lib/ais'
import type { Pair } from '@/lib/board/pairs'
import { josa } from '@/lib/format'
import { squares, squaresBox } from '@/lib/squares'
import { Figure } from './Figure'
import styles from './Kin.module.css'

/** 같은 회사의 두 AI에게 똑같이 물은 횟수만큼 네모를 놓고, 같은 집을 댄 때만 붉게 칠한다. */
export function Kin({ pair: { a, b, asked, same } }: { pair: Pair }) {
  const [x, y] = [faceOf(a), faceOf(b)]
  const { width, height } = squaresBox(asked)
  const names = `${josa(x.name, '과/와')} ${y.name}`
  return (
    <figure className={styles.kin}>
      <figcaption>
        <Figure kind={x.can} />
        <Figure kind={y.can} />
        <span>{names}</span>
        <b>{same}번</b>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${names}, ${asked}번 가운데 ${same}번 같음`}>
        <path d={squares(0, same)} className={styles.same} />
        <path d={squares(same, asked)} className={styles.other} />
      </svg>
    </figure>
  )
}
