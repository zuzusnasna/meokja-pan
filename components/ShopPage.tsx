import Link from 'next/link'
import type { Menu, Shop } from '@/lib/board/pool'
import { josa, weekText, won } from '@/lib/format'
import { MAX_STAMPS, tollAt } from '@/lib/game/engine'
import { askPath, boardPath, kakaoMap, naverMap, shopPage, shopPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { modelsInOrder as models } from '@/lib/server/boards'
import { kindOf } from '@/lib/server/meta'
import { shopSchema } from '@/lib/server/schema'
import { whoText } from '@/lib/who'
import { BeenButton } from './BeenButton'
import { priceSum, Signboard } from './Deed'
import { Footer } from './Footer'
import { Logo } from './Header'
import { JsonLd } from './JsonLd'
import { Quotes } from './Quotes'
import styles from './ShopPage.module.css'
import { STREETS } from './Streets'
import { Tally } from './Tally'

interface Props {
  region: Region
  menu: Menu
  shop: Shop
  week: string
  /** 같은 판에 오르는 가게 */
  pool: Shop[]
}

/** 가게 한 곳. AI가 이 집을 몇 번 불렀고 뭐라고 했는지를 원문으로 가는 길과 함께 보여 준다. */
export function ShopPage({ region, menu, shop, week, pool }: Props) {
  const board = boardPath(region.slug, menu)
  const near = pool.filter((s) => s.tier === shop.tier && s.slug !== shop.slug).reverse()
  const key = decodeURIComponent(shopPath(region.slug, shop.slug).split('/').at(-1)!)
  return (
    <main className={styles.page}>
      <JsonLd data={shopSchema(region, menu, shop)} />
      <header className={styles.top}>
        <Logo small />
        <Link href={board}>{region.nick} 판으로</Link>
      </header>

      <article className={styles.paper}>
        <div className={styles.head}>
          <Signboard shop={shop} className={styles.sign} />
          <div>
            <h1>{shop.name}</h1>
            <p>
              {region.name} {menu === 'coffee' ? '카페' : kindOf(shop)}
            </p>
            {shop.fresh && <b>이번 주에 처음 나온 집</b>}
          </div>
        </div>
        <p className={styles.who}>{whoText(shop, models)}</p>

        <section>
          <Tally shop={shop} models={models} />
          <p className={styles.small}>
            최근 4주 동안{' '}
            <Link href={askPath(region.slug, menu)}>
              “{region.nick} {menu === 'coffee' ? '카페' : '맛집'} 추천해 줘”
            </Link>{' '}
            같은 질문에 한 답을 셌습니다.{' '}
            <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
              GenRank.com에서 이 가게가 나온 답변 보기
            </a>
          </p>
        </section>

        <section>
          <h2>AI가 이 집을 두고 한 말</h2>
          <Quotes quotes={shop.quotes} />
        </section>

        <div className={styles.go}>
          <Link href={`${board}?with=${encodeURIComponent(key)}`}>이 집이 나온 판에서 한 판</Link>
          <BeenButton region={region.slug} slug={shop.slug} sign={shop.sign} className={styles.been} />
          <a href={naverMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
            네이버 지도
          </a>
          <a href={kakaoMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
            카카오맵
          </a>
        </div>

        <section>
          <h2>놀이판에서는 {won(shop.price)}</h2>
          <p className={styles.sum}>
            땅값 = {priceSum(shop)}. 남이 서면 밥값 {won(tollAt(shop, 0))}을 받고, 단골 도장이 {MAX_STAMPS}개면 {won(tollAt(shop, MAX_STAMPS))}까지 오릅니다.
          </p>
          <p className={styles.small}>게임용 값입니다. 실제 음식값이나 맛의 순위가 아닙니다.</p>
        </section>

        {near.length > 0 && (
          <section>
            <h2>
              {region.nick} {STREETS[shop.tier]}의 다른 집
            </h2>
            <ul className={styles.near}>
              {near.map((s) => (
                <li key={s.slug}>
                  <Link href={shopPath(region.slug, s.slug)} prefetch={false} aria-label={`${s.name}, AI가 ${s.times}번 부른 집`}>
                    <Signboard shop={s} />
                  </Link>
                </li>
              ))}
            </ul>
            <p>
              <Link href={`${board}#streets`} className={styles.all}>
                {region.nick} 판에 오른 {pool.length}곳 모두 보기
              </Link>
            </p>
          </section>
        )}

        <p className={styles.note}>
          <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
            출처: GenRank.com
          </a>
          , {weekText(week)} 측정. AI가 한 말을 그대로 옮긴 것이라 틀릴 수 있습니다. {josa('문을 여는지', '은/는')} 지도에서 확인하세요. 가게와 제휴하지
          않았습니다.
        </p>
      </article>
      <Footer week={week} region={region.slug} menu={menu} />
    </main>
  )
}
