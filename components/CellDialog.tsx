'use client'

import Link from 'next/link'
import { useEffect, useRef, type ReactNode } from 'react'
import { LAYOUT, type Board } from '@/lib/board/deal'
import { won } from '@/lib/format'
import { MAX_STAMPS, partyFee, tollAt, tollOf, type Game } from '@/lib/game/engine'
import { kakaoMap, naverMap, shopPage, shopPath } from '@/lib/links'
import { BeenButton } from './BeenButton'
import { CORNERS } from './Board'
import styles from './CellDialog.module.css'
import { priceSum, Signboard } from './Deed'
import { Close } from './icons'
import { Quotes } from './Quotes'
import { Tally } from './Tally'

interface Props {
  cell: number
  region: { slug: string; nick: string }
  board: Board
  game: Game | null
  models: string[]
  onClose: () => void
}

/** 칸을 누르면 열리는 땅문서. 근거 문장과 GenRank.com 원문으로 가는 길이 여기 있다. */
export function CellDialog({ cell, region, board, game, models, onClose }: Props) {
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
          <ShopDeed region={region} board={board} index={c.shop} game={game} models={models} />
        ) : (
          <Rule title={CORNERS[c.corner].name}>{ruleOf(cell, board)}</Rule>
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
  if (c.kind === 'shop') return ''
  return {
    start: `지나갈 때마다 월급 ${won(board.salary)}을 받습니다.`,
    wait: '서 있던 집을 AI가 또 대면 다음 모퉁이로 갑니다. 여기서는 줄을 서느라 다음 차례를 한 번 쉽니다.',
    party: `서 있던 집을 AI가 또 대면 다음 모퉁이로 갑니다. 여기서는 회식비로 모두에게서 ${won(partyFee(board))}씩 걷습니다.`,
    taxi: '서 있던 집을 AI가 또 대면 다음 모퉁이로 갑니다. 여기서는 타고 싶은 칸을 골라 바로 갑니다.',
  }[c.corner]
}

function ShopDeed({ region, board, index, game, models }: Omit<Props, 'cell' | 'onClose'> & { index: number }) {
  const shop = board.shops[index]!
  const plot = game?.plots[index]
  const owner = plot && game?.seats[plot.owner]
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
          <p className={styles.sum}>
            땅값 {won(shop.price)}
            <br />= {priceSum(shop)}
          </p>
          <Link href={shopPath(region.slug, shop.slug)} className={styles.page}>
            이 가게 쪽 열기
          </Link>
        </div>
      </div>

      <div className={styles.tally}>
        <Tally shop={shop} models={models} />
      </div>
      <Quotes quotes={shop.quotes} />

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
              <td key={n}>{won(tollAt(shop, n))}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className={styles.small}>같은 색 세 집을 모두 가지면 두 배입니다.</p>

      <p className={styles.links}>
        <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
          GenRank.com에서 이 가게 보기
        </a>
        <a href={naverMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
          네이버 지도
        </a>
        <a href={kakaoMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
          카카오맵
        </a>
        <BeenButton region={region.slug} slug={shop.slug} sign={shop.sign} />
      </p>
      <p className={styles.small}>AI가 한 말을 그대로 옮긴 것이라 틀릴 수 있습니다. 문을 여는지, 값이 얼마인지는 지도에서 확인하세요.</p>
    </>
  )
}
