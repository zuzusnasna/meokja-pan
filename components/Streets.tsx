import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { weekText } from '@/lib/format'
import { printPath, questionPage, shopPage, shopPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { BeenButton } from './BeenButton'
import { Callers, Signboard } from './Deed'
import { Stamps } from './Stamps'
import styles from './Streets.module.css'

export const STREETS = ['노랑 골목', '초록 골목', '파랑 골목', '빨강 골목'] as const

function about(shops: Shop[], models: number): string {
  const ais = shops.map((s) => s.ais.length)
  const [lo, hi] = [Math.min(...ais), Math.max(...ais)]
  if (hi === 1) return 'AI 한 곳만 부른 집입니다.'
  if (lo === models) return `AI ${models}곳이 모두 부른 집입니다.`
  return lo === hi ? `AI ${lo}곳이 부른 집입니다.` : `AI ${lo}~${hi}곳이 부른 집입니다.`
}

/** 이 동네 판에 오를 수 있는 가게 전부. 판의 네 변처럼 네 골목으로 늘어놓는다. */
export function Streets({ region, menu, shops, models, week }: { region: Region; menu: Menu; shops: Shop[]; models: string[]; week: string }) {
  return (
    <section id="streets" className={styles.band}>
      <div className={styles.inner}>
        <h2>
          이번 주 {region.nick} 판에 오른 {menu === 'bap' ? '가게' : '카페'} {shops.length}곳
        </h2>
        <p className={styles.lead}>
          판을 깔 때마다 골목마다 세 집씩 나옵니다. 간판을 누르면 AI가 그 집을 몇 번 불렀는지 볼 수 있습니다. {weekText(week)}에 GenRank.com이 모은 답변
          기준입니다. 종이로 뽑아서 하려면 <Link href={printPath(region.slug, menu)}>인쇄판</Link>을 쓰세요.
        </p>
        <Stamps region={{ slug: region.slug, nick: region.nick }} shops={shops} />
      </div>
      {([3, 2, 1, 0] as const).map((tier) => {
        const street = shops.filter((s) => s.tier === tier).reverse()
        if (street.length === 0) return null
        return (
          <section key={tier} className={styles.street} aria-label={STREETS[tier]}>
            <header>
              <h3>{STREETS[tier]}</h3>
              <p>{about(street, models.length)}</p>
            </header>
            <ul>
              {street.map((s) => (
                <li key={s.slug}>
                  <Link href={shopPath(region.slug, s.slug)} prefetch={false} aria-label={`${s.name}, AI가 ${s.times}번 부른 집`}>
                    <Signboard shop={s} />
                  </Link>
                  <div className={styles.said}>
                    <Callers shop={s} models={models} />
                    {s.times}번
                  </div>
                  {s.fresh && <b>이번 주에 처음 불린 집</b>}
                  {s.quotes[0] && (
                    <p>
                      “{s.quotes[0].text}”{' '}
                      <cite>
                        <a href={questionPage(s.quotes[0].q)} target="_blank" rel="noreferrer">
                          {faceOf(s.quotes[0].ai).short}의 답변
                        </a>
                      </cite>
                    </p>
                  )}
                  <div className={styles.foot}>
                    <BeenButton region={region.slug} slug={s.slug} sign={s.sign} />
                    <a href={shopPage(s.slug)} target="_blank" rel="noreferrer" aria-label={`${s.name}, GenRank.com에서 보기`}>
                      GenRank.com
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <p className={styles.note}>AI가 답변에서 부른 이름입니다. 맛이나 품질 순위가 아니고, 가게와 제휴하지 않았습니다. AI의 말은 틀릴 수 있습니다.</p>
    </section>
  )
}
