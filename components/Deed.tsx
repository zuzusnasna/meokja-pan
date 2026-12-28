import type { CSSProperties } from 'react'
import { faceOf } from '@/lib/ais'
import type { Shop } from '@/lib/board/pool'
import { won } from '@/lib/format'
import { questionPage } from '@/lib/links'
import { TIERS } from './Board'
import styles from './Deed.module.css'
import { Figure } from './Figure'
import { Sign } from './Sign'

export const tierStyle = (shop: Shop) => ({ '--c': `var(--${TIERS[shop.tier]})`, '--on': shop.tier === 0 ? 'var(--ink)' : '#fff' }) as CSSProperties

/** 가게 간판. 판의 칸과 같은 모양을 크게 그린 것이다. */
export function Signboard({ shop, value, seal, className = '' }: { shop: Shop; value?: string; seal?: 'sold' | 'regular' | null; className?: string }) {
  return (
    <div className={`${styles.sign} ${className}`} style={tierStyle(shop)}>
      <span className={styles.awning} />
      <Sign text={shop.sign} />
      <span className={styles.value}>{value ?? won(shop.price)}</span>
      {seal && <b className={`${styles.seal} ${seal === 'regular' ? styles.regular : ''}`}>{seal === 'sold' ? '팔림' : '단골'}</b>}
    </div>
  )
}

/** 이 집을 부른 AI는 색깔 통조림, 부르지 않은 AI는 빈 통으로 보여 준다. */
export function Callers({ shop, models }: { shop: Shop; models: string[] }) {
  const said = models.filter((m) => shop.ais.includes(m))
  return (
    <span className={styles.callers} role="img" aria-label={`이 집을 부른 AI: ${said.map((m) => faceOf(m).name).join(', ')}`}>
      {models.map((m) => (
        <Figure key={m} kind={faceOf(m).can} className={shop.ais.includes(m) ? '' : styles.silent} />
      ))}
    </span>
  )
}

export const priceSum = (shop: Shop) => `AI ${shop.ais.length}곳 × 2만 + ${shop.times}번 × 1천`

/** 아래 판에 펼치는 작은 땅문서 */
export function DeedCard({
  shop,
  models,
  value,
  seal,
  onOpen,
}: {
  shop: Shop
  models: string[]
  value?: string
  seal?: 'sold' | 'regular' | null
  onOpen: () => void
}) {
  const quote = shop.quotes[0]
  return (
    <div className={styles.deed} data-deed={shop.slug}>
      <div className={styles.front}>
        <Signboard shop={shop} value={value} seal={seal} />
        <button type="button" className={styles.tap} tabIndex={-1} aria-hidden="true" onClick={onOpen} />
      </div>
      <div className={styles.side}>
        <div className={styles.callerRow}>
          <Callers shop={shop} models={models} />
          <span>
            {shop.asked * models.length}번 물어 {shop.times}번 나온 집
          </span>
        </div>
        {quote ? (
          <blockquote className={styles.quote}>
            “{quote.text}”{' '}
            <cite>
              <a href={questionPage(quote.q)} target="_blank" rel="noreferrer">
                {faceOf(quote.ai).short}의 답변
              </a>
            </cite>
          </blockquote>
        ) : (
          <p className={styles.noQuote}>이름만 부르고 설명은 하지 않은 집입니다.</p>
        )}
        <button type="button" className={styles.more} onClick={onOpen}>
          땅문서 자세히
        </button>
      </div>
    </div>
  )
}
