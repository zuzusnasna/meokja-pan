import '@fontsource/song-myung/400.css'
import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import { closest } from '@/lib/board/pairs'
import { dayText } from '@/lib/day'
import { count, josa, native, percent, weekText, won } from '@/lib/format'
import { boardPath, GENRANK, LEAGUE, questionPage, shopPage, shopPath } from '@/lib/links'
import { archive, modelsInOrder, regionOf, regions } from '@/lib/server/boards'
import { storiesOf, type Listed } from '@/lib/server/stories'
import { Signboard } from './Deed'
import { Figure } from './Figure'
import { Footer } from './Footer'
import { Logo } from './Header'
import styles from './Newspaper.module.css'
import { PairTable } from './PairTable'
import { Marks } from './Tally'

/** 먹자신문. 이번 주 측정에서 나온 이야기를 싣고, 이야기마다 근거와 그 동네 판으로 잇는다. */
export function Newspaper() {
  const { models, pairs, kin, met, tally, spread, sway, echo, dearest, told, tastes, fresh, before, moves } = storiesOf(archive, modelsInOrder)
  const { bap, coffee } = tally
  const all = bap.by[models]!
  const odd = tastes[0]!
  const [apart, other] = kin
  const near = closest(pairs)[0]!
  const steady = Object.entries(sway.by)
    .map(([ai, c]) => ({ ai, ...c }))
    .sort((a, b) => b.kept / b.asked - a.kept / a.asked)

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <Link href="/">한 판 하러 가기</Link>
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

        {apart && (
          <section className={styles.lead}>
            <h1>
              <span>{faceOf(apart.a).maker}의 두 AI에게 똑같이 물었더니,</span>{' '}
              <span>
                같은 밥집을 먼저 댄 건 {apart.asked}번 가운데 {apart.same}번
              </span>
            </h1>
            <div className={styles.text}>
              <p>
                GenRank.com은 매주 한 번 동네 {regions.length}곳의 맛집을 AI {native(models)} 곳에 똑같은 말로 묻습니다. {josa(faceOf(apart.a).name, '과/와')}{' '}
                {josa(faceOf(apart.b).name, '이/가')} 같은 주, 같은 동네 질문에 둘 다 답한 {apart.asked}번을 견주었더니 맨 먼저 댄 집이 같았던 때는{' '}
                {apart.same === 0 ? '한 번도 없었습니다.' : `${native(apart.same)} 번이었습니다.`}{' '}
                {met.length > 0 && met.length < 4 && `${met.map((m) => `${dayText(m.week)} ${regionOf(m.region)!.nick}의 ${m.sign}`).join(', ')}입니다.`}
              </p>
              {other && (
                <p>
                  {faceOf(other.a).maker}의 두 AI인 {josa(faceOf(other.a).name, '과/와')} {josa(faceOf(other.b).name, '은/는')} {other.asked}번 가운데{' '}
                  {other.same}번 같았습니다. AI {josa(native(models), '을/를')} 둘씩 모두 견주면 {josa(faceOf(near.a).name, '과/와')}{' '}
                  {josa(faceOf(near.b).name, '이/가')} {percent(near.same, near.asked)}로 가장 자주 같았는데, 그래도{' '}
                  {percent(near.asked - near.same, near.asked)}는 서로 다른 집이었습니다.
                </p>
              )}
              <p>
                한 곳의 답만 보고 정하면 나머지 답은 모르고 지나갑니다. 먹자판은 {native(models)} 곳의 답을 한 판에 올립니다. AI마다 돈을 거는 집이 다른 까닭도
                이것입니다. <Link href={LEAGUE}>AI 밥값 리그 보기</Link>
              </p>
            </div>
            <PairTable pairs={pairs} models={modelsInOrder} />
          </section>
        )}

        <section className={`${styles.block} ${styles.crowd}`}>
          <h2>
            같은 AI에게 네 번 물었더니, 네{'\u00a0'}번{'\u00a0'}다 같은 밥집을 댄 경우는 {percent(sway.kept, sway.asked)}
          </h2>
          <div className={styles.text}>
            <p>
              최근 네 번의 답에서 맨 먼저 나온 집을 견주었습니다. 동네와 AI를 짝지으면 {count(sway.asked)}쌍인데, 네 번 다 같은 집을 댄 것은 {count(sway.kept)}
              쌍이고 네 번 다 다른 집을 댄 것은 {count(sway.changed)}쌍입니다.
            </p>
            <p>
              맨 먼저가 아니어도 이름이 나온 밥집을 모두 세면 {count(echo.total)}곳입니다. 그 가운데 {count(echo.once)}곳({percent(echo.once, echo.total)})은{' '}
              {echo.asks}번 물어 딱 한 번 나왔습니다. {echo.asks}번 내내 나온 집은 {echo.always === 0 ? '한 곳도 없습니다' : `${count(echo.always)}곳입니다`}.
            </p>
            <p>다시 물으면 다른 집일 때가 많으니, 먹자판은 AI의 순서를 따르지 않고 주사위로 정합니다.</p>
          </div>
          <table className={styles.tastes}>
            <caption>네 번 다 같은 밥집을 맨 먼저 댄 동네</caption>
            <tbody>
              {steady.map(({ ai, asked, kept }, i) => (
                <tr key={ai} className={i === 0 ? styles.point : ''}>
                  <th scope="row">
                    <Figure kind={faceOf(ai).can} />
                    {faceOf(ai).name}
                  </th>
                  <td>
                    <span>
                      {percent(kept, asked)}{' '}
                      <small>
                        {asked}곳 중 {kept}곳
                      </small>
                    </span>
                    <i>
                      <b style={{ width: percent(kept, asked) }} />
                    </i>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={styles.block}>
          <h2>
            {echo.asks}번 물어 가장 많이 나온 밥집, 그래도 {echo.top[0]!.times}번
          </h2>
          <p className={styles.sub}>“○○ 맛집 추천해 줘”를 AI {native(models)} 곳에 네 번씩 물은 답에서 셌습니다. 이름을 누르면 그 집 쪽이 열립니다.</p>
          <ol className={styles.heard}>
            {echo.top.map((t) => (
              <li key={`${t.region}-${t.slug}`}>
                <p>
                  <small>{regionOf(t.region)!.nick}</small> <Link href={shopPath(t.region, t.slug)}>{t.sign}</Link>
                </p>
                <Marks n={t.times} />
                <b>{t.times}번</b>
                <a href={shopPage(t.slug)} target="_blank" rel="noreferrer">
                  근거 보기
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${styles.block} ${styles.crowd}`}>
          <div>
            <h2>
              AI {native(models)} 곳이 모두 부른 밥집은 동네 {regions.length}곳에서 {count(all)}곳
            </h2>
            <p className={styles.sub}>
              한식, 양식, 중식, 일식을 물은 답까지 더하면 최근 4주 동안 이름이 나온 밥집은 {count(bap.total)}곳이고, 그 가운데 {percent(bap.by[1]!, bap.total)}
              는 AI 한 곳만 불렀습니다. AI들이 모두 같은 밥집을 맨 먼저 부른 동네는 {spread.same === 0 ? '한 곳도 없고' : `${spread.same}곳이고`},{' '}
              {spread.apart}
              곳에서는 AI마다 다른 집을 불렀습니다. {coffee.by[1]! / coffee.total > bap.by[1]! / bap.total ? '카페는 더 갈립니다.' : '카페도 비슷합니다.'}{' '}
              {count(coffee.total)}곳 가운데 {native(models)} 곳이 모두 부른 카페는 {count(coffee.by[models]!)}곳입니다.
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
          <p className={styles.sub}>동네마다 한 집씩만 골랐습니다. 간판을 누르면 그 집 쪽이 열립니다.</p>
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
            {/* %와 조사 사이에서 줄이 바뀌지 않게 붙인다 */}
            <h2>{`${josa(odd.face.name, '이/가')} 부른 밥집 ${percent(odd.solo, odd.called)}\u2060는 다른 AI가 부르지 않은 집`}</h2>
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
              {moves.map(({ shop, region, from, to }) => (
                <li key={`${region.slug}-${shop.slug}`}>
                  <Link href={shopPath(region.slug, shop.slug)}>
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
    {list.map(({ shop, region }) => (
      <li key={`${region.slug}-${shop.slug}`}>
        <Link href={shopPath(region.slug, shop.slug)}>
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
