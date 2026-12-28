import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { ASKED, type First } from '@/lib/board/firsts'
import { leafOf, type Menu } from '@/lib/board/pool'
import { rowsOf, type Asked, type Echo } from '@/lib/board/repeats'
import { dayText } from '@/lib/day'
import { josa, native, percent } from '@/lib/format'
import { askPath, questionPage, shopPage } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { Figure } from './Figure'
import styles from './Repeats.module.css'
import { Marks } from './Tally'

interface Props {
  region: Region
  menu: Menu
  /** 주마다 AI가 맨 먼저 부른 집. 마지막이 이번 주다 */
  weeks: Asked[]
  echo: Echo
  models: string[]
  /** 모든 동네를 합친 결과 */
  all: { places: number; always: number; asks: number }
}

const short = (week: string) => week.split('-').slice(1).map(Number).join('/')

/** 되풀이해 물은 결과. AI의 추천도 물을 때마다 바뀐다는 것이 주사위로 정하는 까닭이다. */
export function Repeats({ region, menu, weeks, echo, models, all }: Props) {
  const rows = rowsOf(weeks, models)
  if (rows.length < 2) return null
  const what = menu === 'bap' ? '맛집' : '카페'
  const question = region.questions.find((q) => leafOf(q) === ASKED[menu])
  const times = weeks.length
  const loyal = rows.filter((r) => r.answers === times && r.kinds === 1).length
  const best = echo.top[0]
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
            <h3>
              {echo.asks}번 물어 나온 {what} {echo.total}곳, <span>{echo.once}곳은 한 번 나오고 끝</span>
            </h3>
            <Waffle total={echo.total} once={echo.once} />
            <p className={styles.legend}>
              <i className={styles.many} /> 두 번 이상 나온 집 <i className={styles.once} /> 한 번만 나온 집 {percent(echo.once, echo.total)}
            </p>
            {best && (
              <p>
                가장 많이 나온{' '}
                <a href={shopPage(best.slug)} target="_blank" rel="noreferrer">
                  {best.sign}
                </a>
                도 {echo.asks}번 가운데 {best.times}번입니다. <Marks n={best.times} className={styles.marks} />
              </p>
            )}
            <p>
              {all.always === 0
                ? `동네 ${all.places}곳을 다 뒤져도 ${all.asks}번 내내 나온 집은 한 곳도 없었습니다. `
                : `동네 ${all.places}곳에서 ${all.asks}번 내내 나온 집은 ${all.always}곳뿐이었습니다. `}
              <Link href="/news">전국 결과 보기</Link>
            </p>
          </div>
        </div>
        <p className={styles.so}>AI도 물을 때마다 말이 바뀌니, 오늘은 주사위로 정합시다.</p>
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
  <a href={shopPage(first.slug)} target="_blank" rel="noreferrer">
    {first.sign}
  </a>
)

const COLUMNS = 30
const PITCH = 12

/** 네모 하나가 가게 한 곳이다. */
function Waffle({ total, once }: { total: number; once: number }) {
  const box = (i: number) => `M${(i % COLUMNS) * PITCH + 1.5} ${Math.floor(i / COLUMNS) * PITCH + 1.5}h8v8h-8z`
  const path = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => box(from + i)).join('')
  const rows = Math.ceil(total / COLUMNS)
  return (
    <svg
      viewBox={`0 0 ${COLUMNS * PITCH - 1} ${rows * PITCH - 1}`}
      className={styles.waffle}
      role="img"
      aria-label={`${total}곳 가운데 ${once}곳은 한 번만 나왔다`}
    >
      <path d={path(0, total - once)} className={styles.many} />
      <path d={path(total - once, total)} className={styles.once} />
    </svg>
  )
}
