'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { faceOf } from '@/lib/ais'
import { deal as dealBoard, LAYOUT, SHOP_CELLS } from '@/lib/board/deal'
import type { Menu, Shop } from '@/lib/board/pool'
import { countOf, slipsOf } from '@/lib/board/slips'
import { todayKst } from '@/lib/day'
import { josa, native, percent } from '@/lib/format'
import { pickOpponents } from '@/lib/game/ai'
import { oddsOf, tollOf, verdict } from '@/lib/game/engine'
import { matchOf, matchTable } from '@/lib/game/match'
import { boardSeed, dealWith, fillNames, HUMANS, seatTable } from '@/lib/game/table'
import { guessFor, type Guess } from '@/lib/guess'
import { lastPayer, paidText } from '@/lib/ledger'
import { boardPath, questionPage, resumePath, shopOf, shopPage } from '@/lib/links'
import { setMuted, sound } from '@/lib/sound'
import { load, save, type SavedGame, type Treat } from '@/lib/store'
import { Board, type Mark } from './Board'
import { CellDialog } from './CellDialog'
import type { FigureKind } from './Figure'
import { Guide, openGuide } from './Guide'
import { Logo, MenuSwitch, RegionPicker, type RegionLink } from './Header'
import { Close, Fast, Help, SoundOff, SoundOn } from './icons'
import { MatchDay } from './MatchDay'
import { Owed } from './Owed'
import { Panel } from './Panel'
import { Pieces, type PieceView } from './Pieces'
import { Setup } from './Setup'
import { Shelf } from './Shelf'
import { Source } from './Source'
import { Steps } from './Steps'
import styles from './Table.module.css'
import { useFreshPool } from './useFreshPool'
import { useGame } from './useGame'
import { put, useShelf } from './useShelf'
import { useToday } from './useToday'
import { Week } from './Week'

/** 결말에만 쓰는 글꼴과 코드는 판이 끝날 때 받는다. */
const Finale = dynamic(() => import('./Finale'), { ssr: false })

export interface TableProps {
  /** 누가 언제 이 판을 펴는지 */
  scene: string
  region: { slug: string; nick: string }
  /** 동네를 고르지 않고 연 첫 쪽 */
  home: boolean
  regions: RegionLink[]
  menu: Menu
  /** 이 판을 깐 질문의 GenRank.com 주소 */
  question: string | undefined
  week: string
  /** 쪽을 만든 날. 오늘의 판은 날마다 0시에 바뀐다 */
  day: string
  shops: Shop[]
  /** 이번 주에 질문을 받은 AI */
  models: string[]
}

/** 화면에서 고른 AI와 인원, 적은 이름 */
const asked = (form: FormData) => ({ ai: String(form.get('ai') ?? ''), count: Number(form.get('count')) || 1, names: form.getAll('name').map(String) })

const NONE: Treat[] = []
const NO_GUESS: Guess[] = []

/** 새로고침하거나 다른 앱에 다녀와도 이 시간 안이면 두던 판으로 바로 돌아온다. */
const COME_BACK = 3 * 60 * 60 * 1000

export function Table({ scene, region, home, regions, menu, question, week: firstWeek, day: firstDay, shops: firstShops, models }: TableProps) {
  const day = useToday(firstDay)
  const pool = useFreshPool(region.slug, menu, { week: firstWeek, shops: firstShops })
  const [deal, setDeal] = useState(1)
  const [names, setNames] = useState<string[]>(['', '', '', ''])
  const [count, setCount] = useState(1)
  const [ai, setAi] = useState(models[0]!)
  const [muted, mute] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [watching, setWatching] = useState(false)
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
    if (early.ai) setAi(early.ai)
    const quiet = load('muted') ?? false
    mute(quiet)
    setMuted(quiet)
    setFast(load('fast') ?? false)
    if (query.has('watch')) {
      history.replaceState(null, '', location.pathname)
      setWatching(true)
      start(matchTable(firstShops, models, { region: region.slug, day: todayKst(), menu }), true)
    }
    const before = load('game')
    if (!before) return
    if (!query.has('watch') && before.region === region.slug && before.menu === menu && (query.has('resume') || Date.now() - before.at < COME_BACK)) {
      played.current = { week: before.week, day: before.day ?? before.week, deal: before.deal }
      if (query.has('resume')) history.replaceState(null, '', location.pathname)
      start(before.game)
    } else setOther(before)
  }, [region.slug, menu, firstShops, models, start, setFast])

  const seed = boardSeed(region.slug, day, menu, deal)
  const dealt = useMemo(() => dealBoard(pool.shops, seed), [pool.shops, seed])
  const rivals = useMemo(() => pickOpponents(dealt, 4 - count, seed), [dealt, count, seed])
  const match = useMemo(() => matchOf(pool.shops, models, { region: region.slug, day, menu }), [pool.shops, models, region.slug, day, menu])
  const board = view?.game.board ?? dealt
  const over = view !== null && view.game.stage.name === 'over' && !view.busy
  const phase = view === null ? 'setup' : over ? 'over' : 'play'
  const seat = view?.game.seats[view.game.turn]
  const human = view !== null && !view.busy && seat!.kind === 'human'
  const taxi = human && view.game.stage.name === 'taxi'
  const asking = view === null || (human && view.game.stage.name === 'ask')

  const knows = useShelf('guide')
  const last = useShelf('last')
  const treats = useShelf('treats') ?? NONE
  const payer = lastPayer(treats)
  const first = count > 1 && payer && fillNames(names, count).includes(payer) ? payer : null
  /** 어제 찍어 둔 오늘의 AI */
  const told = guessFor(useShelf('guesses') ?? NO_GUESS, { region: region.slug, menu }, day)
  const back = other
    ? { href: resumePath(other.region, other.menu), text: `${other.nick} 판 이어서 하기` }
    : home && last && (last.region !== region.slug || last.menu !== menu)
      ? { href: boardPath(last.region, last.menu), text: `지난번에 둔 ${last.nick} ${last.menu === 'bap' ? '밥판' : '커피판'}으로 가기` }
      : told?.payer
        ? { href: '#week', text: `${told.payer === told.ai ? '맞혔습니다!' : '빗나갔습니다.'} 오늘은 ${josa(faceOf(told.payer).short, '이/가')} 쏩니다` }
        : null

  // 이 판의 집을 하나도 모르는 AI에게는 물을 수 없다
  const knowing = (m: string) => countOf(slipsOf(board.shops, m)) > 0
  const mine = knowing(ai) ? ai : (models.find(knowing) ?? ai)
  const chosen = seat?.kind === 'ai' ? seat.ai! : mine
  const risk =
    view && asking && view.game.plots.some((p) => p.owner >= 0)
      ? Object.fromEntries(
          models.map((m) => {
            const { all, others } = oddsOf(view.game, m)
            return [m, all ? others / all : 0]
          }),
        )
      : undefined
  const shaking = view?.answer?.step === 'shake'
  // 고르는 동안과 통을 흔드는 동안에만 칸마다 나올 확률을 적는다
  const slips = asking || shaking || (view?.busy && !view.answer && seat?.kind === 'ai') ? slipsOf(board.shops, view?.answer?.ai ?? chosen) : null
  /** 판 바로 아래 한 줄. 지금 보이는 숫자가 무엇인지 적고, 그 답이 실린 쪽으로 잇는다 */
  const said = view?.answer?.step === 'open' && view.answer.shop !== null ? view.answer : null
  const saidSlips = said?.ai && slipsOf(board.shops, said.ai)
  const { short } = faceOf(said?.ai ?? chosen)
  const caption = said
    ? saidSlips
      ? `${josa(short, '이/가')} ${countOf(saidSlips)}번 중 ${saidSlips[said.shop!]}번 댄 집`
      : `AI ${native(board.shops[said.shop!]!.ais.length)} 곳이 4주 동안 ${board.shops[said.shop!]!.times}번 댄 집`
    : risk
      ? `${short}, 남의 가게에 설 확률 ${percent(risk[chosen]!, 1)}`
      : slips && !shaking
        ? `%는 ${josa(short, '이/가')} 4주 동안 댄 비율`
        : '\u00a0'
  const source = said ? shopPage(board.shops[said.shop!]!.slug) : slips && !shaking && question ? questionPage(question) : null

  const marks = view?.game.plots.map((p, i): Mark | undefined => {
    const owner = view.game.seats[p.owner]
    return (
      owner && {
        owner: owner.piece as FigureKind,
        ownerName: owner.name,
        toll: tollOf(view.game, i),
        stamps: p.stamps,
        home: view.at[p.owner] === SHOP_CELLS[i],
      }
    )
  })
  const pieces: PieceView[] = view
    ? view.game.seats.map((s, i) => ({ kind: s.piece as FigureKind, at: view.at[i]!, out: view.game.players[i]!.out > 0 }))
    : HUMANS.slice(0, count).map((h) => ({ kind: h.piece, at: 0, out: false }))

  /** 새 판을 편다. 첫 화면에서 AI를 골라 물었으면 그 답부터 듣는다. */
  const begin = (count: number, names: string[], ai?: string) => {
    setWatching(false)
    setOther(null)
    put('last', { region: region.slug, nick: region.nick, menu })
    played.current = { week: pool.week, day, deal }
    start(seatTable(dealt, names, count, pickOpponents(dealt, 4 - count, seed), crypto.getRandomValues(new Uint32Array(1))[0]!, payer))
    if (ai) act({ type: 'ask', ai })
    else sound('unfold')
    window.scrollTo({ top: 0 })
  }
  const submit = (form: FormData) => {
    const { ai, count, names: called } = asked(form)
    keepCount(count)
    begin(
      count,
      keepNames((name, i) => called[i] ?? name),
      ai && knowing(ai) ? ai : mine,
    )
  }
  /** AI끼리 둔 오늘의 판을 처음부터 다시 본다 */
  const watch = () => {
    setWatching(true)
    sound('unfold')
    start(match.opening, true)
    window.scrollTo({ top: 0 })
  }
  /** 다시 보던 대국을 덮는다. 두던 판이 있으면 그대로 남는다. */
  const leave = () => {
    setWatching(false)
    setOpen(null)
    stop()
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

  const credit = (
    <Source
      question={question}
      nick={region.nick}
      week={view ? played.current.week : pool.week}
      state={pool.state}
      trouble={pool.trouble}
      onRetry={pool.retry}
    />
  )
  const [champion, loser] = [match.winner, match.payer].map((s) => match.opening.seats[s]!.name) as [string, string]
  const sample = firstShops[firstShops.length - 2]!

  return (
    <section className={`${styles.table} ${styles[phase] ?? ''}`} aria-label={`${region.nick} 먹자판`} data-phase={phase}>
      <Guide ref={guide} shop={sample} />
      <div className={styles.game}>
        <header className={styles.top}>
          <Logo small={view !== null} />
          {view === null ? (
            <div className={styles.picks}>
              <RegionPicker regions={regions} current={region.slug} menu={menu} />
              <MenuSwitch region={region.slug} menu={menu} />
            </div>
          ) : (
            <>
              <p className={styles.round}>
                <span>{watching ? 'AI 대국' : region.nick} </span>
                <b>
                  {view.game.round}/8<i>라운드</i>
                </b>
              </p>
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
                <button type="button" onClick={() => (watching ? leave() : setLeaving(true))} aria-label="판 접기">
                  <Close />
                </button>
              </div>
            </>
          )}
        </header>

        <div className={view === null ? styles.intro : 'sr'}>
          <h1>
            AI를 주사위로 쓰는 {!home && <span className={styles.place}>{region.nick} </span>}
            {menu === 'bap' ? '밥값' : '커피값'} 내기
          </h1>
          {view === null && (
            <Owed
              fallback={
                back ? (
                  <a className={styles.back} href={back.href}>
                    {back.text}
                  </a>
                ) : (
                  <p>{scene}</p>
                )
              }
            />
          )}
        </div>

        <div className={styles.stage} onClick={view?.busy ? skip : undefined}>
          <Board
            shops={board.shops}
            salary={board.salary}
            marks={marks}
            slips={slips}
            shaking={shaking}
            lit={view && !over ? view.at[view.game.turn]! : null}
            choosing={taxi}
            onCell={press}
            className={styles.board}
            center={
              <Shelf
                title={over ? '판이 끝났습니다' : taxi ? '어디로 갈까요?' : seat?.kind === 'ai' ? `${seat.name} 차례` : '누구에게 물을까요?'}
                shops={board.shops}
                models={models}
                chosen={taxi ? null : chosen}
                risk={risk}
                answer={view?.answer ?? null}
                seal={view?.seal ?? null}
                seated={view?.game.seats.flatMap((s) => s.ai ?? [])}
                onChoose={asking ? setAi : undefined}
                onAsk={view === null ? () => form.current?.requestSubmit() : asking ? () => act({ type: 'ask', ai: chosen }) : undefined}
              />
            }
          >
            <Pieces pieces={pieces} turn={view && !over ? view.game.turn : null} />
          </Board>
          <p className={styles.caption}>
            <span>{caption}</span>
            {source && (
              <a href={source} target="_blank" rel="noreferrer">
                GenRank.com 답변
              </a>
            )}
          </p>
        </div>

        <div className={styles.side}>
          {view === null ? (
            <Setup
              ref={form}
              chosen={chosen}
              rivals={rivals}
              names={names}
              count={count}
              deal={deal}
              first={first}
              ledger={count > 1 && treats.some((t) => t.payer) ? paidText(treats, Date.now()) : null}
              unfinished={other !== null}
              onName={(i, name) => keepNames((n, j) => (j === i ? name : n))}
              onCount={keepCount}
              onDeal={redeal}
              onStart={submit}
            >
              {credit}
            </Setup>
          ) : (
            <>
              <Panel
                view={
                  over && watching ? { ...view, focus: match.shop, line: { text: `${champion} 1등, ${josa(loser, '이/가')} 쏩니다`, tone: 'plain' } } : view
                }
                models={models}
                human={human}
                chosen={chosen}
                watch={
                  watching &&
                  (over ? (
                    <>
                      <button type="button" data-go="again" onClick={() => begin(count, names)}>
                        나도 한 판
                      </button>
                      <button type="button" onClick={() => (flushSync(leave), document.getElementById('match')!.scrollIntoView())}>
                        각서 보기
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => start(match.game, true)}>
                      결과 바로 보기
                    </button>
                  ))
                }
                onAct={act}
                onSkip={skip}
                onOpen={(shop) => setOpen(LAYOUT.findIndex((c) => c.kind === 'shop' && c.shop === shop))}
              />
              {credit}
            </>
          )}
          <p className={styles.fine}>땅값은 게임용 값입니다. 맛이나 품질 순위가 아닙니다.</p>
        </div>
      </div>

      {view === null && (
        <div className={styles.below}>
          <Week region={region} menu={menu} day={day} shops={pool.shops} models={models} settled={pool.state !== 'checking'} />
          {knows ? (
            <button type="button" className={styles.how} onClick={() => openGuide(guide)}>
              노는 법
            </button>
          ) : (
            <Steps shop={sample} onMore={() => openGuide(guide)} />
          )}
          <MatchDay region={region} menu={menu} week={pool.week} day={day} models={models} match={match} onWatch={watch} />
        </div>
      )}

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
      {over && !watching && <Finale game={view.game} verdict={verdict(view.game)} region={region} menu={menu} week={played.current.week} onAgain={fold} />}
    </section>
  )
}
