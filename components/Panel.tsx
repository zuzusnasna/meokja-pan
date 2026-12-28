import type { ReactNode } from 'react'
import { josa, won } from '@/lib/format'
import { ownedBy, tollOf, type Action } from '@/lib/game/engine'
import { DeedCard, tierStyle } from './Deed'
import { Figure, type FigureKind } from './Figure'
import styles from './Panel.module.css'
import type { View } from './useGame'

interface Props {
  view: View
  models: string[]
  /** 지금 사람이 무언가 할 차례인지 */
  human: boolean
  /** AI끼리 둔 대국을 다시 볼 때 아래에 놓는 단추 */
  watch?: ReactNode
  onAct: (action: Action) => void
  onSkip: () => void
  onOpen: (shop: number) => void
}

export function Panel({ view, models, human, watch, onAct, onSkip, onOpen }: Props) {
  const { game, focus, line, change } = view
  const { stage } = game
  const me = game.seats[game.turn]!
  const shop = focus === null ? null : game.board.shops[focus]!
  const owned = focus !== null && game.plots[focus]!.owner >= 0
  const offer = human && stage.name === 'offer' ? game.board.shops[stage.shop]! : null
  const mine = me.kind === 'human' ? ownedBy(game, game.turn) : []
  const crowded = game.seats.length > 4
  // 여섯이 앉으면 칸이 좁아 '13만 7천원'을 '13만7천'으로 줄인다
  const cash = (n: number) => (crowded ? won(n).replace(/ |원/g, '') : won(n))

  return (
    <div className={styles.panel}>
      <ol className={`${styles.players} ${crowded ? styles.six : ''}`} aria-label="참가자와 남은 돈">
        {game.seats.map((s, i) => {
          const p = game.players[i]!
          const homes = ownedBy(game, i).length
          return (
            <li
              key={i}
              className={`${i === game.turn && stage.name !== 'over' ? styles.on : ''} ${p.out ? styles.out : ''}`}
              aria-current={i === game.turn ? 'true' : undefined}
            >
              <Figure kind={s.piece as FigureKind} />
              <b>{s.name}</b>
              <span>{p.out ? '파산' : cash(p.cash)}</span>
              <small>{p.out ? '' : p.resting ? '줄 서는 중' : homes > 0 ? `가게 ${homes}` : '\u00a0'}</small>
              {change[i] !== 0 && (
                <em key={`${view.throws}-${change[i]}-${p.cash}`} className={change[i]! > 0 ? styles.up : styles.down}>
                  {change[i]! > 0 ? '+' : ''}
                  {cash(change[i]!)}
                </em>
              )}
            </li>
          )
        })}
      </ol>

      <p className={`${styles.line} ${styles[line.tone]}`} aria-live="polite">
        {line.text || '\u00a0'}
      </p>

      <div className={styles.body}>
        {shop && focus !== null ? (
          <DeedCard
            shop={shop}
            models={models}
            value={owned ? `밥값 ${won(tollOf(game, focus))}` : won(shop.price)}
            seal={view.seal}
            onOpen={() => onOpen(focus)}
          />
        ) : (
          <div className={`${styles.idle} ${mine.length > 2 ? styles.many : ''}`}>
            <Figure kind={me.piece as FigureKind} />
            <div>
              {human && stage.name === 'taxi' && <p>판에서 가고 싶은 칸을 누르세요. 출발을 누르면 월급을 받습니다.</p>}
              {me.kind === 'human' && stage.name === 'roll' && mine.length === 0 && <p>빈 가게에 서면 살 수 있습니다. 남의 가게에 서면 밥값을 냅니다.</p>}
              {stage.name !== 'taxi' && mine.length > 0 && (
                <>
                  <p id="mine">{me.name}의 가게와 받을 밥값</p>
                  <ul className={styles.mine} aria-labelledby="mine">
                    {mine.map((i) => (
                      <li key={i}>
                        <button type="button" style={tierStyle(game.board.shops[i]!)} onClick={() => onOpen(i)}>
                          <span>{game.board.shops[i]!.sign}</span> <b>{won(tollOf(game, i))}</b>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {!human && me.kind === 'ai' && <p>{josa(me.name, '은/는')} 자기가 추천한 집에만 돈을 겁니다.</p>}
            </div>
          </div>
        )}
      </div>

      <div className={styles.buttons}>
        {watch ? (
          <div className={styles.watch}>{watch}</div>
        ) : offer ? (
          <>
            <button type="button" className={styles.go} data-go="buy" onClick={() => onAct({ type: 'buy' })}>
              {won(offer.price)}에 산다
            </button>
            <button type="button" className={styles.no} data-go="pass" onClick={() => onAct({ type: 'pass' })}>
              지나간다
            </button>
          </>
        ) : human && stage.name === 'roll' ? (
          <button type="button" className={styles.go} data-go="roll" onClick={() => onAct({ type: 'roll' })}>
            주사위 굴리기
          </button>
        ) : view.busy ? (
          <button type="button" className={styles.skip} onClick={onSkip}>
            넘기기
          </button>
        ) : (
          <span className={styles.hint}>{stage.name === 'taxi' ? '어디로 모실까요?' : ''}</span>
        )}
      </div>
    </div>
  )
}
