'use client'

import '@fontsource/song-myung/400.css'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { faceOf } from '@/lib/ais'
import { deal as dealBoard, type Board as BoardData } from '@/lib/board/deal'
import type { Menu, Shop } from '@/lib/board/pool'
import { josa, weekText, won } from '@/lib/format'
import { MAX_STAMPS, partyFee, ROUNDS, tollAt } from '@/lib/game/engine'
import { boardSeed, HUMANS } from '@/lib/game/table'
import { Board, TIERS } from '../Board'
import { Callers } from '../Deed'
import { Figure, type FigureKind } from '../Figure'
import { Again } from '../icons'
import { Sign } from '../Sign'
import { Bill, type BillValue } from '../Things'
import { PaperDie } from './PaperDie'
import styles from './Sheets.module.css'

const STREETS = { yellow: '노랑', green: '초록', blue: '파랑', red: '빨강' } as const

/** 한 장에 들어가는 지폐. 가로 네 장, 세로 열두 줄이다. */
const MONEY: [BillValue, number][] = [
  [50_000, 8],
  [10_000, 20],
  [5_000, 8],
  [1_000, 12],
]

export interface SheetsProps {
  region: { slug: string; nick: string }
  menu: Menu
  week: string
  shops: Shop[]
  models: string[]
  /** 새 판을 볼 수 있는 주소와 그 QR 그림 */
  address: string
  qr: { size: number; path: string }
}

export function Sheets({ region, menu, week, shops, models, address, qr }: SheetsProps) {
  const [deal, setDeal] = useState(1)
  useEffect(() => {
    const n = Number(new URLSearchParams(location.search).get('deal'))
    if (Number.isInteger(n) && n > 1 && n < 1000) setDeal(n)
  }, [])
  const board = useMemo(() => dealBoard(shops, boardSeed(region.slug, week, menu, deal)), [shops, region.slug, week, menu, deal])
  const redeal = () => {
    setDeal(deal + 1)
    history.replaceState(null, '', `?deal=${deal + 1}`)
  }
  const name = `${region.nick} ${menu === 'bap' ? '밥판' : '커피판'} ${deal}호`
  const source = `출처: GenRank.com, ${weekText(week)} 측정`

  return (
    <>
      <div className={styles.bar}>
        <button type="button" className={styles.go} onClick={() => window.print()}>
          다섯 장 인쇄하기
        </button>
        <button type="button" className={styles.redeal} onClick={redeal}>
          <Again />
          다른 가게로
        </button>
      </div>

      <div className={styles.sheets}>
        <Sheet title="1. 판" name={name} source={source}>
          <Board
            shops={board.shops}
            salary={board.salary}
            className={styles.board}
            center={
              <div className={styles.center}>
                <p className={styles.nick}>{region.nick}</p>
                <p className={styles.edition}>먹자판 {name.split(' ').slice(1).join(' ')}</p>
                <p className={styles.deck}>
                  한마디 카드
                  <br />
                  엎어 두는 자리
                </p>
              </div>
            }
          />
          <div className={styles.rules}>
            <Rules board={board} />
            <div className={styles.qr}>
              <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={`${address} 주소가 담긴 QR`}>
                <path d={qr.path} />
              </svg>
              <p>
                매주 바뀌는 {region.nick} 새 판
                <br />
                {address.replace(/^https?:\/\//, '')}
              </p>
            </div>
          </div>
        </Sheet>

        <Sheet title="2. 땅문서" name={name} source={source} note="점선을 따라 자릅니다. 단골 도장을 받으면 동그라미를 칠하고 그 아래 밥값을 받습니다.">
          <div className={styles.deeds}>
            {board.shops.map((s) => (
              <PaperDeed key={s.slug} shop={s} models={models} />
            ))}
          </div>
        </Sheet>

        <Sheet title="3. 한마디 카드와 각서" name={name} source={source} note="AI가 답변에서 한 말입니다. 틀릴 수 있습니다.">
          <div className={styles.cards}>
            {board.shops.map((s) => (
              <div key={s.slug} className={styles.card}>
                <i aria-hidden="true">“</i>
                <p>{s.quotes[0]?.text ?? '이 동네에서 자주 이름이 나오는 집입니다.'}</p>
                <b>{josa(s.sign, '으로/로')} 간다</b>
              </div>
            ))}
          </div>
          <Pledge nick={region.nick} menu={menu} />
        </Sheet>

        <Sheet title="4. 말과 주사위" name={name} source={source} note="말은 가운데를 접어 세우고, 주사위는 날개에 풀칠해 붙입니다. 두꺼운 종이가 좋습니다.">
          <div className={styles.pawns}>
            {HUMANS.map((h) => (
              <Pawn key={h.piece} kind={h.piece} name={h.name} />
            ))}
            {models.slice(0, 6).map((m) => (
              <Pawn key={m} kind={faceOf(m).can} name={faceOf(m).short} />
            ))}
          </div>
          <div className={styles.dice}>
            <PaperDie />
            <PaperDie />
          </div>
        </Sheet>

        <Sheet title="5. 돈" name={name} source={source} note="넷이 하면 두 장 뽑는 편이 넉넉합니다.">
          <div className={styles.money}>{MONEY.flatMap(([value, n]) => Array.from({ length: n }, (_, i) => <Bill key={`${value}-${i}`} value={value} />))}</div>
        </Sheet>
      </div>
    </>
  )
}

function Sheet({ title, name, source, note, children }: { title: string; name: string; source: string; note?: string; children: ReactNode }) {
  return (
    <section className={styles.sheet} data-sheet aria-label={title}>
      <header>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </header>
      {children}
      <footer>
        <span>{name}</span>
        <span>{source}</span>
      </footer>
    </section>
  )
}

function Rules({ board }: { board: BoardData }) {
  return (
    <ol className={styles.how}>
      <li>
        저마다 <b>{won(board.cash)}</b>을 받습니다. 둘째 자리부터는 1만원씩 더 받습니다. 주사위 두 개를 굴려 화살표 쪽으로 가고, 같은 눈이면 한 번 더 굴립니다.
      </li>
      <li>빈 가게에 서면 땅값을 내고 땅문서를 가져올 수 있습니다. 남의 가게에 서면 땅문서에 적힌 밥값을 냅니다.</li>
      <li>내 가게에 다시 서면 단골 도장을 하나 받습니다. 같은 색 세 집을 모으면 밥값이 두 배입니다.</li>
      <li>
        <b>한마디</b>는 카드를 뒤집어 그 가게로, <b>택시</b>는 아무 칸으로 갑니다. <b>웨이팅</b>은 한 번 쉬고, <b>회식</b>은 모두에게서 {won(partyFee(board))}씩
        걷습니다.
      </li>
      <li>출발을 지날 때마다 월급 {won(board.salary)}을 받습니다. 돈이 모자라면 가게를 반값에 되팔고, 그래도 모자라면 꼴찌입니다.</li>
      <li>
        {ROUNDS}라운드가 끝나면 돈과 땅값을 더합니다. <b>1등이 자기 가게에서 오늘 갈 집을 고르고, 꼴찌가 각서에 지장을 찍습니다.</b>
      </li>
      <li>빈자리에는 통조림 말을 앉히세요. 통조림은 땅문서에 제 그림이 진하게 찍힌 집만 삽니다.</li>
    </ol>
  )
}

function PaperDeed({ shop, models }: { shop: Shop; models: string[] }) {
  const tier = TIERS[shop.tier]
  return (
    <div className={styles.deed} style={{ '--c': `var(--${tier})`, '--on': tier === 'yellow' ? 'var(--ink)' : '#fff' } as CSSProperties}>
      <p className={styles.street}>
        <span>{STREETS[tier]} 골목</span>
        <span>땅값 {won(shop.price)}</span>
      </p>
      <div className={styles.name}>
        <Sign text={shop.sign} />
      </div>
      <div className={styles.tolls}>
        {Array.from({ length: MAX_STAMPS + 1 }, (_, n) => (
          <span key={n}>
            {n === 0 ? '밥값' : <i />}
            <b>{won(tollAt(shop, n))}</b>
          </span>
        ))}
      </div>
      <p className={styles.callers}>
        <Callers shop={shop} models={models} />
        {models.length}곳 중 {shop.ais.length}곳이 부른 집
      </p>
      {shop.quotes[0] && <p className={styles.quote}>“{shop.quotes[0].text}”</p>}
    </div>
  )
}

/** 가운데를 접으면 앞뒤로 같은 그림이 서는 종이 말 */
const Pawn = ({ kind, name }: { kind: FigureKind; name: string }) => (
  <div className={styles.pawn}>
    <div className={styles.behind}>
      <Figure kind={kind} />
    </div>
    <div className={styles.front}>
      <Figure kind={kind} />
    </div>
    <p>{name}</p>
  </div>
)

const Pledge = ({ nick, menu }: { nick: string; menu: Menu }) => (
  <div className={styles.pledge}>
    <h3>각 서</h3>
    <p>
      본인 <u /> 는 {nick} 먹자판에서 꼴찌를 하였으므로, 1등 <u /> 이 고른 <u className={styles.long} /> 에서 {menu === 'bap' ? '밥값' : '커피값'}을 모두 낼
      것을 약속합니다.
    </p>
    <div>
      <p>
        20 <u className={styles.short} /> 년 <u className={styles.short} /> 월 <u className={styles.short} /> 일
        <br />
        서약인 <u />
      </p>
      <span>지장</span>
    </div>
  </div>
)
