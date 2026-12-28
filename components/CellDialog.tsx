'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { faceOf } from '@/lib/ais'
import { LAYOUT, type Board } from '@/lib/board/deal'
import { won } from '@/lib/format'
import { MAX_STAMPS, partyFee, tollOf, type Game } from '@/lib/game/engine'
import { kakaoMap, naverMap, questionPage, shopPage } from '@/lib/links'
import { CORNERS } from './Board'
import styles from './CellDialog.module.css'
import { Callers, priceSum, Signboard } from './Deed'
import { Figure } from './Figure'
import { Close } from './icons'

const ASKED: Record<string, string> = {
  'places-dining': '맛집',
  'places-dining-korean': '한식',
  'places-dining-western': '양식',
  'places-dining-chinese': '중식',
  'places-dining-japanese': '일식',
  'places-cafes': '카페',
}

interface Props {
  cell: number
  board: Board
  game: Game | null
  models: string[]
  onClose: () => void
}

/** 칸을 누르면 열리는 땅문서. 근거 문장과 GenRank.com 원문으로 가는 길이 여기 있다. */
export function CellDialog({ cell, board, game, models, onClose }: Props) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => box.current?.showModal(), [])
  const c = LAYOUT[cell]!

  return (
    <dialog ref={box} className={styles.box} onClose={onClose} onClick={(e) => e.target === box.current && box.current?.close()}>
      <div className={styles.paper}>
        <button type="button" className={styles.close} onClick={() => box.current?.close()} aria-label="닫기">
          <Close />
        </button>
        {c.kind === 'shop' ? (
          <ShopDeed board={board} index={c.shop} game={game} models={models} />
        ) : (
          <Rule title={c.kind === 'card' ? '한마디' : CORNERS[c.corner].name}>{ruleOf(cell, board)}</Rule>
        )}
      </div>
    </dialog>
  )
}

const Rule = ({ title, children }: { title: string; children: ReactNode }) => (
  <>
    <h2 className={styles.title}>{title}</h2>
    <p>{children}</p>
  </>
)

function ruleOf(cell: number, board: Board): string {
  const c = LAYOUT[cell]!
  if (c.kind === 'card') return '카드를 한 장 뒤집습니다. AI가 어느 가게를 소개한 문장이 적혀 있고, 그 가게로 갑니다.'
  if (c.kind === 'shop') return ''
  return {
    start: `지나갈 때마다 월급 ${won(board.salary)}을 받습니다.`,
    wait: '이름 난 집은 줄을 섭니다. 다음 차례를 한 번 쉽니다.',
    party: `회식비를 걷습니다. 모두에게서 ${won(partyFee(board))}씩 받습니다.`,
    taxi: '타고 싶은 칸을 골라 바로 갑니다.',
  }[c.corner]
}

function ShopDeed({ board, index, game, models }: { board: Board; index: number; game: Game | null; models: string[] }) {
  const shop = board.shops[index]!
  const plot = game?.plots[index]
  const owner = plot && game?.seats[plot.owner]
  const half = Math.round((shop.price * 0.5) / 1000) * 1000
  return (
    <>
      <div className={styles.head}>
        <Signboard shop={shop} className={styles.sign} />
        <div>
          <h2 className={styles.title}>{shop.name}</h2>
          <p className={styles.meta}>
            {shop.kind}
            {shop.fresh && <b>이번 주에 처음 불린 집</b>}
          </p>
          <Callers shop={shop} models={models} />
          <p className={styles.sum}>
            땅값 {won(shop.price)}
            <br />= {priceSum(shop)}
          </p>
        </div>
      </div>

      {shop.quotes.length > 0 && (
        <ul className={styles.quotes}>
          {shop.quotes.map((q) => (
            <li key={q.ai}>
              <Figure kind={faceOf(q.ai).can} />
              <div>
                <p>“{q.text}”</p>
                <a href={questionPage(q.q)} target="_blank" rel="noreferrer">
                  {faceOf(q.ai).name}, {ASKED[q.q.split('--')[0]!] ?? '맛집'} 질문의 답변 보기
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      <table className={styles.tolls}>
        <caption>{owner ? `${owner.name}의 가게. 지금 밥값 ${won(tollOf(game!, index))}` : '남이 서면 받는 밥값'}</caption>
        <tbody>
          <tr>
            {Array.from({ length: MAX_STAMPS + 1 }, (_, n) => (
              <th key={n} scope="col">
                {n === 0 ? '기본' : `도장 ${n}`}
              </th>
            ))}
          </tr>
          <tr>
            {Array.from({ length: MAX_STAMPS + 1 }, (_, n) => (
              <td key={n}>{won(Math.round((half * (1 + n / 2)) / 1000) * 1000)}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className={styles.small}>같은 색 세 집을 모두 가지면 두 배입니다.</p>

      <p className={styles.links}>
        <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
          GenRank.com에서 이 가게 보기
        </a>
        <a href={naverMap(shop.name)} target="_blank" rel="noreferrer">
          네이버 지도
        </a>
        <a href={kakaoMap(shop.name)} target="_blank" rel="noreferrer">
          카카오맵
        </a>
      </p>
      <p className={styles.small}>AI가 한 말을 그대로 옮긴 것이라 틀릴 수 있습니다. 문을 여는지, 값이 얼마인지는 지도에서 확인하세요.</p>
    </>
  )
}
