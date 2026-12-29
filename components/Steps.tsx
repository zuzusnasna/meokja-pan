import type { Shop } from '@/lib/board/pool'
import { Signboard } from './Deed'
import { Figure } from './Figure'
import { PledgeSlip } from './PledgeSlip'
import styles from './Steps.module.css'

/** 처음 온 사람에게 한 판의 흐름을 그림 세 장으로 보여 준다. 판을 가리지 않고 첫 화면 안에 놓인다. */
export function Steps({ shop, onMore, className = '' }: { shop: Shop; onMore: () => void; className?: string }) {
  return (
    <section className={`${styles.steps} ${className}`} aria-label="한 판의 흐름">
      <ol>
        <li>
          <span className={styles.can}>
            <Figure kind="tuna" pose="open" size={76} />
          </span>
          <b>물어서 간다</b>
        </li>
        <li>
          <div className={styles.sign}>
            <Signboard shop={shop} seal="sold" />
          </div>
          <b>빈 가게를 산다</b>
        </li>
        <li>
          <div className={styles.slip}>
            <PledgeSlip />
          </div>
          <b>꼴찌가 쏜다</b>
        </li>
      </ol>
      <button type="button" onClick={onMore}>
        노는 법 자세히
      </button>
    </section>
  )
}
