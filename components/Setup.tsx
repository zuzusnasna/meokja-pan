import type { ReactNode, RefObject } from 'react'
import { faceOf } from '@/lib/ais'
import { josa } from '@/lib/format'
import { HUMANS, NAME_MAX } from '@/lib/game/table'
import { Figure } from './Figure'
import { Again } from './icons'
import styles from './Setup.module.css'

interface Props {
  ref: RefObject<HTMLFormElement | null>
  /** 판 가운데에서 고른 AI */
  chosen: string
  /** 빈자리에 앉을 AI */
  rivals: string[]
  names: string[]
  count: number
  deal: number
  /** 지난번에 쏜 사람. 이번에도 앉으면 맨 먼저 묻는다 */
  first: string | null
  /** 이번 달에 누가 몇 번 쐈는지. 적은 것이 없으면 비운다 */
  ledger: string | null
  /** 전에 두다 만 판이 있는지 */
  unfinished: boolean
  onName: (seat: number, name: string) => void
  onCount: (count: number) => void
  onDeal: (deal: number) => void
  onStart: (form: FormData) => void
  /** 묻는 단추 바로 아래에 적는 출처와 알림 */
  children: ReactNode
}

const COUNTS = ['혼자', '둘', '셋', '넷']

/** 첫 화면의 단추들. 아무것도 고르지 않고 묻기만 눌러도 시작된다. 판 가운데의 AI도 이 양식(start)에 든다. */
export function Setup({ ref, chosen, rivals, names, count, deal, first, ledger, unfinished, onName, onCount, onDeal, onStart, children }: Props) {
  return (
    <form
      ref={ref}
      id="start"
      className={styles.setup}
      autoComplete="off"
      // 스크립트가 켜지기 전에 누른 것은 React가 기억했다가 action으로 넘긴다
      action={onStart}
      onSubmit={(e) => {
        e.preventDefault()
        onStart(new FormData(e.currentTarget))
      }}
    >
      <fieldset className={styles.count}>
        <legend>몇이서 먹나요?</legend>
        {COUNTS.map((label, i) => (
          <label key={label}>
            <input type="radio" name="count" value={i + 1} className="sr" checked={count === i + 1} onChange={() => onCount(i + 1)} />
            {label}
          </label>
        ))}
      </fieldset>
      <div className={styles.buttons}>
        <button type="submit" className={styles.go} data-go="start">
          {faceOf(chosen).short}에게 묻기
        </button>
        <button type="button" className={styles.redeal} onClick={() => onDeal(deal + 1)}>
          <Again />
          다른 가게로
        </button>
      </div>
      {children}
      <ul className={styles.seats} aria-label="앉을 자리">
        {HUMANS.map((h, i) => {
          const ai = rivals[i - count]
          return (
            <li key={h.piece}>
              {ai ? (
                <>
                  <Figure kind={faceOf(ai).can} size={92} />
                  <span>{faceOf(ai).short}</span>
                </>
              ) : (
                <label>
                  <Figure kind={h.piece} size={92} />
                  <input
                    name="name"
                    aria-label={`${i + 1}번째 사람 이름`}
                    value={names[i] ?? ''}
                    placeholder={h.name}
                    maxLength={NAME_MAX}
                    autoComplete="off"
                    enterKeyHint="done"
                    onChange={(e) => onName(i, e.target.value)}
                  />
                </label>
              )}
            </li>
          )
        })}
      </ul>
      <p className={styles.note}>
        {first && `지난번에 쏜 ${josa(first, '이/가')} 맨 먼저 묻습니다. `}
        {ledger ??
          (count === 1
            ? '빈자리에는 AI가 앉아 자기가 댄 집만 삽니다.'
            : count < 4
              ? '빈자리에는 AI가 앉습니다. 사람 이름은 눌러서 바꿉니다.'
              : '휴대폰 하나를 돌려 가며 묻습니다. 이름은 눌러서 바꿉니다.')}
        {unfinished && ' 여기서 새로 시작하면 전에 두던 판은 사라집니다.'}
      </p>
      <noscript>
        <p className={styles.note}>게임은 자바스크립트를 켜야 할 수 있습니다. 아래 땅값표와 인쇄판은 그대로 볼 수 있습니다.</p>
      </noscript>
    </form>
  )
}
