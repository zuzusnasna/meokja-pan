import { faceOf } from '@/lib/ais'
import { HUMANS, NAME_MAX } from '@/lib/game/table'
import { resumePath } from '@/lib/links'
import type { SavedGame } from '@/lib/store'
import { Figure } from './Figure'
import { Again } from './icons'
import styles from './Setup.module.css'

interface Props {
  /** 빈자리에 앉을 AI */
  rivals: string[]
  names: string[]
  count: number
  deal: number
  /** 전에 두다 만 판 */
  other: SavedGame | null
  onName: (seat: number, name: string) => void
  onCount: (count: number) => void
  onDeal: (deal: number) => void
  onGuide: () => void
  onStart: (form: FormData) => void
}

const COUNTS = ['혼자', '둘', '셋', '넷']

export function Setup({ rivals, names, count, deal, other, onName, onCount, onDeal, onGuide, onStart }: Props) {
  return (
    <form
      className={styles.setup}
      autoComplete="off"
      // 스크립트가 켜지기 전에 누른 판 벌이기는 React가 기억했다가 action으로 넘긴다
      action={onStart}
      onSubmit={(e) => {
        e.preventDefault()
        onStart(new FormData(e.currentTarget))
      }}
    >
      <fieldset className={styles.count}>
        <legend>몇이서 먹나요?</legend>
        {COUNTS.map((label, i) => (
          <label key={label} className={count === i + 1 ? styles.on : ''}>
            <input type="radio" name="count" value={i + 1} className="sr" checked={count === i + 1} onChange={() => onCount(i + 1)} />
            {label}
          </label>
        ))}
      </fieldset>
      <ul className={styles.seats}>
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
      <div className={styles.buttons}>
        <button type="submit" className={styles.go} data-go="start">
          판 벌이기
        </button>
        <button type="button" className={styles.redeal} onClick={() => onDeal(deal + 1)}>
          <Again />
          다른 가게로
        </button>
      </div>
      <button type="button" className={styles.guide} onClick={onGuide}>
        노는 법
      </button>
      {count < 4 && <p className={styles.note}>빈자리에는 AI가 앉습니다. AI는 자기가 추천한 집에만 돈을 겁니다.</p>}
      {other && (
        <p className={styles.note}>
          전에 두던 판이 있습니다. <a href={resumePath(other.region, other.menu)}>{other.nick} 판 이어서 하기</a>. 여기서 새로 벌이면 사라집니다.
        </p>
      )}
      <noscript>
        <p className={styles.note}>게임은 자바스크립트를 켜야 할 수 있습니다. 아래 땅값표와 인쇄판은 그대로 볼 수 있습니다.</p>
      </noscript>
    </form>
  )
}
