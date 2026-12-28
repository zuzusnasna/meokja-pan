import { faceOf } from '@/lib/ais'
import { won } from '@/lib/format'
import { wealthOf, type Match } from '@/lib/game/match'
import { Figure } from './Figure'
import styles from './WealthChart.module.css'

const W = 360
const H = 268
const BOX = { left: 34, right: 104, top: 12, bottom: 28 }
/** 줄 끝에 적는 이름이 서로 겹치지 않는 간격 */
const GAP = 29

/** 눈금은 넷을 넘지 않게 끊는다. */
const stepOf = (top: number) => [100_000, 200_000, 300_000, 500_000].find((s) => top / s <= 4) ?? 1_000_000

/** 라운드마다의 재산. 1등은 빨간 줄, 쏘는 AI는 검은 줄, 나머지는 옅은 줄이다. */
export function WealthChart({ match }: { match: Match }) {
  const { opening, ranking, winner, payer } = match
  const lines = wealthOf(match)
  const last = lines[0]!.length - 1
  const step = stepOf(Math.max(...lines.flat()))
  const ticks = Array.from({ length: Math.ceil(Math.max(...lines.flat()) / step) + 1 }, (_, i) => i * step)
  const x = (i: number) => BOX.left + ((W - BOX.left - BOX.right) * i) / last
  const y = (v: number) => BOX.top + (H - BOX.top - BOX.bottom) * (1 - v / ticks.at(-1)!)
  const name = (seat: number) => opening.seats[seat]!.name

  // 1등부터 아래로 내려가며 앞의 이름과 겹치지 않게 놓고, 바닥에 닿으면 거꾸로 밀어 올린다
  const spots = ranking.map((s) => y(lines[s]!.at(-1)!))
  for (let i = 1; i < spots.length; i++) spots[i] = Math.max(spots[i]!, spots[i - 1]! + GAP)
  const floor = H - 14
  spots[spots.length - 1] = Math.min(spots.at(-1)!, floor)
  for (let i = spots.length - 2; i >= 0; i--) spots[i] = Math.min(spots[i]!, spots[i + 1]! - GAP)

  const toneOf = (s: number) => (s === winner ? styles.winner : s === payer ? styles.payer : '')
  // 1등과 쏘는 AI의 줄을 맨 위에 그린다
  const drawn = [...ranking].sort((a, b) => Number(a === winner || a === payer) - Number(b === winner || b === payer))
  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`라운드마다의 재산. ${ranking.map((s) => `${name(s)} ${won(lines[s]!.at(-1)!)}`).join(', ')}`}>
        {ticks.map((t) => (
          <g key={t}>
            <path d={`M${BOX.left} ${y(t)}H${W - BOX.right}`} className={styles.grid} />
            <text x={BOX.left - 6} y={y(t) + 4.5} textAnchor="end">
              {t === 0 ? '0' : `${t / 10_000}만`}
            </text>
          </g>
        ))}
        {lines[0]!.map((_, i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle">
            {i === 0 ? '시작' : i}
          </text>
        ))}
        {drawn.map((s) => (
          <g key={s} className={`${styles.line} ${toneOf(s)}`}>
            <path d={lines[s]!.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')} />
            {lines[s]!.map((v, i) => (
              <circle key={i} cx={x(i)} cy={y(v)} r={s === winner || s === payer ? 3.4 : 2.2}>
                <title>{`${name(s)}, ${i === 0 ? '시작할 때' : `${i}라운드 끝`} ${won(v)}`}</title>
              </circle>
            ))}
          </g>
        ))}
        {ranking.map((s, i) => (
          <g key={s} className={`${styles.name} ${toneOf(s)}`}>
            <path d={`M${x(last) + 4} ${y(lines[s]!.at(-1)!).toFixed(1)}L${x(last) + 12} ${spots[i]!.toFixed(1)}`} className={styles.lead} />
            <svg x={x(last) + 13} y={spots[i]! - 13} width={26} height={26}>
              <Figure kind={faceOf(opening.seats[s]!.ai!).can} />
            </svg>
            <text x={x(last) + 41} y={spots[i]! + 5}>
              {name(s).replace('네이버 ', '')}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>남은 돈에 산 가게의 땅값을 더한 재산입니다. 가로는 라운드입니다.</figcaption>
      <details>
        <summary>표로 보기</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">AI</th>
              {lines[0]!.map((_, i) => (
                <th key={i} scope="col">
                  {i === 0 ? '시작' : i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ranking.map((s) => (
              <tr key={s}>
                <th scope="row">{name(s)}</th>
                {lines[s]!.map((v, i) => (
                  <td key={i}>{v === 0 ? '파산' : (v / 10_000).toFixed(1).replace(/\.0$/, '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p>단위는 만원입니다.</p>
      </details>
    </figure>
  )
}
