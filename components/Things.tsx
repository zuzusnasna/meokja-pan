/** 판 둘레에 놓인 물건들. 말과 같은 먹선으로 그리고 빛은 왼쪽 위에서 온다. */
const INK = '#2b1d14'
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const BILLS = {
  50_000: { name: '오만원', ink: '#b5562d', pale: '#f6dcb8' },
  10_000: { name: '만원', ink: '#2f7a4d', pale: '#dcebc8' },
  5_000: { name: '오천원', ink: '#b3362a', pale: '#f7d9cb' },
  1_000: { name: '천원', ink: '#2a5f9c', pale: '#d5e4ea' },
} as const
export type BillValue = keyof typeof BILLS

/** 먹자판에서만 쓰는 종이돈. 인쇄판에도 같은 그림이 들어간다. */
export function Bill({ value, className }: { value: BillValue; className?: string }) {
  const b = BILLS[value]
  return (
    <svg viewBox="0 0 172 82" className={className} role="img" aria-label={`먹자은행 ${b.name}`}>
      <rect x={1.5} y={1.5} width={169} height={79} fill={b.pale} {...line} />
      <rect x={7} y={7} width={158} height={68} fill="none" stroke={b.ink} strokeWidth={1.6} />
      <path d="M12 18q8 -9 16 0t16 0t16 0M112 64q8 9 16 0t16 0t16 0" fill="none" stroke={b.ink} strokeWidth={1.3} opacity={0.6} />
      <circle cx={86} cy={41} r={27} fill="none" stroke={b.ink} strokeWidth={1.4} strokeDasharray="3 2.4" />
      <path d="M65 38h42q-1 17 -13 20h-16q-12 -3 -13 -20Z" fill={b.ink} />
      <path d="M69 34q4 -6 9 -2q3 -7 9 -3q6 -5 9 1q6 -2 7 4Z" fill={b.pale} stroke={b.ink} strokeWidth={2} strokeLinejoin="round" />
      <text x={16} y={46} fill={b.ink} fontSize={18} fontFamily="var(--do)">
        {value.toLocaleString('ko-KR')}
      </text>
      <text x={156} y={36} fill={b.ink} fontSize={15} fontFamily="var(--yeon)" textAnchor="end">
        먹자은행
      </text>
      <text x={156} y={54} fill={b.ink} fontSize={14} fontFamily="var(--jua)" textAnchor="end">
        {b.name}
      </text>
    </svg>
  )
}

export const Chopsticks = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 60 260" className={className} aria-hidden="true">
    <path d="M25 258L16 8l9 -2l7 251ZM41 258L45 9l-8 -2l-3 250Z" fill="rgb(20 12 6 / .35)" transform="translate(7 5)" />
    <path d="M22 252L13 9q4 -5 9 -1l8 243q-4 3 -8 1Z" fill="#cfd3cf" {...line} />
    <path d="M17 12l8 238" stroke="#fbfcf8" strokeWidth={2} fill="none" />
    <path d="M37 252L42 9q-5 -5 -9 -1l-4 243q4 3 8 1Z" transform="translate(9 0)" fill="#c1c6c2" {...line} />
    <path d="M44 12l-3 238" stroke="#fbfcf8" strokeWidth={2} fill="none" />
    <path d="M14 40l11 -1M15 52l11 -1M42 40l9 1M42 52l9 1" stroke="#c23a29" strokeWidth={3} />
  </svg>
)

export const SojuGlass = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 90 100" className={className} aria-hidden="true">
    <ellipse cx={55} cy={88} rx={32} ry={9} fill="rgb(20 12 6 / .35)" />
    <path d="M16 16L24 84Q43 94 62 84L70 16Z" fill="#e4eee6" {...line} />
    <path d="M19 36L25 80Q43 88 61 80L67 36Q43 46 19 36Z" fill="#f8fbf2" />
    <path d="M58 40L54 80q4 0 7 -2l5 -41Z" fill="#cbdccf" />
    <ellipse cx={43} cy={37} rx={24} ry={6} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
    <ellipse cx={43} cy={16} rx={27} ry={7.500} fill="#f3f8f1" {...line} />
    <path d="M25 48l3 24" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
  </svg>
)

const TEETH = Array.from({ length: 42 }, (_, i) => {
  const a = (i * Math.PI) / 21
  const r = i % 2 ? 31 : 36
  return `${(40 + Math.cos(a) * r).toFixed(1)} ${(40 + Math.sin(a) * r).toFixed(1)}`
})

export const Cap = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 86 86" className={className} aria-hidden="true">
    <path d={`M${TEETH.join('L')}Z`} fill="rgb(20 12 6 / .35)" transform="translate(6 5)" />
    <path d={`M${TEETH.join('L')}Z`} fill="#3c8d5a" {...line} />
    <circle cx={40} cy={40} r={24} fill="#4ba36b" stroke={INK} strokeWidth={1.600} />
    <path d="M22 34a20 20 0 0 1 14 -13" stroke="#cfe8d2" strokeWidth={3} fill="none" strokeLinecap="round" />
    <text x={40} y={48} fill="#fff4d6" fontSize={22} textAnchor="middle" fontFamily="var(--yeon)">
      한 판
    </text>
  </svg>
)

/** 담요 끝단. 가로로 이어 붙이는 무늬다. */
export const trim =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='36' height='22'><rect width='36' height='22' fill='%23c9402d'/><rect width='36' height='2.500' fill='%23f2dfa9'/><rect y='19.500' width='36' height='2.500' fill='%23f2dfa9'/><path d='M18 4.500L30 11L18 17.500L6 11Z' fill='%23f2dfa9'/><path d='M18 7.600L24.300 11L18 14.400L11.700 11Z' fill='%231d4a3a'/><path d='M0 6.500L4 11L0 15.500ZM36 6.500L32 11L36 15.500Z' fill='%23efb11d'/></svg>\")"
