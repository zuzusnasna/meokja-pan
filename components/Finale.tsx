'use client'

import '@fontsource/song-myung/400.css'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { faceOf } from '@/lib/ais'
import type { Menu } from '@/lib/board/pool'
import { josa, weekText, won } from '@/lib/format'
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

/** 결말: 1등이 가게를 고르고, 꼴찌가 각서에 지장을 찍고, 길을 찾아 나선다. */
export default function Finale({ game, verdict, region, menu, week, onAgain }: Props) {
  const top = game.seats[verdict.winner]!
  const [picked, pick] = useState<number | null>(null)
  const [sealed, seal] = useState(false)
  const [treats, setTreats] = useState<Treat[]>([])
  const [sharing, setSharing] = useState<'idle' | 'busy' | 'failed'>('idle')
  const box = useRef<HTMLDivElement>(null)
  const drawn = useRef<Promise<File> | null>(null)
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

  /** 각서 그림은 지장을 찍는 순간 그려 둔다. 누른 뒤에 그리면 늦어서 보내기 창이 막힐 수 있다. */
  const draw = () => {
    if (!shop || !pledge) return Promise.reject(new Error('고른 집이 없습니다'))
    drawn.current ??= pledgeImage({ shop, pledge, date: today(), nick: region.nick, week, winner: top.piece as FigureKind })
      .then((blob) => new File([blob], `먹자판-각서-${pledge.signer}.png`, { type: 'image/png' }))
      .catch((e) => {
        drawn.current = null
        throw e
      })
    return drawn.current
  }

  const share = async () => {
    if (!shop) return
    setSharing('busy')
    try {
      const file = await draw()
      const sent =
        navigator.canShare?.({ files: [file] }) === true &&
        (await navigator.share({ files: [file], text: `${region.nick} 먹자판 각서. ${shop.name}` }).then(
          () => true,
          (e: Error) => e.name === 'AbortError',
        ))
      if (!sent) {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
      }
      setSharing('idle')
    } catch {
      setSharing('failed')
    }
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
          <div className={styles.choices}>
            {(top.kind === 'human' ? verdict.choices : verdict.choices.slice(0, 1)).map((i) => (
              <button key={i} type="button" data-go="pick" onClick={() => (sound('card'), pick(i))} aria-label={`${game.board.shops[i]!.sign} 고르기`}>
                <Signboard shop={game.board.shops[i]!} />
              </button>
            ))}
          </div>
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
              <div className={styles.go}>
                <a href={naverMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
                  네이버 지도로 가기
                </a>
                <a href={kakaoMap(region.nick, shop.name)} target="_blank" rel="noreferrer">
                  카카오맵
                </a>
              </div>
              <div className={styles.more}>
                <button type="button" onClick={share} disabled={sharing === 'busy'}>
                  {sharing === 'busy' ? '그리는 중' : '각서 보내기'}
                </button>
                <button type="button" data-go="again" onClick={onAgain}>
                  한 판 더
                </button>
              </div>
              {sharing === 'failed' && <p role="alert">그림을 만들지 못했습니다. 화면을 캡처해 보내 주세요.</p>}

              <section className={styles.why}>
                <Signboard shop={shop} />
                <div>
                  {shop.quotes[0] ? (
                    <>
                      <p>“{shop.quotes[0].text}”</p>
                      <a href={questionPage(shop.quotes[0].q)} target="_blank" rel="noreferrer">
                        {faceOf(shop.quotes[0].ai).name}의 답변 보기
                      </a>
                    </>
                  ) : (
                    <p>
                      AI {shop.ais.length}곳이 최근 4주 동안 {shop.times}번 부른 집입니다.
                    </p>
                  )}
                  <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
                    GenRank.com에서 이 가게 보기
                  </a>
                </div>
              </section>
              <p className={styles.source}>출처: GenRank.com, {weekText(week)} 측정. 문을 여는지는 지도에서 확인하세요.</p>
              <p className={styles.next}>먹고 와서 다시 열면 다녀왔는지 묻습니다. 다녀온 집에는 {region.nick} 발도장을 찍습니다.</p>
              <Ledger treats={treats} onClear={() => (put('treats', null), setTreats([]))} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
