import '@fontsource/song-myung/400.css'
import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { count, josa, native, percent, weekText, won } from '@/lib/format'
import { boardPath, GENRANK, questionPage, shopPage } from '@/lib/links'
import { archive, regions } from '@/lib/server/boards'
import { storiesOf, type Listed } from '@/lib/server/stories'
import { Signboard } from './Deed'
import { Figure } from './Figure'
import { Footer } from './Footer'
import { Logo } from './Header'
import styles from './Newspaper.module.css'

/** 먹자신문. 이번 주 측정에서 나온 이야기를 싣고, 이야기마다 근거와 그 동네 판으로 잇는다. */
export function Newspaper() {
  const { models, tally, spread, dearest, told, tastes, fresh, before, moves } = storiesOf(archive)
  const { bap, coffee } = tally
  const all = bap.by[models]!
  const odd = tastes[0]!

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <Link href="/">판 벌이러 가기</Link>
      </header>

      <article className={styles.paper}>
        <div className={styles.masthead}>
          <p>먹자신문</p>
          <ul>
            <li>{weekText(archive.week)} 측정</li>
            <li>매주 일요일 측정이 끝나면 새로 냅니다</li>
            <li>
              <a href={GENRANK} target="_blank" rel="noreferrer">
                출처: GenRank.com
              </a>
            </li>
          </ul>
        </div>

        <section className={styles.lead}>
          <h1>
            AI {native(models)} 곳이 입을 모은 밥집, 동네 {regions.length}곳에서 {count(all)}곳뿐
          </h1>
          <div className={styles.text}>
            <p>
              동네 {regions.length}곳의 밥집을 AI {native(models)} 곳에 물었습니다. 최근 4주 동안 이름이 나온 집은 {count(bap.total)}곳입니다. 그 가운데{' '}
              {percent(bap.by[1]!, bap.total)}는 AI 한 곳만 불렀고, {native(models)} 곳이 모두 부른 집은 {count(all)}곳이었습니다. 어느 AI에게 묻느냐에 따라
              오늘 갈 집이 달라진다는 이야기입니다.
            </p>
            <p>
              맨 먼저 부른 집은 더 갈렸습니다. AI들이 모두 같은 밥집을 맨 먼저 부른 동네는 {spread.same === 0 ? '한 곳도 없고' : `${spread.same}곳이고`},{' '}
              {spread.apart}곳에서는 AI마다 다른 집을 불렀습니다.
            </p>
            <p>
              {coffee.by[1]! / coffee.total > bap.by[1]! / bap.total ? '카페는 더 갈립니다.' : '카페도 비슷합니다.'} {count(coffee.total)}곳 가운데{' '}
              {native(models)} 곳이 모두 부른 카페는 {count(coffee.by[models]!)}곳입니다.
            </p>
          </div>
          <table className={styles.bars}>
            <caption>밥집 {count(bap.total)}곳을 부른 AI의 수</caption>
            <tbody>
              {bap.by.slice(1, models + 1).map((n, i) => (
                <tr key={i} className={i + 1 === models ? styles.point : ''}>
                  <th scope="row">{i === 0 ? '1곳만' : i + 1 === models ? `${models}곳 모두` : `${i + 1}곳`}</th>
                  <td>
                    <i style={{ width: `${((n / Math.max(...bap.by)) * 100).toFixed(2)}%` }} />
                    <span>
                      {count(n)}곳 <small>{percent(n, bap.total)}</small>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={styles.block}>
          <h2>이번 주 가장 비싼 땅</h2>
          <p className={styles.sub}>동네마다 한 집씩만 골랐습니다. 간판을 누르면 그 동네 판이 열립니다.</p>
          <Signs list={dearest} />
        </section>

        <div className={styles.pair}>
          {told && (
            <section className={styles.block}>
              <h2>
                {told.region.nick} {josa(told.shop.sign, '을/를')} 두고 AI 셋이 한 말
              </h2>
              <ul className={styles.quotes}>
                {told.shop.quotes.map((q) => (
                  <li key={q.ai}>
                    <Figure kind={faceOf(q.ai).can} />
                    <div>
                      <p>“{q.text}”</p>
                      <a href={questionPage(q.q)} target="_blank" rel="noreferrer">
                        {faceOf(q.ai).name}의 답변 보기
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
              <p className={styles.sub}>
                <Link href={boardPath(told.region.slug, 'bap')}>{told.region.nick} 판에서 이 집 사기</Link>
              </p>
            </section>
          )}

          <section className={styles.block}>
            <h2>
              {josa(odd.face.name, '이/가')} 부른 밥집 {percent(odd.solo, odd.called)}는 다른 AI가 부르지 않은 집
            </h2>
            <table className={styles.tastes}>
              <caption>부른 밥집 가운데 혼자만 부른 집</caption>
              <tbody>
                {tastes.map((t) => (
                  <tr key={t.ai} className={t === odd ? styles.point : ''}>
                    <th scope="row">
                      <Figure kind={t.face.can} />
                      {t.face.name}
                    </th>
                    <td>
                      <span>
                        {percent(t.solo, t.called)}{' '}
                        <small>
                          {count(t.called)}곳 중 {count(t.solo)}곳
                        </small>
                      </span>
                      <i>
                        <b style={{ width: percent(t.solo, t.called) }} />
                      </i>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {fresh.length > 0 && (
          <section className={styles.block}>
            <h2>이번 주에 처음 이름이 나온 집</h2>
            <p className={styles.sub}>최근 4주 가운데 이번 주에만 불린 집입니다. 가게가 새로 문을 열었다는 뜻은 아닙니다.</p>
            <Signs list={fresh} quote />
          </section>
        )}

        {before && moves.length > 0 && (
          <section className={styles.block}>
            <h2>땅값이 크게 움직인 집</h2>
            <p className={styles.sub}>{weekText(before)} 판과 견주었습니다. 부른 AI의 수와 불린 횟수가 바뀌면 땅값도 바뀝니다.</p>
            <ul className={styles.moves}>
              {moves.map(({ shop, region, menu, from, to }) => (
                <li key={`${region.slug}-${shop.slug}`}>
                  <Link href={boardPath(region.slug, menu)}>
                    <Signboard shop={shop} value={won(to)} />
                  </Link>
                  <p>
                    {region.nick}
                    <b className={to > from ? styles.up : styles.down}>
                      {to > from ? '▲' : '▼'} {won(Math.abs(to - from))}
                    </b>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className={styles.foot}>
          같은 집이라도 동네가 다르면 따로 셌습니다. 체인점, 시장이나 거리처럼 한 집이 아닌 곳은 뺐습니다. 땅값은 부른 AI 수와 불린 횟수로 정한 게임용 값이고
          GenRank.com의 순위나 점수가 아닙니다. <Link href="/rules">땅값을 정하는 법</Link>
        </p>
      </article>
      <Footer week={archive.week} />
    </main>
  )
}

const Signs = ({ list, quote = false }: { list: Listed[]; quote?: boolean }) => (
  <ul className={quote ? styles.told : styles.signs}>
    {list.map(({ shop, region, menu }) => (
      <li key={`${region.slug}-${shop.slug}`}>
        <Link href={boardPath(region.slug, menu)}>
          <Signboard shop={shop} />
        </Link>
        <div>
          <b>{region.nick}</b>
          {quote && shop.quotes[0] && <p>“{shop.quotes[0].text}”</p>}
          <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
            근거 보기
          </a>
        </div>
      </li>
    ))}
  </ul>
)
