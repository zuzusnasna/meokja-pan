import type { CSSProperties, ReactNode } from 'react'
import { LAYOUT, type Corner } from '@/lib/board/deal'
import type { Shop } from '@/lib/board/pool'
import { countOf } from '@/lib/board/slips'
import { percent, won } from '@/lib/format'
import styles from './Board.module.css'
import { Figure, type FigureKind } from './Figure'
import { Sign } from './Sign'

export const TIERS = ['yellow', 'green', 'blue', 'red'] as const

/** 칸 번호 → 5×5 격자의 줄과 칸. 오른쪽 아래에서 시계 방향으로 돈다. */
export function gridOf(cell: number): [row: number, col: number] {
  const step = cell % 4
  return (
    [
      [5, 5 - step],
      [5 - step, 1],
      [1, 1 + step],
      [1 + step, 5],
    ] as const
  )[Math.floor(cell / 4) as 0 | 1 | 2 | 3] as [number, number]
}

/** 칸 한가운데 자리. 판 한 변을 1로 본다. */
export function centerOf(cell: number): { x: number; y: number } {
  const [row, col] = gridOf(cell)
  return { x: (col - 0.5) / 5, y: (row - 0.5) / 5 }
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
  /** 주인이 지금 이 칸에 서 있는지. 그러면 작은 주인 그림은 겹치니 뺀다 */
  home?: boolean
}

interface Props {
  shops: Shop[]
  salary: number
  marks?: (Mark | null | undefined)[]
  /** 고른 AI의 쪽지가 가게마다 몇 장인지. 주면 칸마다 나올 확률을 적는다 */
  slips?: number[] | null
  /** 통을 흔드는 동안에는 쪽지가 든 칸이 번갈아 빛난다 */
  shaking?: boolean
  /** 지금 말이 선 칸 */
  lit?: number | null
  /** 고를 수 있는 칸. 택시를 탔을 때 쓴다 */
  choosing?: boolean
  onCell?: (cell: number) => void
  center?: ReactNode
  children?: ReactNode
  className?: string
}

export function Board({
  shops,
  salary,
  marks = [],
  slips = null,
  shaking = false,
  lit = null,
  choosing = false,
  onCell,
  center,
  children,
  className = '',
}: Props) {
  const all = slips ? countOf(slips) : 0
  return (
    <div className={`${styles.board} ${className}`} data-shaking={shaking || undefined}>
      {LAYOUT.map((cell, i) => {
        const [gridRow, gridColumn] = gridOf(i)
        const state = `${i === lit ? styles.lit : ''} ${choosing && i !== lit ? styles.pick : ''}`
        const common = { onClick: onCell && (() => onCell(i)), type: 'button' as const, 'data-cell': i }
        if (cell.kind === 'corner') {
          const c = CORNERS[cell.corner]
          const hint = cell.corner === 'start' ? `${c.hint} ${short(salary)}` : c.hint
          return (
            <button
              key={i}
              {...common}
              style={{ gridRow, gridColumn }}
              className={`${styles.cell} ${styles.corner} ${state}`}
              aria-label={`${c.name}, ${hint}`}
            >
              <b>{c.name}</b>
              <CornerArt kind={cell.corner} />
              <small>{hint}</small>
            </button>
          )
        }
        const shop = shops[cell.shop]!
        const mark = marks[cell.shop]
        const n = slips?.[cell.shop] ?? 0
        const odds = n > 0 ? percent(n, all) : null
        const about = mark ? `${mark.ownerName}의 가게, 밥값 ${won(mark.toll)}` : `땅값 ${won(shop.price)}`
        return (
          <button
            key={i}
            {...common}
            className={`${styles.cell} ${styles.shop} ${mark ? styles.owned : ''} ${odds ? styles.likely : ''} ${state}`}
            style={{ gridRow, gridColumn, '--c': `var(--${TIERS[shop.tier]})`, '--p': odds ? (n / all).toFixed(3) : 0, '--i': i } as CSSProperties}
            aria-label={`${shop.sign}, ${about}${odds ? `, 나올 확률 ${odds}` : ''}`}
          >
            <span className={styles.awning} />
            {mark && mark.stamps > 0 && <em aria-hidden="true">{'●'.repeat(mark.stamps)}</em>}
            <Sign text={shop.sign} />
            <span className={styles.price}>
              {mark && !mark.home && <Figure kind={mark.owner} size={38} />}
              {short(mark ? mark.toll : shop.price)}
            </span>
            {odds && <i className={styles.odds}>{odds}</i>}
          </button>
        )
      })}
      <div className={styles.center}>{center}</div>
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
