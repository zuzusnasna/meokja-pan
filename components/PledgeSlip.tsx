import { fingerprint } from '@/lib/fingerprint'
import styles from './PledgeSlip.module.css'

/** 지장을 찍은 각서 그림 */
export const PledgeSlip = () => (
  <div className={styles.pledge}>
    <b>각 서</b>
    <i />
    <i />
    <i />
    <svg viewBox="0 0 100 124" aria-hidden="true">
      {fingerprint('먹자판').map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  </div>
)
