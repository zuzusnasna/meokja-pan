import Link from 'next/link'
import { useEffect, type ReactNode, type RefObject } from 'react'
import type { Shop } from '@/lib/board/pool'
import { keyOf, load, save } from '@/lib/store'
import { Signboard } from './Deed'
import styles from './Guide.module.css'
import { Die, PledgeSlip } from './HowTo'
import { Close } from './icons'
import { Bill } from './Things'

type Sheet = RefObject<HTMLDialogElement | null>

export const openGuide = (sheet: Sheet) => {
  sheet.current?.showModal()
  sheet.current?.focus()
}

/** 처음 온 사람에게는 스크립트를 다 받기 전에 펼친다. 기다리는 동안 읽고, 닫는 것도 브라우저가 한다. */
const FIRST_VISIT = `try{let s=localStorage,d=document.getElementById('guide');s['${keyOf('guide')}']||s['${keyOf('game')}']||(d.showModal(),d.focus(),s['${keyOf('guide')}']='true')}catch{}`

/** 놀이 설명서. 처음 오면 한 번 저절로 펼쳐지고, 그 뒤로는 '노는 법'을 눌러 연다. */
export function Guide({ ref, shop }: { ref: Sheet; shop: Shop }) {
  // 다른 쪽을 먼저 보고 건너오면 위의 글은 돌지 않는다
  useEffect(() => {
    if (load('guide') || load('game')) return
    save('guide', true)
    openGuide(ref)
  }, [ref])

  return (
    <>
      <dialog
        ref={ref}
        id="guide"
        className={styles.sheet}
        tabIndex={-1}
        aria-labelledby="guide-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        suppressHydrationWarning
      >
        <form method="dialog" className={styles.paper}>
          <button className={styles.close} aria-label="닫기">
            <Close />
          </button>
          <h2 id="guide-title">
            한 판에 두 가지가 정해집니다. <br />
            어디로 갈지, 누가 쏠지.
          </h2>
          <ol>
            <Step art={<Die />} title="굴려서 동네를 돕니다">
              휴대폰 하나를 돌려 가며 합니다. 빈자리에는 AI가 앉습니다.
            </Step>
            <Step
              art={
                <div className={styles.sign}>
                  <Signboard shop={shop} seal="sold" />
                </div>
              }
              title="마음에 드는 집을 삽니다"
            >
              모두 AI가 추천한 집입니다. 여러 AI가 부른 집일수록 비쌉니다.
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
              8라운드가 끝나면 남은 돈과 땅값을 더해 등수를 매깁니다.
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
      <script dangerouslySetInnerHTML={{ __html: FIRST_VISIT }} />
    </>
  )
}

const Step = ({ art, title, children }: { art: ReactNode; title: string; children: ReactNode }) => (
  <li>
    <div className={styles.art}>{art}</div>
    <h3>{title}</h3>
    <p>{children}</p>
  </li>
)
