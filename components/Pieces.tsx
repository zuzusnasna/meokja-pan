import type { CSSProperties } from 'react'
import { centerOf } from './Board'
import { Figure, type FigureKind } from './Figure'
import styles from './Pieces.module.css'

export interface PieceView {
  kind: FigureKind
  at: number
  out: boolean
}

/** 한 칸에 여럿이 서면 자리 번호대로 비켜 선다. */
const NUDGE = [[-0.034, -0.012], [0.034, -0.004], [-0.02, 0.028], [0.044, 0.034]] as const

/** 판 위에 세워 둔 종이 말. 판이 기울어진 만큼 반대로 세운다. */
export function Pieces({ pieces, turn }: { pieces: PieceView[]; turn: number | null }) {
  return pieces.map((p, i) => {
    if (p.out) return null
    const { x, y } = centerOf(p.at)
    const alone = pieces.filter((q) => !q.out && q.at === p.at).length === 1
    const [dx, dy] = alone ? [0, 0.012] : NUDGE[i]!
    const style = { '--x': (x + dx).toFixed(4), '--y': (y + dy).toFixed(4), zIndex: 10 + i } as CSSProperties
    return (
      <div key={i} className={`${styles.piece} ${i === turn ? styles.on : ''}`} style={style} aria-hidden="true" data-piece={i} data-at={p.at}>
        <div key={p.at} className={styles.hop}>
          <Figure kind={p.kind} className={styles.art} />
        </div>
      </div>
    )
  })
}
