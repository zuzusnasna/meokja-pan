import type { CSSProperties } from 'react'
import { faceOf } from '@/lib/ais'
import type { Shop } from '@/lib/board/pool'
import { countOf, slipsOf } from '@/lib/board/slips'
import { josa, percent } from '@/lib/format'
import { CornerArt } from './Board'
import { tierStyle } from './Deed'
import { Figure } from './Figure'
import styles from './Shelf.module.css'
import { Sign } from './Sign'

/** 한 번 묻고 들은 답. shop이 비면 그 AI가 이 판의 집을 하나도 모른다 */
export interface Answer {
  /** 택시를 타고 온 집이면 비운다 */
  ai: string | null
  shop: number | null
  /** 통을 흔드는 중인지, 쪽지가 나왔는지 */
  step: 'shake' | 'open'
  /** 움직임의 빠르기. 1이 제 빠르기다 */
  pace: number
}

interface Props {
  title: string
  shops: Shop[]
  /** 이번 주에 질문을 받은 AI */
  models: string[]
  /** 고른 AI. 택시를 타고 고르는 중이면 비운다 */
  chosen: string | null
  /** AI마다 남의 가게에 설 확률(0~1). 주인 있는 가게가 생긴 뒤에만 준다 */
  risk?: Record<string, number>
  answer: Answer | null
  /** 쪽지에 찍는 도장 */
  seal?: 'sold' | 'regular' | null
  /** 지금은 고를 수 없으면 비운다 */
  onChoose?: (ai: string) => void
  onAsk?: () => void
  /** 앉아 있는 AI. 제 차례에 바로 열리도록 열린 모습을 미리 받아 둔다 */
  seated?: string[]
}

/** 판 한가운데의 AI 여섯. 하나를 고르고 물으면 통이 열리고, 그 AI가 실제로 댄 집 하나가 쪽지로 나온다. */
export function Shelf({ title, shops, models, chosen, risk, answer, seal = null, onChoose, onAsk, seated = [] }: Props) {
  return (
    <div className={styles.shelf} data-open={answer ? '' : undefined}>
      <p id="whom">{title}</p>
      <div role="radiogroup" aria-labelledby="whom" className={styles.cans}>
        {models.map((ai) => {
          const { short, can } = faceOf(ai)
          const empty = countOf(slipsOf(shops, ai)) === 0
          const danger = risk?.[ai] ?? 0
          return (
            <label key={ai} className={styles.can} data-ai={ai}>
              <input
                type="radio"
                name="ai"
                value={ai}
                form="start"
                className="sr"
                checked={ai === chosen}
                disabled={empty || !onChoose}
                aria-label={`${short}${empty ? ', 이 판에 아는 집이 없음' : risk ? `, 남의 가게에 설 확률 ${percent(danger, 1)}` : ''}`}
                onChange={() => onChoose?.(ai)}
                // 고른 통을 한 번 더 누르면 바로 묻는다
                onClick={() => ai === chosen && onAsk?.()}
              />
              <Figure kind={can} size={64} />
              <span>{short}</span>
              {risk && !empty && <i style={{ '--risk': danger } as CSSProperties} />}
            </label>
          )
        })}
      </div>
      {answer && <Opened key={`${answer.ai}-${answer.shop}`} answer={answer} seal={seal} shops={shops} spot={answer.ai ? models.indexOf(answer.ai) : 4} />}
      <div hidden>
        {[...new Set([...(chosen ? [chosen] : []), ...seated])].map((ai) => (
          <Figure key={ai} kind={faceOf(ai).can} pose="open" size={150} />
        ))}
      </div>
    </div>
  )
}

type OpenedProps = { answer: Answer; seal: 'sold' | 'regular' | null; shops: Shop[]; spot: number }

function Opened({ answer: { ai, shop, step, pace }, seal, shops, spot }: OpenedProps) {
  const from = { '--col': (spot % 3) - 1, '--row': Math.floor(spot / 3) - 1, '--pace': pace } as CSSProperties
  const face = ai === null ? null : faceOf(ai)
  const slips = ai === null ? null : slipsOf(shops, ai)
  return (
    <div className={styles.opened} data-step={step} style={from}>
      {face ? (
        <Figure kind={face.can} pose={step === 'open' ? 'open' : 'closed'} size={150} className={styles.big} />
      ) : (
        <span className={styles.taxi}>
          <CornerArt kind="taxi" />
        </span>
      )}
      {step === 'open' && (
        <div className={styles.slip} style={shop === null ? undefined : tierStyle(shops[shop]!)}>
          <small>{!face ? '택시로 온 집' : shop === null ? josa(face.short, '이/가') : `${face.short}의 답`}</small>
          {shop === null ? <b>아는 집이 없습니다</b> : <Sign text={shops[shop]!.sign} wide />}
          {shop !== null && (
            <span>{slips ? `${countOf(slips)}번 중 ${slips[shop]}번 댄 집` : `AI ${shops[shop]!.ais.length}곳이 ${shops[shop]!.times}번 부른 집`}</span>
          )}
          {seal && <em className={seal === 'regular' ? styles.regular : ''}>{seal === 'sold' ? '팔림' : '단골'}</em>}
        </div>
      )}
    </div>
  )
}
