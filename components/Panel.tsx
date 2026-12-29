import type { ReactNode } from 'react'
import { faceOf } from '@/lib/ais'
import { won } from '@/lib/format'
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
  /** 판 가운데에서 고른 AI */
  chosen: string
  /** AI끼리 둔 대국을 다시 볼 때 아래에 놓는 단추 */
  watch?: ReactNode
  onAct: (action: Action) => void
  onSkip: () => void
  onOpen: (shop: number) => void
}

/** 휴대폰에서는 '네이버 브리핑'을 '브리핑'으로 줄인다 */
const Short = ({ name }: { name: string }) => {
  const [, maker, rest] = name.match(/^(네이버 )(브리핑)$/) ?? [null, '', name]
  return (
    <>
      {maker && <span className={styles.maker}>{maker}</span>}
      {rest}
    </>
  )
}

/** 자리가 좁아 '13만 7천원'을 '13만7천'으로 줄인다 */
const cash = (n: number) => won(n).replace(/ |원/g, '')

/** 두는 동안 판 아래에 놓이는 종이. 남은 돈, 방금 벌어진 일, 땅문서, 그리고 지금 누를 단추 하나가 차례로 온다. */
export function Panel({ view, models, human, chosen, watch, onAct, onSkip, onOpen }: Props) {
  const { game, focus, line, change } = view
  const { stage } = game
  const me = game.seats[game.turn]!
  const shop = focus === null ? null : game.board.shops[focus]!
  const offer = human && stage.name === 'offer' ? game.board.shops[stage.shop]! : null
  const mine = me.kind === 'human' ? ownedBy(game, game.turn) : []
  const crowded = game.seats.length > 4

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
              <Figure kind={s.piece as FigureKind} size={48} />
              <b>{s.ai ? <Short name={s.name} /> : s.name}</b>
              <span>{p.out ? '파산' : cash(p.cash)}</span>
              <small>{p.out ? '' : p.resting ? '줄 서는 중' : homes > 0 ? `가게 ${homes}` : '\u00a0'}</small>
              {change[i] !== 0 && (
                <em key={p.cash} className={change[i]! > 0 ? styles.up : styles.down}>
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
          <DeedCard shop={shop} models={models} onOpen={() => onOpen(focus)} />
        ) : human && stage.name === 'taxi' ? (
          <p className={styles.tip}>판에서 가고 싶은 칸을 누르세요. 출발을 누르면 월급을 받습니다.</p>
        ) : mine.length > 0 ? (
          <>
            {/* 넷부터는 두 줄이 되므로 제목 자리까지 쓴다 */}
            <p id="mine" className={mine.length > 3 ? 'sr' : styles.title}>
              {me.name}의 가게와 받을 밥값
            </p>
            <ul className={styles.mine} aria-labelledby="mine">
              {mine.map((i) => (
                <li key={i} style={tierStyle(game.board.shops[i]!)}>
                  <span>{game.board.shops[i]!.sign}</span> <b>{won(tollOf(game, i))}</b>
                </li>
              ))}
            </ul>
          </>
        ) : me.kind === 'human' ? (
          <p className={styles.tip}>AI가 댄 집이 비어 있으면 살 수 있습니다. 남이 산 집이면 밥값을 냅니다.</p>
        ) : (
          <p className={styles.tip}>AI는 자기 통에서 나온 집만 삽니다.</p>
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
        ) : human && stage.name === 'ask' ? (
          <button type="button" className={styles.go} data-go="ask" onClick={() => onAct({ type: 'ask', ai: chosen })}>
            {faceOf(chosen).short}에게 묻기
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
