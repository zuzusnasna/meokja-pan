import { faceOf } from '@/lib/ais'
import type { Shop } from '@/lib/board/pool'
import { josa } from '@/lib/format'
import { questionPage } from '@/lib/links'
import { Figure } from './Figure'
import styles from './SayCard.module.css'

/** 한마디 카드. AI 답변에서 그 가게를 소개한 문장이 적혀 있고, 뽑은 사람은 그 가게로 간다. */
export function SayCard({ shop, wait, onClose }: { shop: Shop; wait: boolean; onClose: () => void }) {
  const quote = shop.quotes[0]
  return (
    <div className={styles.veil} onClick={onClose}>
      <div className={styles.card} role="dialog" aria-label="한마디 카드">
        <div className={styles.back} aria-hidden="true">
          <i>“</i>
          <span>한마디</span>
        </div>
        <div className={styles.front}>
          {quote ? (
            <>
              <p className={styles.quote}>“{quote.text}”</p>
              <p className={styles.who}>
                <Figure kind={faceOf(quote.ai).can} />
                <a href={questionPage(quote.q)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                  {faceOf(quote.ai).name}의 답변에서
                </a>
              </p>
            </>
          ) : (
            <p className={styles.quote}>이 동네에서 자주 이름이 나오는 집입니다.</p>
          )}
          <button type="button" className={styles.go} data-go="card" autoFocus={wait} onClick={onClose}>
            {josa(shop.sign, '으로/로')} 간다
          </button>
        </div>
      </div>
    </div>
  )
}
