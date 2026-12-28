import { faceOf } from '@/lib/ais'
import { leafOf, type ShopQuote } from '@/lib/board/pool'
import { questionPage } from '@/lib/links'
import { Figure } from './Figure'
import styles from './Quotes.module.css'

/** 질문마다 물은 것 */
export const ASKED: Record<string, string> = {
  'places-dining': '맛집',
  'places-dining-korean': '한식',
  'places-dining-western': '양식',
  'places-dining-chinese': '중식',
  'places-dining-japanese': '일식',
  'places-cafes': '카페',
}

/** AI가 이 집을 두고 한 말. 답변에서 그대로 옮기고, 그 답변이 실린 GenRank.com 쪽으로 잇는다. */
export function Quotes({ quotes }: { quotes: ShopQuote[] }) {
  if (quotes.length === 0) return <p className={styles.none}>AI가 이름만 부르고 설명은 하지 않은 집입니다.</p>
  return (
    <ul className={styles.quotes}>
      {quotes.map((q) => (
        <li key={q.ai}>
          <Figure kind={faceOf(q.ai).can} />
          <div>
            <p>“{q.text}”</p>
            <a href={questionPage(q.q)} target="_blank" rel="noreferrer">
              {faceOf(q.ai).name}, GenRank.com에서 {ASKED[leafOf(q.q)] ?? '맛집'} 답변 보기
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}
