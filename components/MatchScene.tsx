import { won } from '@/lib/format'
import { assetsOf } from '@/lib/game/engine'
import type { Match } from '@/lib/game/match'
import { Figure, type FigureKind } from './Figure'
import styles from './MatchScene.module.css'
import { Flag, Stack, unitOf } from './Money'

const worthOf = ({ game }: Match, seat: number) => (game.players[seat]!.out ? 0 : assetsOf(game, seat))

/** 오늘의 AI 대국 결과. 통조림이 저마다 가진 재산만큼 쌓은 돈다발 위에 서고, 쏘는 AI는 넘어져 있다. */
export function MatchScene({ match, className = '' }: { match: Match; className?: string }) {
  const { game, ranking, winner, payer } = match
  const unit = unitOf(worthOf(match, winner))
  return (
    <figure className={`${styles.figure} ${className}`}>
      <ol className={styles.scene} aria-label="1등부터 꼴찌까지의 재산">
        {ranking.map((s) => {
          const seat = game.seats[s]!
          const worth = worthOf(match, s)
          return (
            <li key={seat.ai} className={s === payer ? styles.payer : s === winner ? styles.winner : ''} data-ai={seat.ai}>
              {s === winner && (
                <Flag className={styles.flag}>
                  <text x={22.5} y={18.5} fill="#fff4d6" fontSize={12.5} textAnchor="middle" fontFamily="var(--jua)" transform="rotate(2 22 16)">
                    1등
                  </text>
                </Flag>
              )}
              <Figure kind={seat.piece as FigureKind} pose={s === payer ? 'down' : 'closed'} size={104} className={styles.can} />
              {worth >= unit / 2 && <Stack n={Math.round(worth / unit)} name={seat.name} gold={s === winner} className={styles.stack} />}
              <b>{seat.name}</b>
              <span>{worth === 0 ? '파산' : won(Math.round(worth / 10_000) * 10_000).replace(/원$/, '')}</span>
            </li>
          )
        })}
      </ol>
      <figcaption>
        <span>돈다발 하나가 {won(unit)}입니다.</span> <span>남은 돈에 산 가게의 땅값을 더했습니다.</span>
      </figcaption>
    </figure>
  )
}
