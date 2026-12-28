import type { Shop } from '@/lib/board/pool'
import { fingerprint } from '@/lib/fingerprint'
import { Signboard } from './Deed'
import styles from './HowTo.module.css'
import { Bill } from './Things'

/** 멈춰 있는 주사위 그림. 판 위에서 굴러가는 것과 같은 모양이다. */
const Die = () => (
  <svg viewBox="0 0 120 120" className={styles.die} aria-hidden="true">
    <path d="M30 78L62 112L112 100L96 66Z" fill="rgb(43 29 20 / .25)" />
    <path
      d="M20 34Q18 27 25 25L66 13Q73 11 76 18L92 62Q94 68 92 73L88 88Q86 94 80 96L44 107Q37 109 34 103L18 62Q16 57 17 51Z"
      fill="#efe2bf"
      stroke="#2b1d14"
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <path d="M26 33L68 20L85 63L42 77Z" fill="#fffef6" />
    <path d="M42 84L86 70L82 90L40 102Z" fill="#cfba88" />
    <g fill="#2b1d14">
      <ellipse cx={39} cy={40} rx={5} ry={5.6} />
      <ellipse cx={64} cy={32} rx={5} ry={5.6} />
      <ellipse cx={55.5} cy={48.5} rx={5} ry={5.6} />
      <ellipse cx={47} cy={64} rx={5} ry={5.6} />
      <ellipse cx={72} cy={56} rx={5} ry={5.6} />
      <ellipse cx={52} cy={91} rx={4.5} ry={3} transform="rotate(-17 52 91)" />
      <ellipse cx={73} cy={84} rx={4.5} ry={3} transform="rotate(-17 73 84)" />
    </g>
  </svg>
)

export function HowTo({ shop }: { shop: Shop }) {
  return (
    <section className={styles.band}>
      <div className={styles.inner}>
        <h2>
          한 판에 두 가지가 정해집니다. <br />
          어디로 갈지, 누가 쏠지.
        </h2>
        <ol>
          <li>
            <div className={styles.art}>
              <Die />
            </div>
            <h3>굴려서 동네를 돕니다</h3>
            <p>휴대폰 하나를 돌려 가며 네 자리까지 앉습니다. 혼자면 나머지는 AI가 앉습니다.</p>
          </li>
          <li>
            <div className={styles.art}>
              <Signboard shop={shop} seal="sold" />
            </div>
            <h3>마음에 드는 집을 삽니다</h3>
            <p>판에 오른 가게는 모두 AI가 답변에서 부른 진짜 가게입니다. 여럿이 부른 집일수록 비쌉니다.</p>
          </li>
          <li>
            <div className={styles.art}>
              <Bill value={10_000} />
              <Bill value={5_000} />
            </div>
            <h3>남의 집에서는 밥값을 냅니다</h3>
            <p>내 가게에 또 들르면 단골 도장이 찍히고 밥값이 오릅니다. 8라운드가 끝나면 재산을 셉니다.</p>
          </li>
          <li>
            <div className={styles.art}>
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
            </div>
            <h3>1등이 고르고, 꼴찌가 지장을 찍습니다</h3>
            <p>1등은 자기 가게 가운데 오늘 갈 집을 고릅니다. 각서를 단체방에 보내고 지도를 켜고 나가면 됩니다.</p>
          </li>
        </ol>
      </div>
    </section>
  )
}
