import { faceOf } from '@/lib/ais'
import { pairOf, type Pair } from '@/lib/board/pairs'
import { percent } from '@/lib/format'
import { Figure } from './Figure'
import styles from './PairTable.module.css'

/** 가장 자주 같은 짝도 글자가 또렷이 읽히는 붉기까지만 칠한다 */
const DEEPEST = 60

/** AI 여섯을 둘씩 견준 표. 같은 집을 자주 댄 짝일수록 붉다. */
export function PairTable({ pairs, models }: { pairs: Pair[]; models: string[] }) {
  const rate = ({ asked, same }: Pair) => (asked === 0 ? 0 : same / asked)
  const top = Math.max(...pairs.map(rate), 0.01)
  return (
    <div>
      <table className={styles.table}>
        <caption>AI 둘이 맨 먼저 댄 밥집이 같았던 비율</caption>
        <thead>
          <tr>
            <td />
            {models.slice(0, -1).map((m) => (
              <th key={m} scope="col">
                <Head ai={m} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {models.slice(1).map((row, i) => (
            <tr key={row}>
              <th scope="row">
                <Head ai={row} />
              </th>
              {models.slice(0, -1).map((column, j) => {
                const pair = j <= i ? pairOf(pairs, row, column) : null
                if (!pair) return <td key={column} className={styles.empty} />
                const kin = faceOf(row).maker !== '' && faceOf(row).maker === faceOf(column).maker
                return (
                  <td
                    key={column}
                    className={kin ? styles.kin : ''}
                    style={{ background: `color-mix(in srgb, var(--red) ${Math.round((rate(pair) / top) * DEEPEST)}%, #fbf5e4)` }}
                    title={`${pair.asked}번 가운데 ${pair.same}번`}
                  >
                    {percent(pair.same, pair.asked)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>굵은 테두리는 같은 회사가 만든 두 AI입니다.</p>
    </div>
  )
}

const Head = ({ ai }: { ai: string }) => (
  <>
    <Figure kind={faceOf(ai).can} />
    {faceOf(ai).short}
  </>
)
