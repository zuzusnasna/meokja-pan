'use client'

import '@fontsource/song-myung/400.css'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { fingerprint } from '@/lib/fingerprint'
import { josa, native, weekText, won } from '@/lib/format'
import { assetsOf, rankingOf, type Game, type Verdict } from '@/lib/game/engine'
import { pledgeOf } from '@/lib/game/pledge'
import { kakaoMap, naverMap, questionPage, shopPage } from '@/lib/links'
import { sound } from '@/lib/sound'
import { load, type Treat } from '@/lib/store'
import { Signboard } from './Deed'
import { Figure, type FigureKind } from './Figure'
import styles from './Finale.module.css'
import { Ledger } from './Ledger'
import { pledgeImage } from './pledgeImage'
import { Thumb } from './Thumb'
import { useSend } from './useSend'
import { put } from './useShelf'

interface Props {
  game: Game
  verdict: Verdict
  region: { slug: string; nick: string }
  menu: Menu
  week: string
  onAgain: () => void
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`
}

/** 이 집을 고를 까닭. 최근 4주 동안 AI가 실제로 댄 횟수다 */
const named = (shop: Shop) => `AI ${native(shop.ais.length)} 곳이 4주 동안 ${shop.times}번 댄 집`

/** 결말: 1등이 가게를 고르고, 꼴찌가 각서에 지장을 찍고, 길을 찾아 나선다. */
export default function Finale({ game, verdict, region, menu, week, onAgain }: Props) {
  const top = game.seats[verdict.winner]!
  const [picked, pick] = useState<number | null>(null)
  const [sealed, seal] = useState(false)
  const [treats, setTreats] = useState<Treat[]>([])
  const box = useRef<HTMLDivElement>(null)
  const ranking = useMemo(() => rankingOf(game), [game])

  useEffect(() => {
    sound('win')
    setTreats(load('treats') ?? [])
    // 한 판을 끝까지 둔 사람에게는 첫 화면의 흐름 안내를 접어 둔다
    put('guide', true)
    document.documentElement.style.overflow = 'hidden'
    return () => void (document.documentElement.style.overflow = '')
  }, [])
  // 각서가 펼쳐진 뒤에 글꼴이 도착하면 글줄과 지장 자리가 밀린다. 1등이 고르는 동안 미리 받아 둔다
  useEffect(() => {
    const words = verdict.choices.map((i) => {
      const { sign } = game.board.shops[i]!
      return sign + Object.values(pledgeOf(game, verdict, sign, region.nick, menu)).join('')
    })
    document.fonts.load('22px "Song Myung"', `각서서약인${today()}${words.join('')}`).catch(() => {})
  }, [game, verdict, region.nick, menu])
  useEffect(() => {
    box.current?.scrollTo({ top: 0 })
    box.current?.focus()
  }, [picked])

  const shop = picked === null ? null : game.board.shops[picked]!
  const pledge = shop && pledgeOf(game, verdict, shop.sign, region.nick, menu)

  // 각서 그림은 지장을 찍는 순간 그려 둔다. 누른 뒤에 그리면 늦어서 보내기 창이 막힐 수 있다.
  const { state, draw, send } = useSend(
    () =>
      shop && pledge
        ? pledgeImage({ shop, pledge, seal: fingerprint(pledge.signer), date: today(), nick: region.nick, week, winner: top.piece as FigureKind })
        : Promise.reject(new Error('고른 집이 없습니다')),
    `먹자판-각서-${pledge?.signer}.png`,
    `${region.nick} 먹자판 각서. ${shop?.name}`,
  )

  const stamp = () => {
    if (!shop || !pledge || sealed) return
    seal(true)
    sound('stamp')
    const next = [
      ...(load('treats') ?? []),
      { at: Date.now(), region: region.slug, nick: region.nick, shop: shop.name, slug: shop.slug, winner: pledge.winner, payer: pledge.payer },
    ].slice(-200)
    put('treats', next)
    put('game', null)
    setTreats(next)
    draw().catch(() => {})
  }

  return (
    <div ref={box} className={styles.veil} role="dialog" aria-modal="true" aria-label="결과" tabIndex={-1}>
      {!shop || !pledge ? (
        <div className={styles.page}>
          <div className={styles.confetti} aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <i key={i} style={{ '--n': i, '--d': (i * 13) % 22 } as CSSProperties} />
            ))}
          </div>
          <Figure kind={top.piece as FigureKind} className={styles.champion} />
          <h2 className={styles.title}>{top.name} 1등</h2>

          <ol className={styles.ranking}>
            {ranking.map((s, i) => (
              <li
                key={s}
                className={
                  game.seats[s]!.kind === 'human' && s === verdict.payer && game.seats.filter((x) => x.kind === 'human').length > 1 ? styles.payer : ''
                }
              >
                <b>{i + 1}</b>
                <Figure kind={game.seats[s]!.piece as FigureKind} />
                <span>{game.seats[s]!.name}</span>
                <em>{game.players[s]!.out ? '파산' : won(assetsOf(game, s))}</em>
              </li>
            ))}
          </ol>

          <h3 className={styles.sub}>
            {top.kind === 'human'
              ? `${josa(top.name, '이/가')} 고르세요. 오늘 어디로 갈까요?`
              : `${josa(top.name, '이/가')} 고릅니다. 가진 집 가운데 가장 비싼 집입니다.`}
          </h3>
          <ul className={styles.choices}>
            {(top.kind === 'human' ? verdict.choices : verdict.choices.slice(0, 1)).map((i) => {
              const s = game.board.shops[i]!
              return (
                <li key={i}>
                  <button type="button" data-go="pick" onClick={() => (sound('pop'), pick(i))} aria-label={`${s.sign} 고르기, ${named(s)}`}>
                    <Signboard shop={s} />
                    <span>
                      <b>{named(s)}</b>
                      {s.quotes[0] && <q>{s.quotes[0].text}</q>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <div className={styles.page}>
          <article className={styles.paper}>
            <h2>각 서</h2>
            <p className={styles.body}>
              {pledge.before}
              <strong>{shop.sign}</strong>
              {pledge.after}
            </p>
            <p className={styles.date}>{today()}</p>
            <div className={styles.signer}>
              <p>
                서약인 <b>{pledge.signer}</b>
              </p>
              <Thumb name={pledge.signer} done={sealed} onDone={stamp} />
            </div>
          </article>

          {!sealed ? (
            <p className={styles.hint}>
              동그라미를 꾹 누르면 지장이 찍힙니다.
              {top.kind === 'human' && verdict.choices.length > 1 && (
                <button type="button" onClick={() => pick(null)}>
                  다른 집 고르기
                </button>
              )}
            </p>
          ) : (
            <div className={styles.after}>
              <ol className={styles.steps} aria-label="이제 할 일">
                <li>
                  <a className={styles.main} href={naverMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
                    네이버 지도로 길 찾기
                  </a>
                  <a href={kakaoMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
                    카카오맵
                  </a>
                </li>
                <li>
                  <button type="button" onClick={send} disabled={state === 'busy'}>
                    {state === 'busy' ? '그리는 중' : '각서를 단톡방에 보내기'}
                  </button>
                </li>
                <li>
                  <p>
                    먹고 나서 먹자판을 열면 이 밥이 맨 위에 붙어 있습니다.{' '}
                    {pledge.payer
                      ? `“쐈어요”를 누르면 다음 판은 ${josa(pledge.payer, '이/가')} 맨 먼저 묻습니다.`
                      : `“다녀왔어요”를 누르면 ${region.nick} 발도장을 찍습니다.`}
                  </p>
                </li>
              </ol>
              {state === 'failed' && <p role="alert">그림을 만들지 못했습니다. 화면을 캡처해 보내 주세요.</p>}

              <section className={styles.why}>
                <h3>
                  {josa(shop.sign, '은/는')} {named(shop)}
                </h3>
                {shop.quotes[0] && (
                  <blockquote>
                    “{shop.quotes[0].text}”{' '}
                    <a href={questionPage(shop.quotes[0].q)} target="_blank" rel="noreferrer">
                      {faceOf(shop.quotes[0].ai).short}의 답변
                    </a>
                  </blockquote>
                )}
                <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
                  GenRank.com에서 이 집이 나온 답변 {shop.times}개 보기
                </a>
                <p>출처: GenRank.com, {weekText(week)} 측정. 문을 여는지는 지도에서 확인하세요.</p>
              </section>
              <Ledger treats={treats} onClear={() => (put('treats', null), setTreats([]))} />
              <button type="button" className={styles.again} data-go="again" onClick={onAgain}>
                한 판 더
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
