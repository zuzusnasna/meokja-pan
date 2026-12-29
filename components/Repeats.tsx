import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { ASKED, type First } from '@/lib/board/firsts'
import { leafOf, type Menu } from '@/lib/board/pool'
import { pairsOf, type Pair } from '@/lib/board/pairs'
import { rowsOf, type Asked, type Echo } from '@/lib/board/repeats'
import { dayText } from '@/lib/day'
import { josa, native } from '@/lib/format'
import { askPath, questionPage, shopPage } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { Figure } from './Figure'
import { Kin } from './Kin'
import styles from './Repeats.module.css'

interface Props {
  region: Region
  menu: Menu
  /** 주마다 AI가 맨 먼저 부른 집. 마지막이 이번 주다 */
  weeks: Asked[]
  echo: Echo
  models: string[]
  /** 모든 동네를 합쳐, 같은 회사의 두 AI가 얼마나 같은 집을 댔는지. 같은 답이 적은 짝부터다 */
  kin: Pair[]
}

const short = (week: string) => week.split('-').slice(1).map(Number).join('/')

/** 되풀이해 물은 결과. AI의 추천이 물을 때마다 바뀐다는 것이 AI를 주사위로 쓰는 까닭이다. */
export function Repeats({ region, menu, weeks, echo, models, kin }: Props) {
  const rows = rowsOf(weeks, models)
  if (rows.length < 2) return null
  const what = menu === 'bap' ? '맛집' : '카페'
  const question = region.questions.find((q) => leafOf(q) === ASKED[menu])
  const times = weeks.length
  const loyal = rows.filter((r) => r.answers === times && r.kinds === 1).length
  const [apart] = kin
  // 이 동네에서는 어땠는지, 옆의 표에서 바로 견주어 볼 수 있다
  const here = apart && pairsOf([weeks], [apart.a, apart.b])[0]
  return (
    <section className={styles.band} aria-labelledby="repeats">
      <div className={styles.inner}>
        <h2 id="repeats">{titleOf(`${region.nick} ${what}`, times, rows, loyal)}</h2>
        <p className={styles.lead}>
          GenRank.com은 매주 한 번 AI {native(models.length)} 곳에 “{region.nick} {what} 추천해 줘”라고 묻습니다. AI마다 맨 먼저 댄 집입니다.
        </p>

        <div className={styles.two}>
          <div>
            <RepeatTable weeks={weeks} models={models} />
            <p className={styles.small}>
              {times > 1 && '노란 칸은 같은 AI가 두 번 이상 댄 집입니다. '}
              <Link href={askPath(region.slug, menu)}>AI {native(models.length)} 곳의 답 모두 보기</Link>{' '}
              {question && (
                <a href={questionPage(question)} target="_blank" rel="noreferrer">
                  GenRank.com에서 이 질문의 답변 보기
                </a>
              )}
            </p>
          </div>

          <div className={styles.count}>
            {apart && here && (
              <>
                <h3>
                  {faceOf(apart.a).maker}의 두 AI가 같은 {josa(what, '을/를')} 먼저 댄 건{' '}
                  <span>
                    {apart.asked}번 가운데 {apart.same}번
                  </span>
                </h3>
                <p>전국 동네에서 같은 주에 같은 말로 물은 답입니다. 네모 하나가 한 번이고, 같은 집을 댄 때만 붉습니다.</p>
                {kin.map((pair) => (
                  <Kin key={pair.a + pair.b} pair={pair} />
                ))}
                {here.asked > 0 && (
                  <p className={styles.here}>
                    {region.nick}에서는{' '}
                    {here.same === 0 ? `${native(here.asked)} 번 모두 달랐습니다.` : `${native(here.asked)} 번 가운데 ${native(here.same)} 번 같았습니다.`}{' '}
                    <Link href="/news">AI를 둘씩 모두 견준 결과</Link>
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        <p className={styles.echo}>
          AI {native(models.length)} 곳에 {echo.asks}번 물어 나온 {region.nick} {what} {echo.total}곳 가운데 {echo.once}곳은 한 번 나오고 끝이었습니다.
        </p>
        <p className={styles.so}>AI는 물을 때마다 다른 집을 댑니다. 그래서 주사위로 씁니다.</p>
      </div>
    </section>
  )
}

/** 줄마다 AI 하나, 칸마다 한 주. 두 번 넘게 댄 집은 노랗게 칠한다. */
export function RepeatTable({ weeks, models }: { weeks: Asked[]; models: string[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <td />
          {weeks.map((w) => (
            <th key={w.week} scope="col" aria-label={dayText(w.week)}>
              {short(w.week)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rowsOf(weeks, models).map((r) => {
          const again = r.picks.map((p) => p !== null && r.picks.filter((x) => x?.slug === p.slug).length > 1)
          return (
            <tr key={r.ai}>
              <th scope="row">
                <Figure kind={faceOf(r.ai).can} />
                {faceOf(r.ai).short}
              </th>
              {r.picks.map((p, i) => (
                <td key={weeks[i]!.week} className={again[i] ? styles.again : ''}>
                  {p ? <Pick first={p} /> : <span className={styles.none}>답 없음</span>}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function titleOf(what: string, times: number, rows: { ai: string }[], loyal: number): string {
  if (times < 2) return `AI ${native(rows.length)} 곳이 ${josa(what, '으로/로')} 맨 먼저 댄 집입니다`
  // '네 번 다'는 한 덩어리로 읽히게 줄을 나누지 않는다
  const asked = `${josa(what, '을/를')} ${native(times)} 번 물었더니, ${native(times)}\u00a0번\u00a0다 같은 집을 댄 AI는`
  return loyal === 0 ? `${asked} 없습니다` : `${asked} ${native(loyal)} 곳${loyal * 2 < rows.length ? '뿐' : ''}입니다`
}

const Pick = ({ first }: { first: First }) => (
  <a href={shopPage(first.slug)} target="_blank" rel="noreferrer" className={first.sign.includes(' ') ? styles.words : ''}>
    {first.sign}
  </a>
)
