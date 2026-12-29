import Link from 'next/link'
import type { ReactNode, RefObject } from 'react'
import type { Shop } from '@/lib/board/pool'
import { Signboard } from './Deed'
import styles from './Guide.module.css'
import { Figure } from './Figure'
import { Close } from './icons'
import { PledgeSlip } from './PledgeSlip'
import { Bill } from './Things'

type Sheet = RefObject<HTMLDialogElement | null>

export const openGuide = (sheet: Sheet) => {
  sheet.current?.showModal()
  sheet.current?.focus()
}

/** 놀이 설명서. 저절로 열리지 않고 '노는 법'을 눌렀을 때만 펼친다. */
export function Guide({ ref, shop }: { ref: Sheet; shop: Shop }) {
  return (
    <dialog
      ref={ref}
      id="guide"
      className={styles.sheet}
      tabIndex={-1}
      aria-labelledby="guide-title"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <form method="dialog" className={styles.paper}>
        <button className={styles.close} aria-label="닫기">
          <Close />
        </button>
        <h2 id="guide-title">
          한 판에 두{'\u00a0'}가지가 정해집니다. <br />
          누가 쏠지, 어디로 갈지.
        </h2>
        <ol>
          <Step art={<Figure kind="tuna" pose="open" size={76} />} title="AI 하나를 골라 묻습니다">
            그 AI가 4주 동안 댄 집 가운데 하나가 나오고, 말이 그 집으로 갑니다. 자주 댄 집일수록 잘 나옵니다.
          </Step>
          <Step
            art={
              <div className={styles.sign}>
                <Signboard shop={shop} seal="sold" />
              </div>
            }
            title="빈집이면 살 수 있습니다"
          >
            여러 AI가 자주 부른 집일수록 비쌉니다.
          </Step>
          <Step
            art={
              <div className={styles.bills}>
                <Bill value={10_000} />
                <Bill value={5_000} />
              </div>
            }
            title="남의 집에서는 밥값을 냅니다"
          >
            남이 산 집을 덜 대는 AI에게 물어 피합니다. 8라운드가 끝나면 남은 돈과 땅값을 더합니다.
          </Step>
          <Step
            art={
              <div className={styles.slip}>
                <PledgeSlip />
              </div>
            }
            title="1등이 고르고, 꼴찌가 쏩니다"
          >
            1등은 산 집 가운데 한 곳을 고르고, 꼴찌는 각서에 지장을 찍습니다.
          </Step>
        </ol>
        <div className={styles.foot}>
          <button>알겠어요</button>
          <Link href="/rules">규칙 자세히 보기</Link>
        </div>
      </form>
    </dialog>
  )
}

const Step = ({ art, title, children }: { art: ReactNode; title: string; children: ReactNode }) => (
  <li>
    <div className={styles.art}>{art}</div>
    <h3>{title}</h3>
    <p>{children}</p>
  </li>
)
