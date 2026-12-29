import type { CSSProperties } from 'react'
import { faceOf } from '@/lib/ais'
import type { Shop } from '@/lib/board/pool'
import { signFace, signLines } from '@/lib/board/sign'
import { countOf, facesOf, slipsOf } from '@/lib/board/slips'
import { TIERS } from '../Board'
import { Drawn } from '../Drawn'
import styles from './Sheets.module.css'

/** 한 면의 한 변(mm) */
const S = 20
/** 십자로 편 여섯 면의 자리. 접으면 같은 집이 되도록 떨어져 놓이게 채운다 */
const PLACES: [col: number, row: number][] = [
  [1, 1],
  [3, 1],
  [0, 1],
  [2, 1],
  [1, 0],
  [1, 2],
]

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

/** AI 하나를 접어서 굴리는 주사위. 여섯 면에 그 AI가 댄 집이 댄 비율대로 적혀 있다. */
export function PaperDie({ ai, shops }: { ai: string; shops: Shop[] }) {
  const { short, can } = faceOf(ai)
  const slips = slipsOf(shops, ai)
  const faces = facesOf(slips)
  if (faces.length === 0) return null
  return (
    <figure className={styles.die}>
      <svg viewBox={`${-S * 0.05} ${-S * 0.3} ${S * 4.35} ${S * 3.6}`} role="img" aria-label={`${short} 주사위 전개도`}>
        {FLAPS.map((f, i) => (
          <path key={i} d={flap(f)} fill="#efe2bf" stroke="#2b1d14" strokeWidth={0.35} strokeDasharray="1 0.8" />
        ))}
        {faces.map((shop, i) => {
          const [col, row] = PLACES[i]!
          const { sign, tier } = shops[shop]!
          const { lines, size } = signLines(sign)
          const type = Math.min(size * S, 6)
          return (
            <g key={i} transform={`translate(${col * S} ${row * S})`}>
              <rect width={S} height={S} fill="#fffef6" stroke="#2b1d14" strokeWidth={0.45} />
              <rect x={0.22} y={0.22} width={S - 0.44} height={2.6} style={{ fill: `var(--${TIERS[tier]})` } as CSSProperties} />
              {lines.map((line, n) => (
                <text
                  key={n}
                  x={S / 2}
                  y={9.6 + (n - (lines.length - 1) / 2) * type * 1.08}
                  fontSize={type}
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ fontFamily: signFace(sign) === 'plex' ? 'var(--body)' : `var(--${signFace(sign)})` }}
                >
                  {line}
                </text>
              ))}
              <text x={S / 2} y={S - 1.6} fontSize={short.length > 5 ? 2.1 : 2.5} textAnchor="middle" fill="#6d5236" style={{ fontFamily: 'var(--body)' }}>
                {short}의 답
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption>
        <Drawn kind={can} />
        <b>{short}</b>
        <span>{countOf(slips)}번 댄 비율대로</span>
      </figcaption>
    </figure>
  )
}
