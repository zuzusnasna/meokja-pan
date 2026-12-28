import { RED } from '@/lib/palette'
import styles from './Sheets.module.css'

/** 접으면 주사위가 되는 전개도. 마주 보는 면을 더하면 7이고, 화면의 주사위처럼 1만 빨갛다. */
const S = 20
const FACES: [n: number, col: number, row: number][] = [
  [5, 1, 0],
  [4, 0, 1],
  [1, 1, 1],
  [3, 2, 1],
  [6, 3, 1],
  [2, 1, 2],
]
const A = 0.27
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-A, -A],
    [A, A],
  ],
  3: [
    [-A, -A],
    [0, 0],
    [A, A],
  ],
  4: [
    [-A, -A],
    [A, -A],
    [-A, A],
    [A, A],
  ],
  5: [
    [-A, -A],
    [A, -A],
    [0, 0],
    [-A, A],
    [A, A],
  ],
  6: [
    [-A, -A],
    [-A, 0],
    [-A, A],
    [A, -A],
    [A, 0],
    [A, A],
  ],
}

/** 풀칠하는 날개. 모서리의 시작점과 바깥 방향을 적는다. */
const FLAPS: [x: number, y: number, dx: number, dy: number, ox: number, oy: number][] = [
  [1, 0, 1, 0, 0, -1],
  [1, 0, 0, 1, -1, 0],
  [2, 0, 0, 1, 1, 0],
  [1, 3, 1, 0, 0, 1],
  [1, 2, 0, 1, -1, 0],
  [2, 2, 0, 1, 1, 0],
  [4, 1, 0, 1, 1, 0],
]
const DEEP = 0.24
const IN = 0.14

const flap = ([x, y, dx, dy, ox, oy]: (typeof FLAPS)[number]) => {
  const p = (along: number, out: number) => `${((x + dx * along + ox * out) * S).toFixed(1)} ${((y + dy * along + oy * out) * S).toFixed(1)}`
  return `M${p(0, 0)}L${p(IN, DEEP)}L${p(1 - IN, DEEP)}L${p(1, 0)}`
}

export const PaperDie = () => (
  <svg viewBox={`${-S * 0.05} ${-S * 0.3} ${S * 4.35} ${S * 3.6}`} className={styles.die} role="img" aria-label="주사위 전개도">
    {FLAPS.map((f, i) => (
      <path key={i} d={flap(f)} fill="#efe2bf" stroke="#2b1d14" strokeWidth={0.35} strokeDasharray="1 0.8" />
    ))}
    {FACES.map(([n, col, row]) => (
      <g key={n} transform={`translate(${col * S} ${row * S})`}>
        <rect width={S} height={S} fill="#fffef6" stroke="#2b1d14" strokeWidth={0.45} />
        {PIPS[n]!.map(([x, y], i) => (
          <circle key={i} cx={S * (0.5 + x)} cy={S * (0.5 + y)} r={n === 1 ? 3 : 1.75} fill={n === 1 ? RED : '#2b1d14'} />
        ))}
      </g>
    ))}
  </svg>
)
