import type { CSSProperties } from 'react'
import { centerOf } from './Board'
import { Figure, type FigureKind } from './Figure'
import styles from './Pieces.module.css'

export interface PieceView {
  kind: FigureKind
  at: number
  out: boolean
}

/** 한 칸에 여럿이 서면 뒷줄과 앞줄로 비켜 서고 조금씩 작아진다. [인원][순서] */
const STAND = [
  [[0, 0.002]],
  [
    [-0.032, -0.004],
    [0.032, 0.016],
  ],
  [
    [-0.036, -0.026],
    [0.036, -0.022],
    [0, 0.034],
  ],
  [
    [-0.036, -0.03],
    [0.034, -0.026],
    [-0.036, 0.034],
    [0.034, 0.038],
  ],
  [
    [-0.048, -0.028],
    [0, -0.032],
    [0.048, -0.028],
    [-0.026, 0.034],
    [0.026, 0.036],
  ],
  [
    [-0.048, -0.028],
    [0, -0.032],
    [0.048, -0.028],
    [-0.048, 0.034],
    [0, 0.038],
    [0.048, 0.034],
  ],
] as const
const SHRINK = [1, 0.92, 0.8, 0.76, 0.66, 0.62] as const

/** 판 위에 세워 둔 종이 말. 판이 기울어진 만큼 반대로 세운다. */
export function Pieces({ pieces, turn }: { pieces: PieceView[]; turn: number | null }) {
  return pieces.map((p, i) => {
    if (p.out) return null
    const { x, y } = centerOf(p.at)
    const crowd = pieces.flatMap((q, j) => (!q.out && q.at === p.at ? [j] : []))
    const [dx, dy] = STAND[crowd.length - 1]![crowd.indexOf(i)]!
    const style = { '--x': (x + dx).toFixed(4), '--y': (y + dy).toFixed(4), '--crowd': SHRINK[crowd.length - 1], zIndex: 10 + i } as CSSProperties
    return (
      <div key={i} className={`${styles.piece} ${i === turn ? styles.on : ''}`} style={style} aria-hidden="true" data-piece={i} data-at={p.at}>
        <div key={p.at} className={styles.hop}>
          <Figure kind={p.kind} className={styles.art} />
        </div>
      </div>
    )
  })
}
