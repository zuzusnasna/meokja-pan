'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { deal as dealBoard, LAYOUT } from '@/lib/board/deal'
import type { Menu, Shop } from '@/lib/board/pool'
import { weekText } from '@/lib/format'
import { pickOpponents } from '@/lib/game/ai'
import { tollOf, verdict } from '@/lib/game/engine'
import { boardSeed, HUMANS, seatTable } from '@/lib/game/table'
import { setMuted, sound } from '@/lib/sound'
import { load, save, type SavedGame } from '@/lib/store'
import { Board, type Mark } from './Board'
import { CellDialog } from './CellDialog'
import { Dice } from './Dice'
import type { FigureKind } from './Figure'
import { Guide, openGuide } from './Guide'
import { Logo, MenuSwitch, RegionPicker, type RegionLink } from './Header'
import { Close, Fast, Help, SoundOff, SoundOn } from './icons'
import { Panel } from './Panel'
import { Pieces, type PieceView } from './Pieces'
import { SayCard } from './SayCard'
import { Setup } from './Setup'
import { stageVars } from './stage'
import styles from './Table.module.css'
import { Bill, Cap, Chopsticks, SojuGlass } from './Things'
import { useFreshPool } from './useFreshPool'
import { useGame } from './useGame'

/** 결말에만 쓰는 글꼴과 코드는 판이 끝날 때 받는다. */
const Finale = dynamic(() => import('./Finale'), { ssr: false })

export interface TableProps {
  /** 이 쪽의 제목 */
  headline: string
  region: { slug: string; nick: string }
  regions: RegionLink[]
  menu: Menu
  week: string
  shops: Shop[]
  /** 이번 주에 질문을 받은 AI */
  models: string[]
}

/** 화면에서 고른 인원과 적은 이름 */
const asked = (form: FormData) => ({ count: Number(form.get('count')) || 1, names: form.getAll('name').map(String) })

/** 새로고침하거나 다른 앱에 다녀와도 이 시간 안이면 두던 판으로 바로 돌아온다. */
const COME_BACK = 3 * 60 * 60 * 1000

export function Table({ headline, region, regions, menu, week: firstWeek, shops: firstShops, models }: TableProps) {
  const pool = useFreshPool(region.slug, menu, { week: firstWeek, shops: firstShops })
  const [deal, setDeal] = useState(1)
  const [names, setNames] = useState<string[]>(['', '', '', ''])
  const [count, setCount] = useState(1)
  const [muted, mute] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [other, setOther] = useState<SavedGame | null>(null)
  const played = useRef({ week: firstWeek, deal: 1 })
  const root = useRef<HTMLElement>(null)
  const guide = useRef<HTMLDialogElement>(null)

  const { view, start, stop, act, skip, fast, setFast } = useGame((game) => {
    save('game', { region: region.slug, nick: region.nick, menu, ...played.current, game, at: Date.now() })
  })

  useEffect(() => {
    const query = new URLSearchParams(location.search)
    const n = Number(query.get('deal'))
    if (Number.isInteger(n) && n > 1 && n < 1000) setDeal(n)
    // 스크립트가 켜지기 전에 고르고 적은 것이 있으면 저장해 둔 것보다 먼저다
    const early = asked(new FormData(root.current?.querySelector<HTMLInputElement>('[name=count]')?.form ?? undefined))
    setNames((load('names') ?? ['', '', '', '']).map((name, i) => early.names[i] || name))
    setCount(early.count > 1 ? early.count : (load('count') ?? 1))
    const quiet = load('muted') ?? false
    mute(quiet)
    setMuted(quiet)
    setFast(load('fast') ?? false)
    const before = load('game')
    if (!before) return
    if (before.region === region.slug && before.menu === menu && (query.has('resume') || Date.now() - before.at < COME_BACK)) {
      played.current = { week: before.week, deal: before.deal }
      if (query.has('resume')) history.replaceState(null, '', location.pathname)
      start(before.game)
    } else setOther(before)
  }, [region.slug, menu, start, setFast])

  const seed = boardSeed(region.slug, pool.week, menu, deal)
  const dealt = useMemo(() => dealBoard(pool.shops, seed), [pool.shops, seed])
  const rivals = useMemo(() => pickOpponents(dealt, 4 - count, seed), [dealt, count, seed])
  const board = view?.game.board ?? dealt
  const over = view !== null && view.game.stage.name === 'over' && !view.busy
  const phase = view === null ? 'setup' : over ? 'over' : 'play'
  const human = view !== null && !view.busy && view.game.seats[view.game.turn]!.kind === 'human'
  const taxi = human && view.game.stage.name === 'taxi'

  const marks = view?.game.plots.map((p, i): Mark | null => {
    const owner = view.game.seats[p.owner]
    return owner ? { owner: owner.piece as FigureKind, ownerName: owner.name, toll: tollOf(view.game, i), stamps: p.stamps } : null
  })
  const pieces: PieceView[] = view
    ? view.game.seats.map((s, i) => ({ kind: s.piece as FigureKind, at: view.at[i]!, out: view.game.players[i]!.out > 0 }))
    : HUMANS.slice(0, count).map((h) => ({ kind: h.piece, at: 0, out: false }))

  const begin = (form: FormData) => {
    const { count, names: called } = asked(form)
    const names = keepNames((name, i) => called[i] ?? name)
    keepCount(count)
    setOther(null)
    played.current = { week: pool.week, deal }
    sound('unfold')
    start(seatTable(dealt, names, count, pickOpponents(dealt, 4 - count, seed), crypto.getRandomValues(new Uint32Array(1))[0]!))
    window.scrollTo({ top: 0 })
  }
  const keepCount = (n: number) => {
    setCount(n)
    save('count', n)
  }
  const keepNames = (change: (name: string, i: number) => string) => {
    const next = names.map(change)
    setNames(next)
    save('names', next)
    return next
  }
  const redeal = (n: number) => {
    setDeal(n)
    sound('unfold')
    history.replaceState(null, '', n === 1 ? location.pathname : `?deal=${n}`)
  }
  const fold = () => {
    save('game', null)
    setLeaving(false)
    setOpen(null)
    stop()
  }
  const toggleSound = () => {
    mute(!muted)
    setMuted(!muted)
    save('muted', !muted)
  }
  const toggleFast = () => {
    setFast(!fast)
    save('fast', !fast)
  }
  const press = (cell: number) => {
    // 장면이 넘어가는 동안 판을 누르면 땅문서를 열지 않고 장면만 넘긴다.
    if (view?.busy) return
    if (taxi && cell !== view.at[view.game.turn]) act({ type: 'ride', to: cell })
    else setOpen(cell)
  }

  return (
    <section ref={root} style={stageVars} className={`${styles.table} ${styles[phase] ?? ''}`} aria-label={`${region.nick} 먹자판`} data-phase={phase}>
      <Guide ref={guide} shop={firstShops[firstShops.length - 2]!} />
      <header className={styles.top}>
        <Logo small={view !== null} />
        {view === null ? (
          <div className={styles.picks}>
            <RegionPicker regions={regions} current={region.slug} menu={menu} />
            <MenuSwitch region={region.slug} menu={menu} />
          </div>
        ) : (
          <div className={styles.tools}>
            <button type="button" onClick={() => openGuide(guide)} aria-label="노는 법">
              <Help />
            </button>
            <button type="button" onClick={toggleFast} aria-pressed={fast} aria-label="빠르게 보기">
              <Fast />
            </button>
            <button type="button" onClick={toggleSound} aria-pressed={!muted} aria-label="소리">
              {muted ? <SoundOff /> : <SoundOn />}
            </button>
            <button type="button" onClick={() => setLeaving(true)} aria-label="판 접기">
              <Close />
            </button>
          </div>
        )}
        <h1 className={view === null ? styles.headline : 'sr'}>{headline}</h1>
      </header>

      <div className={styles.felt}>
        <Chopsticks className={styles.chopsticks} />
        <SojuGlass className={styles.glass} />
        <Cap className={styles.cap} />
        <Bill value={10_000} className={styles.bill} />
        <Bill value={50_000} className={styles.bill} />
        <Bill value={5_000} className={styles.bill} />

        <div className={styles.stage} onClick={view?.busy ? skip : undefined}>
          <Board
            shops={board.shops}
            salary={board.salary}
            marks={marks}
            lit={view && !over ? view.at[view.game.turn]! : null}
            choosing={taxi}
            onCell={press}
            onCenter={human && view.game.stage.name === 'roll' ? () => act({ type: 'roll' }) : undefined}
            className={styles.board}
            center={
              <div className={styles.center}>
                <p className={styles.nick}>{region.nick}</p>
                <p className={styles.edition}>
                  {menu === 'bap' ? '밥판' : '커피판'} {view ? played.current.deal : deal}호{view && !over && <b> · {view.game.round}/8라운드</b>}
                </p>
                {!view && <p className={styles.about}>12곳 모두 AI가 추천한 집입니다</p>}
              </div>
            }
          >
            <Pieces pieces={pieces} turn={view && !over ? view.game.turn : null} />
          </Board>
          <Dice dice={view?.game.dice ?? [3, 6]} throws={view?.throws ?? 0} rolling={view?.rolling ?? false} pace={view?.pace ?? 1} />
        </div>

        <div className={styles.side}>
          {view === null ? (
            <Setup
              rivals={rivals}
              names={names}
              count={count}
              deal={deal}
              other={other}
              onName={(i, name) => keepNames((n, j) => (j === i ? name : n))}
              onCount={keepCount}
              onDeal={redeal}
              onGuide={() => openGuide(guide)}
              onStart={begin}
            />
          ) : (
            <Panel
              view={view}
              models={models}
              human={human}
              onAct={act}
              onSkip={skip}
              onOpen={(shop) => setOpen(LAYOUT.findIndex((c) => c.kind === 'shop' && c.shop === shop))}
            />
          )}

          <p className={styles.source}>
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">
              출처: GenRank.com
            </a>{' '}
            · {weekText(view ? played.current.week : pool.week)} 측정
            <span data-state={pool.state}>
              {pool.state === 'checking' && ' · 새 측정이 나왔는지 확인하는 중'}
              {pool.state === 'live' && ' · 가장 최근 측정입니다'}
              {pool.state === 'saved' && ' · 지금은 GenRank.com에서 확인하지 못해 저장해 둔 판입니다'}
            </span>
            <br />
            땅값은 게임용 값입니다. 맛이나 품질 순위가 아닙니다.
          </p>
        </div>
      </div>

      {view?.card && <SayCard shop={board.shops[view.card.shop]!} wait={view.card.wait} onClose={skip} />}
      {open !== null && <CellDialog cell={open} nick={region.nick} board={board} game={view?.game ?? null} models={models} onClose={() => setOpen(null)} />}
      {leaving && (
        <div className={styles.veil} role="dialog" aria-modal="true" aria-label="판 접기">
          <div className={styles.ask}>
            <h2>이 판을 접을까요?</h2>
            <p>두던 판은 사라집니다.</p>
            <div>
              <button type="button" onClick={() => setLeaving(false)} autoFocus>
                계속 둔다
              </button>
              <button type="button" onClick={fold}>
                접는다
              </button>
            </div>
          </div>
        </div>
      )}
      {over && <Finale game={view.game} verdict={verdict(view.game)} region={region} menu={menu} week={played.current.week} onAgain={fold} />}
    </section>
  )
}
