import type { ReactNode } from 'react'

/** 사람은 갓 만든 음식, AI는 통조림이다. 오려 쓰는 종이 인형처럼 흰 테두리를 두른다. */
export const FOODS = ['mandu', 'pot', 'egg', 'chili', 'gimbap', 'bungeo'] as const
export const CANS = ['corn', 'snail', 'tuna', 'peach', 'fish', 'ham'] as const
export type FigureKind = (typeof FOODS)[number] | (typeof CANS)[number]

export const FIGURE_NAMES: Record<FigureKind, string> = {
  mandu: '만두',
  pot: '뚝배기',
  egg: '계란프라이',
  chili: '고추',
  gimbap: '김밥',
  bungeo: '붕어빵',
  corn: '옥수수 통조림',
  snail: '골뱅이 통조림',
  tuna: '참치 통조림',
  peach: '황도 통조림',
  fish: '꽁치 통조림',
  ham: '햄 통조림',
}

const INK = '#2b1d14'
const PAPER = '#fffaf0'
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const thin = { ...line, strokeWidth: 2, fill: 'none' } as const

/** 사람 말의 얼굴은 웃고, 통조림의 얼굴은 무표정이다. */
const Face = ({ x, y, c = INK, flat = false }: { x: number; y: number; c?: string; flat?: boolean }) => (
  <g fill={c} stroke={c}>
    <circle cx={x - 8} cy={y} r={2.5} stroke="none" />
    <circle cx={x + 8} cy={y} r={2.5} stroke="none" />
    <path d={flat ? `M${x - 4} ${y + 7}h8` : `M${x - 4.5} ${y + 5.5}q4.5 4.6 9 0`} fill="none" strokeWidth={2.4} strokeLinecap="round" />
  </g>
)

interface Shape {
  /** 바깥 모양. 흰 테두리를 여기에 맞춰 두른다 */
  outline: string
  fill: string
  body: ReactNode
}

const cylinder = (top: number, bottom: number, half = 24, ry = 7) =>
  `M${40 - half} ${top}A${half} ${ry} 0 0 1 ${40 + half} ${top}V${bottom}A${half} ${ry} 0 0 1 ${40 - half} ${bottom}Z`

/** 원통 통조림의 뚜껑과 따개 */
const lid = (top: number, half = 24, ry = 7) => (
  <>
    <ellipse cx={40} cy={top} rx={half} ry={ry} fill="#d9d4c6" {...line} />
    <ellipse cx={40} cy={top} rx={half - 6} ry={ry - 3} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.55} />
    <path d={`M38 ${top}q6 -3.4 9 0q-3 3.4 -9 0Z`} fill={PAPER} stroke={INK} strokeWidth={1.6} />
  </>
)

/** 라벨은 통 위에 두른 띠다. */
const label = (top: number, bottom: number, fill: string, half = 24, ry = 7) => (
  <path
    d={`M${40 - half} ${top}A${half} ${ry} 0 0 0 ${40 + half} ${top}V${bottom}A${half} ${ry} 0 0 1 ${40 - half} ${bottom}Z`}
    fill={fill}
    {...line}
    strokeWidth={2}
  />
)

const SHAPES: Record<FigureKind, Shape> = {
  mandu: {
    outline: 'M9 56C7 34 22 18 40 18S73 34 71 56C70 67 10 67 9 56Z',
    fill: '#fff1cc',
    body: (
      <>
        <path d="M22 27q5 7 0 13M33 21q5 8 .5 15M47 21q-4.5 8 0 15M58 27q-5 7 0 13" {...thin} />
        <Face x={40} y={49} />
      </>
    ),
  },
  pot: {
    outline: 'M9 36C9 27 71 27 71 36L64 64Q40 73 16 64Z',
    fill: '#5b3a29',
    body: (
      <>
        <ellipse cx={40} cy={35} rx={31} ry={9.5} fill="#d8452e" {...line} />
        <path d="M27 34l7 -3M46 37l8 -4M37 39l6 1" stroke="#f3e2b0" strokeWidth={4} strokeLinecap="round" />
        <path d="M30 20q-4 -5 0 -9M41 18q-4 -5 0 -9M52 20q-4 -5 0 -9" {...thin} opacity={0.7} />
        <Face x={40} y={53} c="#ffeec9" />
      </>
    ),
  },
  egg: {
    outline: 'M12 48C3 37 14 24 27 28C33 13 57 15 59 28C74 30 77 48 66 55C61 68 43 63 39 66C26 70 14 61 12 48Z',
    fill: '#fffdf5',
    body: (
      <>
        <circle cx={40} cy={43} r={15} fill="#f6b52c" {...line} />
        <path d="M31 35q3 -4 8 -4" stroke="#fff4cf" strokeWidth={3} fill="none" strokeLinecap="round" />
        <Face x={40} y={43} />
      </>
    ),
  },
  chili: {
    outline: 'M54 24C68 40 58 66 20 70C38 61 36 38 41 26Z',
    fill: '#d63d2a',
    body: (
      <>
        <path d="M39 27C42 18 54 17 56 25C52 30 44 31 39 27Z" fill="#3c8d5a" {...line} />
        <path d="M48 20C47 13 51 9 57 8" {...line} fill="none" />
        <Face x={46} y={44} c="#fff1cf" />
      </>
    ),
  },
  gimbap: {
    outline: 'M40 15A28 28 0 1 1 39.9 15Z',
    fill: '#26352b',
    body: (
      <>
        <circle cx={40} cy={43} r={22} fill="#fffdf5" stroke={INK} strokeWidth={1.6} />
        <circle cx={33} cy={34} r={5} fill="#f0a63a" stroke={INK} strokeWidth={1.4} />
        <circle cx={44} cy={32} r={4.4} fill="#3c8d5a" stroke={INK} strokeWidth={1.4} />
        <rect x={48} y={35} width={9} height={8} rx={2} fill="#f6d04d" stroke={INK} strokeWidth={1.4} />
        <Face x={40} y={49} />
      </>
    ),
  },
  bungeo: {
    outline: 'M8 45C12 27 38 21 55 34L70 24C74 33 70 40 66 44C71 49 74 57 69 65L54 55C38 67 13 62 8 45Z',
    fill: '#d99a4e',
    body: (
      <>
        <path d="M35 32q7 12 0 25M44 32q6 12 0 25" {...thin} opacity={0.75} />
        <path d="M61 37l7 -4M61 52l7 5" {...thin} opacity={0.75} />
        <Face x={24} y={42} />
      </>
    ),
  },
  corn: {
    outline: cylinder(18, 66),
    fill: '#cfc9b8',
    body: (
      <>
        {label(26, 60, '#f0b727')}
        <path d="M19 52q21 8 42 0M20 46h.1" {...thin} strokeWidth={1.4} opacity={0.5} />
        {[22, 29, 36, 43, 50, 57].map((x, i) => (
          <circle key={x} cx={x + 0.5} cy={59 + [0, 2, 2.8, 2.8, 2, 0][i]!} r={2.6} fill="#fff0ad" stroke={INK} strokeWidth={1.2} />
        ))}
        {lid(18)}
        <Face x={40} y={42} flat />
      </>
    ),
  },
  snail: {
    outline: cylinder(26, 66, 26),
    fill: '#cfc9b8',
    body: (
      <>
        {label(34, 60, '#3c8d5a', 26)}
        <path d="M57 53a4.6 4.6 0 1 0 -6 3.4a7.4 7.4 0 0 0 9.4 -4" stroke="#fff1cf" strokeWidth={2} fill="none" strokeLinecap="round" />
        {lid(26, 26)}
        <Face x={35} y={49} c="#fff6df" flat />
      </>
    ),
  },
  tuna: {
    outline: cylinder(34, 64, 31, 9),
    fill: '#cfc9b8',
    body: (
      <>
        {label(40, 60, '#fffdf5', 31, 9)}
        <path d="M10 61q5 5 10 3t10 3t10 1t10 -1t10 -3t9 -3" stroke="#2d69ab" strokeWidth={3} fill="none" />
        {lid(34, 31, 9)}
        <Face x={40} y={55} flat />
      </>
    ),
  },
  peach: {
    outline: cylinder(16, 66, 23),
    fill: '#cfc9b8',
    body: (
      <>
        {label(24, 60, '#ee8a4a', 23)}
        <path d="M54 55c-6 1 -9 -5 -5 -8c2 -1.500 4 -.5 5 1c1 -1.500 4 -2 6 0c3 4 -1 8 -6 7Z" fill="#ffd9a8" stroke={INK} strokeWidth={1.3} />
        {lid(16, 23)}
        <Face x={37} y={39} flat />
      </>
    ),
  },
  fish: {
    outline: cylinder(20, 66, 21),
    fill: '#cfc9b8',
    body: (
      <>
        {label(28, 60, '#2d69ab', 21)}
        <path d="M24 57q8 -6 16 0l6 -4v8l-6 -4q-8 6 -16 0Z" fill="#dfe9ee" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
        {lid(20, 21)}
        <Face x={40} y={42} c="#fff6df" flat />
      </>
    ),
  },
  ham: {
    outline: 'M13 30Q13 24 19 24H61Q67 24 67 30V62Q67 69 60 69H20Q13 69 13 62Z',
    fill: '#d9566a',
    body: (
      <>
        <path d="M13 34H67" {...thin} strokeWidth={2} />
        <path d="M13 30Q13 24 19 24H61Q67 24 67 30V34H13Z" fill="#d9d4c6" {...line} />
        <path d="M34 29q6 -4 12 0q-6 4 -12 0Z" fill={PAPER} stroke={INK} strokeWidth={1.6} />
        <path d="M18 60h44" stroke="#ffe1d6" strokeWidth={4} strokeLinecap="round" />
        <Face x={40} y={46} c="#fff6df" flat />
      </>
    ),
  },
}

export function Figure({ kind, className }: { kind: FigureKind; className?: string }) {
  const s = SHAPES[kind]
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true" focusable="false">
      <path d={s.outline} fill={PAPER} stroke={PAPER} strokeWidth={9} strokeLinejoin="round" />
      <path d={s.outline} fill={s.fill} {...line} />
      {s.body}
      <path d={s.outline} {...line} fill="none" />
    </svg>
  )
}
