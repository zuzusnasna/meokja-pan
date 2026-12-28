import type { ReactNode, RefObject } from 'react'
import { faceOf } from '@/lib/ais'
import { josa } from '@/lib/format'
import { HUMANS, NAME_MAX } from '@/lib/game/table'
import { Figure } from './Figure'
import { Again, Down } from './icons'
import styles from './Setup.module.css'

interface Props {
  ref: RefObject<HTMLFormElement | null>
  /** 빈자리에 앉을 AI */
  rivals: string[]
  names: string[]
  count: number
  deal: number
  /** 전에 두다 만 판이나 지난번에 둔 동네로 가는 길 */
  back: { href: string; text: string; unfinished: boolean } | null
  /** 오늘의 AI 대국에서 1등한 AI와 쏘는 AI */
  match: { winner: string; payer: string }
  onName: (seat: number, name: string) => void
  onCount: (count: number) => void
  onDeal: (deal: number) => void
  onStart: (form: FormData) => void
  /** 굴리는 단추 바로 아래에 적는 출처와 알림 */
  children: ReactNode
}

const COUNTS = ['혼자', '둘', '셋', '넷']

/** 첫 화면의 단추들. 아무것도 고르지 않고 주사위만 눌러도 시작된다. */
export function Setup({ ref, rivals, names, count, deal, back, match, onName, onCount, onDeal, onStart, children }: Props) {
  return (
    <form
      ref={ref}
      className={styles.setup}
      autoComplete="off"
      // 스크립트가 켜지기 전에 누른 주사위는 React가 기억했다가 action으로 넘긴다
      action={onStart}
      onSubmit={(e) => {
        e.preventDefault()
        onStart(new FormData(e.currentTarget))
      }}
    >
      {back && (
        <a className={styles.back} href={back.href}>
          {back.text}
        </a>
      )}
      <fieldset className={styles.count}>
        <legend>몇이서 먹나요?</legend>
        {COUNTS.map((label, i) => (
          <label key={label} className={count === i + 1 ? styles.on : ''}>
            <input type="radio" name="count" value={i + 1} className="sr" checked={count === i + 1} onChange={() => onCount(i + 1)} />
            {label}
          </label>
        ))}
      </fieldset>
      <div className={styles.buttons}>
        <button type="submit" className={styles.go} data-go="start">
          주사위 굴리기
        </button>
        <button type="button" className={styles.redeal} onClick={() => onDeal(deal + 1)}>
          <Again />
          다른 가게로
        </button>
      </div>
      <a className={styles.match} href="#match">
        <Figure kind={faceOf(match.winner).can} />
        <Figure kind={faceOf(match.payer).can} className={styles.fallen} />
        <span>오늘의 AI 대국, </span>
        <b>{josa(faceOf(match.payer).short, '이/가')} 쏩니다</b>
        <Down />
      </a>
      {children}
      <ul className={styles.seats} aria-label="앉을 자리">
        {HUMANS.map((h, i) => {
          const ai = rivals[i - count]
          return (
            <li key={h.piece} className={ai ? styles.ai : ''}>
              <Figure kind={ai ? faceOf(ai).can : h.piece} />
              {ai ? (
                <span>{faceOf(ai).short}</span>
              ) : (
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
              )}
            </li>
          )
        })}
      </ul>
      <p className={styles.note}>
        {count < 4 ? '빈자리에는 AI가 앉습니다. AI는 자기가 추천한 집에만 돈을 겁니다.' : '휴대폰 하나를 돌려 가며 굴립니다. 이름은 바꿀 수 있습니다.'}
      </p>
      {back?.unfinished && <p className={styles.note}>여기서 새로 굴리면 전에 두던 판은 사라집니다.</p>}
      <noscript>
        <p className={styles.note}>게임은 자바스크립트를 켜야 할 수 있습니다. 아래 땅값표와 인쇄판은 그대로 볼 수 있습니다.</p>
      </noscript>
    </form>
  )
}
