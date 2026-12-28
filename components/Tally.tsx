import { faceOf } from '@/lib/ais'
import type { Shop } from '@/lib/board/pool'
import { strokesOf, TALLY } from '@/lib/tally'
import { Figure } from './Figure'
import styles from './Tally.module.css'

/** 횟수를 바를 정 자로 적는다. */
export function Marks({ n, className = '' }: { n: number; className?: string }) {
  const wide = Math.max(1, Math.ceil(n / 5))
  return (
    <svg
      viewBox={`0 0 ${wide * TALLY.step - 4} ${TALLY.height}`}
      className={`${styles.marks} ${className}`}
      style={{ aspectRatio: (wide * TALLY.step - 4) / TALLY.height }}
      aria-hidden="true"
    >
      {strokesOf(n).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

/** AI마다 이 집을 몇 번 불렀는지 바를 정 자로 센 표. 땅값의 근거다. */
export function Tally({ shop, models }: { shop: Shop; models: string[] }) {
  return (
    <table className={styles.tally}>
      <caption>
        AI마다 {shop.asked}번씩, 모두 {shop.asked * models.length}번 물어 {shop.times}번 나온 집
      </caption>
      <tbody>
        <tr>
          {models.map((m) => (
            <th key={m} scope="col" className={shop.ais.includes(m) ? '' : styles.silent}>
              <Figure kind={faceOf(m).can} />
              <span>{faceOf(m).short}</span>
            </th>
          ))}
        </tr>
        <tr>
          {models.map((m) => {
            const n = shop.hits[shop.ais.indexOf(m)] ?? 0
            return (
              <td key={m}>
                <Marks n={n} />
                {n}번
              </td>
            )
          })}
        </tr>
      </tbody>
    </table>
  )
}
