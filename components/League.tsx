import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { dayText } from '@/lib/day'
import { josa, native, weekText } from '@/lib/format'
import { namesOf, topPayers } from '@/lib/game/league'
import { GENRANK, matchPath } from '@/lib/links'
import { archive, regions } from '@/lib/server/boards'
import { seasonOf } from '@/lib/server/league'
import { Figure } from './Figure'
import { Footer } from './Footer'
import { Logo } from './Header'
import styles from './League.module.css'

/** 전국 대국을 모은 쪽. 날마다 동네 일흔다섯 곳에서 한 판씩 두고, 새 측정이 나오면 처음부터 다시 센다. */
export function League() {
  const { today, days, results, table } = seasonOf()
  const most = Math.max(...table.flatMap((t) => [t.wins, t.pays]))
  const mean = (n: number) => n.toFixed(1).replace(/\.0$/, '')
  const byHomes = [...table].sort((a, b) => b.homes - a.homes)
  /** 평균이 같은 AI를 함께 적는다. '클로드는 7.4곳' */
  const homesOf = (n: number) => `${josa(namesOf(byHomes.filter((t) => mean(t.homes) === mean(n))), '은/는')} ${mean(n)}곳`
  const now = new Map(results.filter((r) => r.day === days.at(-1)).map((r) => [r.region, r]))
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <Link href="/">판으로</Link>
      </header>
      <article className={styles.paper}>
        <h1>
          AI 밥값 리그, 지금까지 <em>{josa(topPayers(table), '이/가').replaceAll('네이버 ', '네이버\u00a0')}</em> 가장 많이 쐈습니다
        </h1>
        <p className={styles.lead}>
          동네 {regions.length}곳의 오늘의 판을 날마다 AI {josa(native(table.length), '이/가')} 먼저 둡니다. {dayText(archive.week)}에 새로 측정한 뒤로{' '}
          {days.length}일 동안 {results.length}판을 두었습니다. 새 측정이 나오면 판이 바뀌므로 처음부터 다시 셉니다.
        </p>

        <table className={styles.table} aria-label="AI 밥값 리그 순위">
          <thead>
            <tr>
              <th scope="col">AI</th>
              <th scope="col">1등</th>
              <th scope="col">쏨</th>
              <th scope="col">추천한 집</th>
            </tr>
          </thead>
          <tbody>
            {table.map((t) => (
              <tr key={t.ai}>
                <th scope="row">
                  <Figure kind={faceOf(t.ai).can} />
                  {faceOf(t.ai).short}
                </th>
                <td>
                  <b>{t.wins}</b>번
                  <i className={styles.win} style={{ width: `${(t.wins / most) * 100}%` }} />
                </td>
                <td>
                  <b>{t.pays}</b>번
                  <i className={styles.pay} style={{ width: `${(t.pays / most) * 100}%` }} />
                </td>
                <td>
                  <b>{mean(t.homes)}</b>곳
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.why}>
          추천한 집은 판에 오른 열두 곳 가운데 그 AI가 답변에서 부른 집의 평균입니다. {homesOf(byHomes[0]!.homes)}으로 가장 많고,{' '}
          {homesOf(byHomes.at(-1)!.homes)}으로 가장 적습니다. 추천한 집만 살 수 있어서 다른 AI도 부르는 집을 많이 댈수록 살 집이 많습니다. 많이 이긴 AI의 추천이
          더 맛있다는 뜻은 아닙니다.
        </p>

        <section aria-labelledby="today">
          <h2 id="today">
            {dayText(today)} 오늘 동네 {regions.length}곳에서는
          </h2>
          <ul className={styles.today}>
            {regions.map((r) => {
              const { payer, shop } = now.get(r.slug)!
              return (
                <li key={r.slug}>
                  <Link href={matchPath(r.slug, 'bap')} prefetch={false}>
                    <b>{r.nick}</b>
                    <Figure kind={faceOf(payer).can} />
                    <span>
                      {josa(faceOf(payer).short, '이/가')} 쏨 <small>{shop.sign}</small>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <p className={styles.note}>
          주사위는 먹자판이 굴리고, AI 자리는 자기가 추천한 집이면 사고 아니면 지나가는 규칙대로 둡니다. AI가 직접 두는 것이 아닙니다.{' '}
          <a href={GENRANK} target="_blank" rel="noreferrer">
            출처: GenRank.com
          </a>
          , {weekText(archive.week)} 측정.
        </p>
      </article>
      <Footer week={archive.week} />
    </main>
  )
}
