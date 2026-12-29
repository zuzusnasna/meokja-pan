'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { LAYOUT } from '@/lib/board/deal'
import { aiAction } from '@/lib/game/ai'
import { play, type Action, type Event, type Frame, type Game } from '@/lib/game/engine'
import { lineOf, type Line } from '@/lib/game/lines'
import { SHAKE_MS, sound } from '@/lib/sound'
import type { Answer } from './Shelf'

export interface View {
  game: Game
  /** 말이 보이는 칸. 움직이는 동안에는 규칙보다 한 걸음씩 늦다 */
  at: number[]
  line: Line
  /** 땅문서를 펼친 가게 */
  focus: number | null
  /** 판 가운데에서 열린 통과 쪽지. 다음 차례가 될 때까지 둔다 */
  answer: Answer | null
  seal: 'sold' | 'regular' | null
  /** 방금 오르내린 돈 */
  change: number[]
  busy: boolean
}

const first = (game: Game): View => ({
  game,
  at: game.players.map((p) => p.at),
  line: lineOf({ type: 'turn', seat: game.turn, round: game.round }, game),
  focus: game.stage.name === 'offer' ? game.stage.shop : null,
  // 답을 듣고 살지 고르다 만 판이면 그 쪽지를 다시 꺼내 둔다
  answer: game.stage.name === 'offer' && game.said ? { ...game.said, step: 'open', pace: 0 } : null,
  seal: null,
  change: game.players.map(() => 0),
  busy: false,
})

const rideTo = (to: number): Answer | null => {
  const cell = LAYOUT[to]!
  return cell.kind === 'shop' ? { ai: null, shop: cell.shop, step: 'open', pace: 1 } : null
}

/** AI끼리 둔 대국을 다시 볼 때의 빠르기. 말은 빨리 움직이고, 읽을 것은 조금 더 오래 둔다 */
const WATCH = { motion: 0.18, reading: 0.24 }

/** 읽을 시간(ms). 사람 차례에 벌어진 일은 조금 더 오래 보여 준다. */
const READ: Partial<Record<Event['type'], number>> = {
  turn: 260,
  answer: 1000,
  salary: 650,
  bought: 950,
  passed: 750,
  bill: 1000,
  sold: 900,
  paid: 700,
  broke: 1300,
  stamp: 950,
  visit: 700,
  rest: 950,
  skip: 900,
  party: 1100,
  taxi: 500,
  ride: 350,
  over: 500,
}

/**
 * 규칙 엔진이 돌려준 일을 하나씩 화면에 풀어 놓는다.
 * 규칙은 이미 끝까지 계산되어 있으므로 중간에 화면을 닫아도 판은 어긋나지 않는다.
 */
export function useGame(onSettle: (game: Game) => void) {
  const [view, setView] = useState<View | null>(null)
  const [fast, setFast] = useState(false)
  const live = useRef({ run: 0, wake: null as (() => void) | null, motion: 1, reading: 1, ai: false, busy: false, watch: false, game: null as Game | null })
  const settle = useRef(onSettle)

  useEffect(() => void (settle.current = onSettle), [onSettle])
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      live.current.reading = fast ? 0.42 : 1
      // 동작 줄이기를 켠 사람에게는 움직임만 줄이고 읽을 시간은 그대로 둔다.
      live.current.motion = calm.matches ? 0.12 : live.current.reading
    }
    read()
    calm.addEventListener('change', read)
    return () => calm.removeEventListener('change', read)
  }, [fast])
  useEffect(() => {
    const l = live.current
    return () => {
      l.run++
      l.wake?.()
    }
  }, [])

  /** 장면을 넘기는 빠르기. AI 차례는 조금 빨리, AI끼리 둔 대국은 한 판을 1분 남짓에 넘긴다. */
  const beat = (kind: 'motion' | 'reading') => live.current[kind] * (live.current.watch ? WATCH[kind] : live.current.ai ? 0.8 : 1)

  /** ms만큼 쉰다. 화면을 누르면 바로 깬다. */
  const rest = (ms: number, kind: 'motion' | 'reading' = 'reading') =>
    new Promise<void>((ok) => {
      const l = live.current
      const done = () => {
        clearTimeout(timer)
        l.wake = null
        ok()
      }
      const timer = setTimeout(done, ms * beat(kind))
      l.wake = done
    })

  const patch = (p: Partial<View>) => setView((v) => v && { ...v, ...p })
  /** 두던 판을 적어 둔다. 다시 보는 대국은 언제든 처음부터 볼 수 있으니 적지 않는다. */
  const keep = (game: Game) => live.current.watch || settle.current(game)

  /** 한 장면을 보여 준다. 그 사이 판을 접거나 새로 폈으면(mine이 옛 번호면) 화면을 더 건드리지 않는다. */
  const show = useCallback(async ({ event: e, game }: Frame, before: Game, mine: number) => {
    const gone = () => live.current.run !== mine
    const change = game.players.map((p, i) => p.cash - before.players[i]!.cash)
    const line = lineOf(e, game)
    switch (e.type) {
      case 'answer': {
        const answer = { ai: e.ai, shop: e.shop, pace: beat('motion') }
        // 빨리 넘기는 대국에서는 흔들지 않고 바로 연다
        if (!live.current.watch) {
          patch({ answer: { ...answer, step: 'shake' }, focus: null, seal: null })
          sound('shake', beat('motion'))
          await rest(SHAKE_MS, 'motion')
          if (gone()) return
        }
        patch({ answer: { ...answer, step: 'open' }, line, focus: null, seal: null })
        sound('pop')
        break
      }
      case 'move': {
        const step = Math.max(70, Math.min(170, 1500 / e.path.length))
        for (const [i, cell] of e.path.entries()) {
          setView((v) => v && { ...v, at: v.at.map((c, s) => (s === e.seat ? cell : c)) })
          sound('hop', i)
          await rest(step, 'motion')
          if (gone()) return
        }
        return rest(180, 'motion')
      }
      case 'ride':
        // 출발로 가면 쪽지를 접고, 가게로 가면 그 집을 적은 쪽지로 바꾼다
        patch({ at: game.players.map((p) => p.at), game, line, answer: rideTo(e.to) })
        sound('taxi')
        return rest(700)
      case 'offer':
        return patch({ game, focus: e.shop, seal: null, line })
      case 'bought':
        patch({ game, focus: e.shop, seal: 'sold', line, change })
        sound('stamp')
        break
      case 'stamp':
        patch({ game, focus: e.shop, seal: 'regular', line })
        sound('stamp')
        break
      case 'bill':
      case 'visit':
        patch({ game, focus: e.shop, seal: null, line })
        break
      case 'salary':
      case 'paid':
      case 'party':
      case 'sold':
        patch({ game, line, change })
        sound(e.type === 'party' ? 'party' : 'coin')
        break
      case 'broke':
        patch({ game, line })
        sound('broke')
        break
      case 'turn':
        patch({ game, line, focus: null, answer: null, seal: null, change: game.players.map(() => 0) })
        break
      case 'over':
        patch({ game, line, focus: null, answer: null, seal: null })
        break
      default:
        patch({ game, line, ...(e.type === 'passed' ? { focus: e.shop } : {}) })
    }
    await rest(READ[e.type] ?? 600)
  }, [])

  const run = useCallback(
    async (game: Game, action: Action) => {
      const l = live.current
      if (l.busy) return
      const mine = l.run
      l.busy = true
      patch({ busy: true })
      let g = game
      let next: Action | null = action
      while (next) {
        l.ai = g.seats[g.turn]!.kind === 'ai'
        for (const frame of play(g, next)) {
          await show(frame, g, mine)
          if (l.run !== mine) return
          g = frame.game
        }
        const ai: boolean = g.stage.name !== 'over' && g.seats[g.turn]!.kind === 'ai'
        if (ai) {
          // AI 차례가 도는 사이에 창을 닫아도 방금 한 일은 남는다
          keep(g)
          await rest(g.stage.name === 'offer' ? 700 : 420)
        }
        if (l.run !== mine) return
        next = ai ? aiAction(g) : null
      }
      l.busy = false
      l.game = g
      patch({ busy: false, game: g })
      keep(g)
    },
    [show],
  )

  return {
    view,
    fast,
    setFast,
    /** 새 판을 펴거나 두던 판을 잇는다. AI 차례에서 멈췄던 판이면 이어서 둔다. watch면 AI끼리 둔 대국을 빨리 보여 준다. */
    start: useCallback(
      (game: Game, watch = false) => {
        const l = live.current
        l.run++
        l.wake?.()
        l.busy = false
        l.watch = watch
        l.game = game
        setView(first(game))
        if (game.stage.name !== 'over' && game.seats[game.turn]!.kind === 'ai') void run(game, aiAction(game))
      },
      [run],
    ),
    stop: useCallback(() => {
      const l = live.current
      l.run++
      l.wake?.()
      l.busy = false
      l.game = null
      setView(null)
    }, []),
    act: useCallback(
      (action: Action) => {
        const { game } = live.current
        if (game) void run(game, action)
      },
      [run],
    ),
    /** 지금 보여 주는 장면을 건너뛴다. */
    skip: useCallback(() => live.current.wake?.(), []),
  }
}
