import type { CSSProperties } from 'react'
import { centerOf } from './Board'
import { Figure, type FigureKind } from './Figure'
import styles from './Pieces.module.css'

export interface PieceView {
  kind: FigureKind
  at: number
  out: boolean
}

/** 말의 발이 놓이는 자리. 칸 한가운데에서 잰다. 한 칸에 여럿이 서면 뒷줄과 앞줄로 비켜 서고 조금씩 작아진다. [인원][순서] */
const STAND = [
  [[0, 0.07]],
  [
    [-0.042, 0.052],
    [0.042, 0.074],
  ],
  [
    [-0.046, 0.034],
    [0.046, 0.038],
    [0, 0.08],
  ],
  [
    [-0.046, 0.026],
    [0.044, 0.03],
    [-0.046, 0.076],
    [0.044, 0.08],
  ],
  [
    [-0.058, 0.026],
    [0, 0.02],
    [0.058, 0.026],
    [-0.034, 0.076],
    [0.034, 0.08],
  ],
  [
    [-0.058, 0.026],
    [0, 0.02],
    [0.058, 0.026],
    [-0.058, 0.076],
    [0, 0.08],
    [0.058, 0.076],
  ],
] as const
const SHRINK = [1, 0.92, 0.84, 0.8, 0.7, 0.66] as const

/** 판 위에 세워 둔 말 */
export function Pieces({ pieces, turn }: { pieces: PieceView[]; turn: number | null }) {
  return pieces.map((p, i) => {
    if (p.out) return null
    const { x, y } = centerOf(p.at)
    const crowd = pieces.flatMap((q, j) => (!q.out && q.at === p.at ? [j] : []))
    const place = crowd.indexOf(i)
    const [dx, dy] = STAND[crowd.length - 1]![place]!
    const style = { '--x': (x + dx).toFixed(4), '--y': (y + dy).toFixed(4), '--crowd': SHRINK[crowd.length - 1], zIndex: 10 + place } as CSSProperties
    return (
      <div key={i} className={`${styles.piece} ${i === turn ? styles.on : ''}`} style={style} aria-hidden="true" data-piece={i} data-at={p.at}>
        <Figure key={p.at} kind={p.kind} size={64} />
      </div>
    )
  })
}
