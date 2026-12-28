import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { answersOf, type Answer } from '@/lib/board/answers'
import { ASKED as MAIN, kindsOf } from '@/lib/board/firsts'
import { leafOf, type Menu } from '@/lib/board/pool'
import { josa, native, weekText } from '@/lib/format'
import { askPath, boardPath, GENRANK, questionPage, shopPage, shopPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { modelsInOrder as models, poolsOf } from '@/lib/server/boards'
import { askSchema } from '@/lib/server/schema'
import styles from './AskPage.module.css'
import { Figure } from './Figure'
import { Footer } from './Footer'
import { Logo } from './Header'
import { JsonLd } from './JsonLd'
import { ASKED } from './Quotes'
import { RepeatTable } from './Repeats'
import { Marks } from './Tally'

const WHAT: Record<Menu, string> = { bap: '맛집', coffee: '카페' }
/** AI마다 늘어놓는 집의 수 */
const SHOWN = 5

/** 질문 한 쪽. 만두가 묻고 통조림 여섯이 답한다. 답마다 GenRank.com의 원문으로 이어진다. */
export async function AskPage({ region, menu }: { region: Region; menu: Menu }) {
  const { week, pools, weeks } = (await poolsOf(region.slug))!
  const shops = pools[menu]
  const answers = answersOf(shops, weeks[menu], models)
  const now = weeks[menu].at(-1)!
  const kinds = kindsOf(now.firsts)
  const other: Menu = menu === 'bap' ? 'coffee' : 'bap'
  const main = region.questions.find((q) => leafOf(q) === MAIN[menu])
  const also = menu === 'bap' ? region.questions.filter((q) => leafOf(q).startsWith(`${MAIN.bap}-`)) : []
  return (
    <main className={styles.page}>
      <JsonLd data={askSchema(region, menu, [...shops].reverse())} />
      <header className={styles.top}>
        <Logo small />
        <Link href={boardPath(region.slug, menu)}>{region.nick} 판으로</Link>
      </header>

      <article className={styles.paper}>
        <div className={styles.asker}>
          <h1>
            “{region.nick} {WHAT[menu]} 추천해 줘”
          </h1>
          <Figure kind="mandu" />
        </div>
        <p className={styles.lead}>
          {weekText(week)}에 AI {native(now.firsts.length)} 곳에 똑같이 물었습니다. {spreadText(kinds, now.firsts.length)}
        </p>

        <p className={styles.small}>
          부른 횟수는 최근 네 주 동안 {josa([MAIN[menu], ...also.map(leafOf)].map((leaf) => ASKED[leaf]).join(', '), '을/를')} 물은 답에서 셌습니다.
        </p>

        <ul className={styles.answers} aria-label="AI마다 한 답">
          {answers.map((a) => (
            <Said key={a.ai} answer={a} region={region.slug} main={main} />
          ))}
        </ul>

        <Link href={boardPath(region.slug, menu)} className={styles.go}>
          이 답으로 깐 판에서 한 판
        </Link>

        <section>
          <h2>다시 물으면 이렇게 바뀝니다</h2>
          <p className={styles.small}>GenRank.com이 매주 한 번 똑같이 물은 답에서 맨 먼저 나온 집입니다. 노란 칸은 같은 AI가 두 번 이상 댄 집입니다.</p>
          <RepeatTable weeks={weeks[menu]} models={models} />
        </section>

        <section>
          <h2>{region.nick}에서 물은 다른 질문</h2>
          <ul className={styles.others}>
            <li>
              <Link href={askPath(region.slug, other)}>
                {region.nick} {WHAT[other]} 추천해 줘
              </Link>
            </li>
            {also.map((q) => (
              <li key={q}>
                <a href={questionPage(q)} target="_blank" rel="noreferrer">
                  {region.nick} {ASKED[leafOf(q)]}, GenRank.com에서 보기
                </a>
              </li>
            ))}
          </ul>
        </section>

        <p className={styles.note}>
          <a href={main ? questionPage(main) : GENRANK} target="_blank" rel="noreferrer">
            출처: GenRank.com
          </a>
          , {weekText(week)} 측정. AI가 한 말을 그대로 옮긴 것이라 틀릴 수 있습니다. 문을 여는지는 지도에서 확인하세요.
        </p>
      </article>
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}

const spreadText = (kinds: number, said: number) =>
  kinds === 1 ? '모두 같은 집을 맨 먼저 댔습니다.' : kinds === said ? '맨 먼저 댄 집이 모두 달랐습니다.' : `맨 먼저 댄 집이 ${native(kinds)} 곳으로 갈렸습니다.`

/** AI 한 곳의 답. 통조림이 말풍선으로 말한다. */
function Said({ answer: { ai, first, home, calls, quote }, region, main }: { answer: Answer; region: string; main?: string }) {
  const { name, short, can } = faceOf(ai)
  const rest = calls.length - SHOWN
  return (
    <li>
      <Figure kind={can} />
      <div className={styles.bubble}>
        <h2>{name}</h2>
        <p className={styles.first}>
          {!first ? (
            '이번 주에는 답이 없습니다'
          ) : home ? (
            <Link href={shopPath(region, home.slug)}>{first.sign}</Link>
          ) : (
            <a href={shopPage(first.slug)} target="_blank" rel="noreferrer">
              {first.sign}
            </a>
          )}
        </p>
        {quote && (
          <blockquote>
            {quote.shop !== home && <b>{quote.shop.sign}. </b>}“{quote.text}”
          </blockquote>
        )}
        {(quote || main) && (
          <a className={styles.source} href={questionPage(quote?.q ?? main!)} target="_blank" rel="noreferrer">
            {short} 답변 원문
          </a>
        )}
        {calls.length > 0 && (
          <div className={styles.calls}>
            <h3>판에 오른 집 가운데 네 주 동안 부른 집</h3>
            <ul>
              {calls.slice(0, SHOWN).map(({ shop, times }) => (
                <li key={shop.slug}>
                  <Link href={shopPath(region, shop.slug)} prefetch={false}>
                    <span>{shop.sign}</span>
                    <Marks n={times} />
                    {times}번
                  </Link>
                </li>
              ))}
            </ul>
            {rest > 0 && <p>그 밖에 {rest}곳을 더 불렀습니다.</p>}
          </div>
        )}
      </div>
    </li>
  )
}
