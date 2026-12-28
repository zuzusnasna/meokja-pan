import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { josa, weekText, won } from '@/lib/format'
import { GENRANK, shopPage } from '@/lib/links'
import type { Region } from '@/lib/regions'
import styles from './DataStory.module.css'
import { Signboard } from './Deed'
import { Figure } from './Figure'

const ASK: Record<Menu, string> = { bap: '맛집', coffee: '카페' }

/** 데이터가 게임이 되는 길을 이 동네의 진짜 예로 보여 준다. */
export function DataStory({ region, menu, shops, models, week }: { region: Region; menu: Menu; shops: Shop[]; models: string[]; week: string }) {
  // 부른 AI와 부르지 않은 AI가 모두 있는 집이라야 값이 갈리는 까닭이 보인다.
  const told = shops.filter((s) => s.quotes.length > 0 && s.ais.length > 1 && s.ais.length < models.length)
  const shop = told.at(-1) ?? shops.at(-1)!
  const said = (m: string) =>
    shops
      .filter((s) => s !== shop && s.ais.includes(m))
      .slice(-2)
      .map((s) => s.sign)
  return (
    <section className={styles.band}>
      <div className={styles.inner}>
        <h2>땅값은 AI의 말에서 나옵니다</h2>
        <p className={styles.lead}>
          <a href={GENRANK} target="_blank" rel="noreferrer">
            GenRank.com
          </a>
          은 매주 AI 여섯 곳에 같은 질문을 하고 답을 모읍니다. 먹자판은 그 답에 나온 가게를 판에 올립니다. {weekText(week)} 측정에서 가져온 예입니다.
        </p>

        <div className={styles.flow}>
          <p className={styles.ask}>
            “{region.nick} {ASK[menu]} 추천해 줘”
          </p>
          <ul className={styles.answers}>
            {models.map((m) => {
              const called = shop.ais.includes(m)
              return (
                <li key={m} className={called ? styles.called : ''}>
                  <Figure kind={faceOf(m).can} />
                  <div>
                    <b>{faceOf(m).name}</b>
                    <span>
                      {called && <mark>{shop.sign}</mark>}
                      {said(m).map((s) => ` ${s}`)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className={styles.price}>
            <Signboard shop={shop} />
            <dl>
              <div>
                <dt>부른 AI {shop.ais.length}곳 × 2만원</dt>
                <dd>{won(shop.ais.length * 20_000)}</dd>
              </div>
              <div>
                <dt>4주 동안 불린 {shop.times}번 × 1천원</dt>
                <dd>{won(shop.times * 1_000)}</dd>
              </div>
              <div>
                <dt>땅값</dt>
                <dd>{won(shop.price)}</dd>
              </div>
            </dl>
            <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
              GenRank.com에서 {josa(shop.sign, '을/를')} 부른 답변 보기
            </a>
          </div>
        </div>
        <p className={styles.note}>
          한마디 카드의 문장도 AI 답변에서 그대로 가져옵니다. 컴퓨터 자리에 앉은 AI는 자기가 부른 집에만 돈을 겁니다. 땅값은 게임용으로 바꾼 값이고
          GenRank.com의 순위나 점수가 아닙니다.
        </p>
      </div>
    </section>
  )
}
