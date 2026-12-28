'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { deal as dealBoard, LAYOUT } from '@/lib/board/deal'
import type { Menu, Shop } from '@/lib/board/pool'
import { dayText, todayKst } from '@/lib/day'
import { pickOpponents } from '@/lib/game/ai'
import { tollOf, verdict } from '@/lib/game/engine'
import { boardSeed, dealWith, HUMANS, seatTable } from '@/lib/game/table'
import { boardPath, resumePath, shopOf } from '@/lib/links'
import { setMuted, sound } from '@/lib/sound'
import { load, save, type SavedGame } from '@/lib/store'
import { Board, type Mark } from './Board'
import { CellDialog } from './CellDialog'
import { Dice } from './Dice'
import { Diary } from './Diary'
import type { FigureKind } from './Figure'
import { Guide, openGuide } from './Guide'
import { Logo, MenuSwitch, RegionPicker, type RegionLink } from './Header'
import { Close, Fast, Help, SoundOff, SoundOn } from './icons'
import { Panel } from './Panel'
import { Pieces, type PieceView } from './Pieces'
import { SayCard } from './SayCard'
import { Setup } from './Setup'
import { Source } from './Source'
import { stageVars } from './stage'
import { Steps } from './Steps'
import styles from './Table.module.css'
import { Bill, Cap, Chopsticks, SojuGlass } from './Things'
import { useFreshPool } from './useFreshPool'
import { useGame } from './useGame'
import { put, useShelf } from './useShelf'
import { useToday } from './useToday'

/** 결말에만 쓰는 글꼴과 코드는 판이 끝날 때 받는다. */
const Finale = dynamic(() => import('./Finale'), { ssr: false })

export interface TableProps {
  /** 이 쪽의 제목 */
  headline: string
  region: { slug: string; nick: string }
  /** 동네를 고르지 않고 연 첫 쪽 */
  home: boolean
  regions: RegionLink[]
  menu: Menu
  week: string
  /** 쪽을 만든 날. 오늘의 판은 날마다 0시에 바뀐다 */
  day: string
  shops: Shop[]
  /** 이번 주에 질문을 받은 AI */
  models: string[]
}

/** 화면에서 고른 인원과 적은 이름 */
const asked = (form: FormData) => ({ count: Number(form.get('count')) || 1, names: form.getAll('name').map(String) })

/** 제목의 길이를 글자 크기로 나눈 값. 한글은 0.93, 빈칸과 문장 부호는 0.28로 어림한다. */
const wide = (text: string) => [...text].reduce((sum, c) => sum + (/[가-힣]/.test(c) ? 0.93 : 0.28), 0).toFixed(2)

/** 하루의 첫 판이 오늘의 판이다. '다른 가게로'를 누르면 번호가 는다. */
const editionOf = (menu: Menu, deal: number) => `${deal === 1 ? '오늘의 ' : ''}${menu === 'bap' ? '밥판' : '커피판'}${deal === 1 ? '' : ` ${deal}호`}`

/** 새로고침하거나 다른 앱에 다녀와도 이 시간 안이면 두던 판으로 바로 돌아온다. */
const COME_BACK = 3 * 60 * 60 * 1000

export function Table({ headline, region, home, regions, menu, week: firstWeek, day: firstDay, shops: firstShops, models }: TableProps) {
  const day = useToday(firstDay)
  const pool = useFreshPool(region.slug, menu, { week: firstWeek, shops: firstShops })
  const [deal, setDeal] = useState(1)
  const [names, setNames] = useState<string[]>(['', '', '', ''])
  const [count, setCount] = useState(1)
  const [muted, mute] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [other, setOther] = useState<SavedGame | null>(null)
  const played = useRef({ week: firstWeek, day: firstDay, deal: 1 })
  const form = useRef<HTMLFormElement>(null)
  const guide = useRef<HTMLDialogElement>(null)

  const { view, start, stop, act, skip, fast, setFast } = useGame((game) => {
    save('game', { region: region.slug, nick: region.nick, menu, ...played.current, game, at: Date.now() })
  })

  useEffect(() => {
    const query = new URLSearchParams(location.search)
    const n = Number(query.get('deal'))
    if (Number.isInteger(n) && n > 1 && n < 1000) setDeal(n)
    // 가게 쪽에서 건너왔으면 그 가게가 나오는 판을 깐다
    const wanted = query.get('with')
    const shop = wanted && shopOf({ bap: [], coffee: [], [menu]: firstShops }, region.slug, wanted)?.shop
    if (shop) setDeal(dealWith(firstShops, shop.slug, (n) => boardSeed(region.slug, todayKst(), menu, n)))
    // 스크립트가 켜지기 전에 고르고 적은 것이 있으면 저장해 둔 것보다 먼저다
    const early = asked(new FormData(form.current ?? undefined))
    setNames((load('names') ?? ['', '', '', '']).map((name, i) => early.names[i] || name))
    setCount(early.count > 1 ? early.count : (load('count') ?? 1))
    const quiet = load('muted') ?? false
    mute(quiet)
    setMuted(quiet)
    setFast(load('fast') ?? false)
    const before = load('game')
    if (!before) return
    if (before.region === region.slug && before.menu === menu && (query.has('resume') || Date.now() - before.at < COME_BACK)) {
      played.current = { week: before.week, day: before.day ?? before.week, deal: before.deal }
      if (query.has('resume')) history.replaceState(null, '', location.pathname)
      start(before.game)
    } else setOther(before)
  }, [region.slug, menu, firstShops, start, setFast])

  const seed = boardSeed(region.slug, day, menu, deal)
  const dealt = useMemo(() => dealBoard(pool.shops, seed), [pool.shops, seed])
  const rivals = useMemo(() => pickOpponents(dealt, 4 - count, seed), [dealt, count, seed])
  const board = view?.game.board ?? dealt
  const over = view !== null && view.game.stage.name === 'over' && !view.busy
  const phase = view === null ? 'setup' : over ? 'over' : 'play'
  const human = view !== null && !view.busy && view.game.seats[view.game.turn]!.kind === 'human'
  const taxi = human && view.game.stage.name === 'taxi'
  const knows = useShelf('guide')
  const last = useShelf('last')
  const back = other
    ? { href: resumePath(other.region, other.menu), text: `${other.nick} 판 이어서 하기`, unfinished: true }
    : home && last && (last.region !== region.slug || last.menu !== menu)
      ? { href: boardPath(last.region, last.menu), text: `지난번에 둔 ${last.nick} ${last.menu === 'bap' ? '밥판' : '커피판'}으로 가기`, unfinished: false }
      : null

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
    put('last', { region: region.slug, nick: region.nick, menu })
    played.current = { week: pool.week, day, deal }
    sound('unfold')
    start(seatTable(dealt, names, count, pickOpponents(dealt, 4 - count, seed), crypto.getRandomValues(new Uint32Array(1))[0]!))
    // 주사위를 눌러 시작했으니 첫 주사위도 바로 굴린다
    act({ type: 'roll' })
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

  const source = <Source nick={region.nick} week={view ? played.current.week : pool.week} state={pool.state} trouble={pool.trouble} onRetry={pool.retry} />
  const fine = <p className={styles.fine}>땅값은 게임용 값입니다. 맛이나 품질 순위가 아닙니다.</p>

  return (
    <section style={stageVars} className={`${styles.table} ${styles[phase] ?? ''}`} aria-label={`${region.nick} 먹자판`} data-phase={phase}>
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
        <h1 className={view === null ? styles.headline : 'sr'} style={{ '--em': wide(headline) } as React.CSSProperties}>
          <b>{headline}</b> <span>{menu === 'bap' ? 'AI가 추천한 맛집으로 하는 밥값 내기 보드게임' : 'AI가 추천한 카페로 하는 커피값 내기 보드게임'}</span>
        </h1>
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
            onCenter={view === null ? () => form.current?.requestSubmit() : human && view.game.stage.name === 'roll' ? () => act({ type: 'roll' }) : undefined}
            className={styles.board}
            center={
              <div className={styles.center}>
                <p className={styles.nick}>{region.nick}</p>
                <p className={styles.edition}>
                  {editionOf(menu, view ? played.current.deal : deal)}
                  {view ? !over && <b> · {view.game.round}/8라운드</b> : ` · ${dayText(day)}`}
                </p>
                {!view && <p className={styles.about}>주사위를 누르면 시작합니다</p>}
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
              ref={form}
              rivals={rivals}
              names={names}
              count={count}
              deal={deal}
              back={back}
              onName={(i, name) => keepNames((n, j) => (j === i ? name : n))}
              onCount={keepCount}
              onDeal={redeal}
              onStart={begin}
            >
              {source}
            </Setup>
          ) : (
            <>
              <Panel
                view={view}
                models={models}
                human={human}
                onAct={act}
                onSkip={skip}
                onOpen={(shop) => setOpen(LAYOUT.findIndex((c) => c.kind === 'shop' && c.shop === shop))}
              />
              <div className={styles.below}>{source}</div>
              {fine}
            </>
          )}
        </div>

        {view === null && (
          <div className={styles.more}>
            {knows && (
              <button type="button" className={styles.how} onClick={() => openGuide(guide)}>
                노는 법
              </button>
            )}
            <Steps shop={firstShops[firstShops.length - 2]!} onMore={() => openGuide(guide)} className={knows ? styles.known : ''} />
            <Diary region={region} shops={pool.shops} />
          </div>
        )}
        {view === null && fine}
      </div>

      {view?.card && <SayCard shop={board.shops[view.card.shop]!} wait={view.card.wait} onClose={skip} />}
      {open !== null && <CellDialog cell={open} region={region} board={board} game={view?.game ?? null} models={models} onClose={() => setOpen(null)} />}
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
