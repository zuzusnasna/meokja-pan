import type { CSSProperties, ReactNode } from 'react'
import { LAYOUT, type Corner } from '@/lib/board/deal'
import type { Shop } from '@/lib/board/pool'
import { won } from '@/lib/format'
import styles from './Board.module.css'
import { Figure, type FigureKind } from './Figure'
import { Sign } from './Sign'

export const TIERS = ['yellow', 'green', 'blue', 'red'] as const

/** 칸 번호 → 6×6 격자의 줄과 칸. 오른쪽 아래에서 시계 방향으로 돈다. */
export function gridOf(cell: number): [row: number, col: number] {
  const step = cell % 5
  return (
    [
      [6, 6 - step],
      [6 - step, 1],
      [1, 1 + step],
      [1 + step, 6],
    ] as const
  )[Math.floor(cell / 5) as 0 | 1 | 2 | 3] as [number, number]
}

const CORNER = 70 / 374
const SIDE = (1 - CORNER * 2) / 4
const along = (n: number) => (n === 1 ? CORNER / 2 : n === 6 ? 1 - CORNER / 2 : CORNER + SIDE * (n - 1.5))

/** 칸 한가운데 자리. 판 한 변을 1로 본다. */
export function centerOf(cell: number): { x: number; y: number } {
  const [row, col] = gridOf(cell)
  return { x: along(col), y: along(row) }
}

export const CORNERS: Record<Corner, { name: string; hint: string }> = {
  start: { name: '출발', hint: '월급' },
  wait: { name: '웨이팅', hint: '한 번 쉼' },
  party: { name: '회식', hint: '한턱 걷기' },
  taxi: { name: '택시', hint: '아무 데나' },
}

export interface Mark {
  /** 주인의 말 그림 */
  owner: FigureKind
  ownerName: string
  toll: number
  stamps: number
}

interface Props {
  shops: Shop[]
  salary: number
  marks?: (Mark | null)[]
  /** 지금 말이 선 칸 */
  lit?: number | null
  /** 고를 수 있는 칸. 택시를 탔을 때 쓴다 */
  choosing?: boolean
  onCell?: (cell: number) => void
  /** 판 한가운데를 눌렀을 때. 주사위를 굴릴 차례에만 준다 */
  onCenter?: () => void
  center?: ReactNode
  children?: ReactNode
  className?: string
}

export function Board({ shops, salary, marks = [], lit = null, choosing = false, onCell, onCenter, center, children, className = '' }: Props) {
  return (
    <div className={`${styles.board} ${className}`}>
      {LAYOUT.map((cell, i) => {
        const [gridRow, gridColumn] = gridOf(i)
        const style: CSSProperties = { gridRow, gridColumn }
        const state = `${i === lit ? styles.lit : ''} ${choosing && i !== lit ? styles.pick : ''}`
        const common = { style, onClick: onCell && (() => onCell(i)), type: 'button' as const, 'data-cell': i }
        if (cell.kind === 'corner') {
          const c = CORNERS[cell.corner]
          const hint = cell.corner === 'start' ? `${c.hint} ${won(salary)}` : c.hint
          return (
            <button
              key={i}
              {...common}
              className={`${styles.cell} ${styles.corner} ${cell.corner === 'start' ? styles.start : ''} ${state}`}
              aria-label={`${c.name}, ${hint}`}
            >
              <CornerArt kind={cell.corner} />
              <b>{c.name}</b>
              <small>{hint}</small>
            </button>
          )
        }
        if (cell.kind === 'card') {
          return (
            <button key={i} {...common} className={`${styles.cell} ${styles.card} ${state}`} aria-label="한마디 카드">
              <i aria-hidden="true">“</i>
              <span>한마디</span>
            </button>
          )
        }
        const shop = shops[cell.shop]!
        const mark = marks[cell.shop]
        const tall = gridRow === 1 || gridRow === 6
        return (
          <button
            key={i}
            {...common}
            className={`${styles.cell} ${styles.shop} ${tall ? styles.tall : styles.wide} ${mark ? styles.owned : ''} ${state}`}
            style={{ ...style, '--c': `var(--${TIERS[shop.tier]})` } as CSSProperties}
            aria-label={mark ? `${shop.sign}, ${mark.ownerName}의 가게, 밥값 ${won(mark.toll)}` : `${shop.sign}, 땅값 ${won(shop.price)}`}
          >
            <span className={styles.awning}>{mark && mark.stamps > 0 && <em aria-hidden="true">{'●'.repeat(mark.stamps)}</em>}</span>
            <Sign text={shop.sign} />
            <span className={styles.price}>
              {mark && <Figure kind={mark.owner} className={styles.owner} />}
              {short(mark ? mark.toll : shop.price)}
            </span>
          </button>
        )
      })}
      <div className={styles.center}>{center}</div>
      {onCenter && <button type="button" className={styles.tap} tabIndex={-1} aria-hidden="true" onClick={onCenter} />}
      <span className={styles.foldV} aria-hidden="true" />
      <span className={styles.foldH} aria-hidden="true" />
      {children}
    </div>
  )
}

/** 좁은 칸에 적는 값. 49000 → '4만9천' */
const short = (n: number) => won(n).replace(/\s/g, '').replace(/원$/, '')

export function CornerArt({ kind }: { kind: Corner }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <svg viewBox="0 0 40 26" className={styles.art} aria-hidden="true">
      {kind === 'start' && <path d="M35 13H7M15 5L6 13l9 8" {...p} strokeWidth={4} />}
      {kind === 'wait' && (
        <>
          <path d="M11 3h18v20l-3 -2l-3 2l-3 -2l-3 2l-3 -2l-3 2Z" {...p} fill="var(--paper-light)" />
          <path d="M16 9h8M16 14h5" {...p} />
        </>
      )}
      {kind === 'party' && (
        <>
          <path d="M5 11h30l-3 10q-12 4 -24 0Z" {...p} fill="var(--red)" />
          <path d="M14 7q-2 -3 0 -5M20 7q-2 -3 0 -5M26 7q-2 -3 0 -5" {...p} strokeWidth={2} />
        </>
      )}
      {kind === 'taxi' && (
        <>
          <path d="M4 19v-6l5 -1l4 -6h13l5 6l5 1v6Z" {...p} fill="var(--yellow)" />
          <circle cx={12} cy={20} r={3.4} {...p} fill="var(--paper-light)" />
          <circle cx={28} cy={20} r={3.4} {...p} fill="var(--paper-light)" />
          <path d="M17 6v-3h5v3M20 7v5" {...p} strokeWidth={2} />
        </>
      )}
    </svg>
  )
}
