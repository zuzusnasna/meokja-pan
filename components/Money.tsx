import type { CSSProperties, ReactNode } from 'react'
import { hash, rng } from '../lib/board/deal.ts'

const INK = '#2b1d14'
/** 돈다발 하나의 두께와, 한 자리에 쌓는 다발 수의 한도 */
const THICK = 12
const TALLEST = 14

/** 돈다발 하나가 얼마인지. 가장 부자인 자리도 화면에 들어오게 정한다. */
export const unitOf = (top: number) => [50_000, 100_000, 200_000].find((unit) => top / unit <= TALLEST) ?? 500_000

/** n다발을 쌓은 그림의 높이. 너비는 64다 */
export const stackHeight = (n: number) => n * THICK + 3

/** 띠지를 두른 돈다발을 조금씩 어긋나게 쌓는다. 1등의 것은 오만원권이다. */
export function Stack({ n, name, gold, className }: { n: number; name: string; gold: boolean; className?: string }) {
  const next = rng(hash(`다발:${name}`))
  const [paper, band] = gold ? ['#f6d99a', '#b5562d'] : ['#dcebc8', '#2f7a4d']
  const height = n * THICK
  return (
    <svg viewBox={`0 0 64 ${stackHeight(n)}`} className={className} style={{ '--n': n } as CSSProperties} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const x = 4 + (next() - 0.5) * 5
        const y = height - (i + 1) * THICK + 1.5
        return (
          <g key={i} stroke={INK} strokeWidth={2}>
            <rect x={x} y={y} width={56} height={THICK} fill={paper} />
            <path d={`M${x + 2} ${y + 4}h52M${x + 2} ${y + 8}h52`} strokeWidth={0.9} opacity={0.35} />
            <rect x={x + 22} y={y} width={13} height={THICK} fill={band} strokeWidth={1.4} />
          </g>
        )
      })}
    </svg>
  )
}

/** 어린이 정식에 꽂는 이쑤시개 깃발. 글자는 부르는 쪽에서 얹는다 */
export const Flag = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <svg viewBox="0 0 46 44" className={className} aria-hidden="true">
    <path d="M6 42L10 3" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    <path d="M10 5q12 -5 32 1l-6 8l3 9q-14 -5 -31 0Z" fill="#c3311e" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
    {children}
  </svg>
)
