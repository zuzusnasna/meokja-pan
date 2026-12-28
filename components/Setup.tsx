import type { Board } from '@/lib/board/deal'
import { faceOf } from '@/lib/ais'
import { pickOpponents } from '@/lib/game/ai'
import { HUMANS, NAME_MAX } from '@/lib/game/table'
import { boardPath } from '@/lib/links'
import type { SavedGame } from '@/lib/store'
import { Figure } from './Figure'
import { Again } from './icons'
import styles from './Setup.module.css'

interface Props {
  board: Board
  names: string[]
  count: number
  deal: number
  /** 다른 동네에서 두다 만 판 */
  other: SavedGame | null
  onNames: (names: string[]) => void
  onCount: (count: number) => void
  onDeal: (deal: number) => void
  onStart: () => void
}

const COUNTS = ['혼자', '둘', '셋', '넷']

export function Setup({ board, names, count, deal, other, onNames, onCount, onDeal, onStart }: Props) {
  const rivals = pickOpponents(board, 4 - count, 0)
  return (
    <form
      className={styles.setup}
      onSubmit={(e) => {
        e.preventDefault()
        onStart()
      }}
    >
      <fieldset className={styles.count}>
        <legend>몇이서 먹나요?</legend>
        {COUNTS.map((label, i) => (
          <label key={label} className={count === i + 1 ? styles.on : ''}>
            <input type="radio" name="count" className="sr" checked={count === i + 1} onChange={() => onCount(i + 1)} />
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
                  aria-label={`${i + 1}번째 사람 이름`}
                  value={names[i] ?? ''}
                  placeholder={h.name}
                  maxLength={NAME_MAX}
                  autoComplete="off"
                  enterKeyHint="done"
                  onChange={(e) => onNames(names.map((n, j) => (j === i ? e.target.value : n)))}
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
      {count < 4 && <p className={styles.note}>빈자리에는 AI가 앉습니다. AI는 자기가 추천한 집에만 돈을 겁니다.</p>}
      {other && (
        <p className={styles.note}>
          <a href={boardPath(other.region, other.menu)}>{other.nick}에서 두던 판</a>이 남아 있습니다. 여기서 새로 벌이면 사라집니다.
        </p>
      )}
      <noscript>
        <p className={styles.note}>게임은 자바스크립트를 켜야 할 수 있습니다. 아래 땅값표와 인쇄판은 그대로 볼 수 있습니다.</p>
      </noscript>
    </form>
  )
}
