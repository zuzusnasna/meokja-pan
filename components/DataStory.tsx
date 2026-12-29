import { faceOf } from '@/lib/ais'
import { questionOf } from '@/lib/board/firsts'
import { leafOf, type Menu, type Shop } from '@/lib/board/pool'
import { countOf, slipsOf } from '@/lib/board/slips'
import { josa, native, weekText, won } from '@/lib/format'
import { questionPage, shopPage } from '@/lib/links'
import type { Region } from '@/lib/regions'
import styles from './DataStory.module.css'
import { Signboard } from './Deed'
import { Figure } from './Figure'
import { ASKED } from './Quotes'

/** 통마다 늘어놓는 쪽지의 수 */
const SHOWN = 4

/** 통에 든 쪽지와 땅값이 어느 답에서 왔는지 이 동네의 진짜 예로 보여 준다. */
export function DataStory({ region, menu, shops, models, week }: { region: Region; menu: Menu; shops: Shop[]; models: string[]; week: string }) {
  const main = questionOf(region.questions, menu)
  const asked = region.questions.filter((q) => (leafOf(q) === 'places-cafes') === (menu === 'coffee'))
  const cans = models
    .map((ai) => {
      const slips = slipsOf(shops, ai)
      const told = shops.map((shop, i) => ({ shop, n: slips[i]! })).filter((s) => s.n > 0)
      return { ai, all: countOf(slips), told: told.sort((a, b) => b.n - a.n) }
    })
    .filter((c) => c.all > 0)
  // 부른 AI와 부르지 않은 AI가 모두 있는 집이라야 값이 갈리는 까닭이 보인다.
  const shop = shops.filter((s) => s.ais.length > 1 && s.ais.length < models.length).at(-1) ?? shops.at(-1)!
  return (
    <section className={styles.band} aria-labelledby="slips">
      <div className={styles.inner}>
        <h2 id="slips">쪽지 한 장이 AI의 실제 답 한 번입니다</h2>
        <p className={styles.lead}>
          GenRank.com은 매주 AI {native(models.length)} 곳에 {region.nick} {josa(asked.map((q) => ASKED[leafOf(q)]).join(', '), '을/를')} 추천해 달라고
          묻습니다. 그 답에서 어느 집을 한 번 댈 때마다 그 AI의 통에 쪽지가 한 장 들어갑니다. {weekText(week)}까지 4주 동안의 답입니다.
        </p>
        <ul className={styles.cans}>
          {cans.map(({ ai, all, told }) => (
            <li key={ai}>
              <Figure kind={faceOf(ai).can} pose="open" size={92} />
              <div>
                <h3>
                  {faceOf(ai).name} <small>쪽지 {all}장</small>
                </h3>
                <p>
                  {told.slice(0, SHOWN).map((t) => (
                    <a
                      key={t.shop.slug}
                      href={shopPage(t.shop.slug)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${t.shop.sign} ${t.n}장, GenRank.com에서 보기`}
                    >
                      {t.shop.sign} <b>{t.n}</b>
                    </a>
                  ))}
                  {told.length > SHOWN && <span>그 밖에 {told.length - SHOWN}곳</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {main && (
          <p className={styles.link}>
            <a href={questionPage(main)} target="_blank" rel="noreferrer">
              GenRank.com에서 “{region.nick} {menu === 'bap' ? '맛집' : '카페'} 추천해 줘”의 답변 보기
            </a>
          </p>
        )}

        <div className={styles.price}>
          <Signboard shop={shop} />
          <div>
            <h3>땅값도 이 답에서 나옵니다</h3>
            <dl>
              <div>
                <dt>부른 AI {shop.ais.length}곳 × 2만원</dt>
                <dd>{won(shop.ais.length * 20_000)}</dd>
              </div>
              <div>
                <dt>4주 동안 {shop.times}번 × 1천원</dt>
                <dd>{won(shop.times * 1_000)}</dd>
              </div>
              <div>
                <dt>땅값</dt>
                <dd>{won(shop.price)}</dd>
              </div>
            </dl>
          </div>
          <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
            GenRank.com에서 {josa(shop.sign, '을/를')} 부른 답변 보기
          </a>
        </div>
        <p className={styles.note}>AI 자리는 자기 통에서 나온 집만 삽니다. 땅값은 게임용으로 바꾼 값이고 GenRank.com의 순위나 점수가 아닙니다.</p>
      </div>
    </section>
  )
}
