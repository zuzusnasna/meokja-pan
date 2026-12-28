'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { dayText } from '@/lib/day'
import { josa, native, weekText, won } from '@/lib/format'
import { ownedBy } from '@/lib/game/engine'
import { logOf, matchOf } from '@/lib/game/match'
import { GENRANK, LEAGUE, shopPath, watchPath } from '@/lib/links'
import { Figure } from './Figure'
import styles from './MatchBook.module.css'
import { MatchScene } from './MatchScene'
import { useToday } from './useToday'
import { WealthChart } from './WealthChart'

interface Props {
  region: { slug: string; nick: string }
  menu: Menu
  week: string
  /** 쪽을 만든 날. 그 사이 날이 바뀌었으면 오늘 것으로 다시 편다 */
  day: string
  shops: Shop[]
  models: string[]
}

export function MatchBook({ region, menu, week, day: firstDay, shops, models }: Props) {
  const day = useToday(firstDay)
  const match = useMemo(() => matchOf(shops, models, { region: region.slug, day, menu }), [shops, models, region.slug, day, menu])
  const { game, ranking, winner, payer, shop } = match
  const { seats, board } = game
  const [top, last] = [seats[winner]!.name, seats[payer]!.name]
  const turns = useMemo(() => logOf(match), [match])
  const rounds = [...new Set(turns.map((t) => t.round))]
  const meal = menu === 'bap' ? '밥값' : '커피값'
  const sign = (i: number) => <Link href={shopPath(region.slug, board.shops[i]!.slug)}>{board.shops[i]!.sign}</Link>

  return (
    <article className={styles.paper}>
      <div className={styles.head}>
        <div>
          <h1>
            {dayText(day)} {region.nick}
            {'\u00a0'}대국, <em>{josa(last, '이/가')} 쏩니다</em>
          </h1>
          <p className={styles.lead}>
            1등 {josa(top, '이/가')} {sign(shop)}
            {josa(board.shops[shop]!.sign, '을/를').slice(board.shops[shop]!.sign.length)} 골랐고, 꼴찌 {josa(last, '이/가')} {meal}을 냅니다. AI{' '}
            {josa(native(models.length), '이/가')} 저마다 자기가 추천한 집에만 돈을 걸고 {native(rounds.length)} 라운드를 두었습니다.
          </p>
          <Link href={watchPath(region.slug, menu)} className={styles.go}>
            판에서 다시 보기
          </Link>
        </div>
        <div className={styles.felt}>
          <MatchScene match={match} />
        </div>
      </div>

      <div className={styles.two}>
        <section>
          <h2>재산이 이렇게 갈렸습니다</h2>
          <WealthChart match={match} />
        </section>
        <section>
          <h2>끝까지 가지고 있던 집</h2>
          <ul className={styles.homes}>
            {ranking.map((s) => {
              const homes = ownedBy(game, s)
              return (
                <li key={s}>
                  <Figure kind={faceOf(seats[s]!.ai!).can} />
                  <b>{seats[s]!.name}</b>
                  <span>
                    {homes.length > 0
                      ? homes.map((i) => <span key={i}>{sign(i)}</span>)
                      : game.players[s]!.out
                        ? '파산해서 모두 넘겼습니다'
                        : '한 곳도 사지 못했습니다'}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section>
        <h2>차례마다 둔 기록</h2>
        <div className={styles.rounds}>
          {rounds.map((round) => (
            <section key={round}>
              <h3>{round}라운드</h3>
              <ol>
                {turns
                  .filter((t) => t.round === round)
                  .map((t, i) => (
                    <li key={i}>
                      <Figure kind={faceOf(seats[t.seat]!.ai!).can} />
                      <div>
                        <b>{seats[t.seat]!.name}</b>
                        {t.dice.map((dice, j) => (
                          <span key={j} className={styles.dice} role="img" aria-label={`${dice[0]}와 ${dice[1]}`}>
                            {dice.map((n, k) => (
                              <Pips key={k} n={n} />
                            ))}
                          </span>
                        ))}
                        <p>{t.notes.join('. ')}.</p>
                      </div>
                    </li>
                  ))}
              </ol>
            </section>
          ))}
        </div>
      </section>

      <p className={styles.note}>
        주사위는 먹자판이 굴리고, AI 자리는 자기가 추천한 집이면 사고 아니면 지나가는 규칙대로 둡니다. AI가 직접 두는 것이 아니며, 이긴 AI의 추천이 더 맛있다는
        뜻도 아닙니다. 판에 오른 가게와 땅값은{' '}
        <a href={GENRANK} target="_blank" rel="noreferrer">
          출처: GenRank.com
        </a>
        , {weekText(week)} 측정에서 왔습니다. 월급은 {won(board.salary)}입니다. <Link href={LEAGUE}>전국 대국 결과 보기</Link>
      </p>
    </article>
  )
}

const DOTS = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]

/** 눈금 하나. 1은 우리 주사위처럼 빨갛다. */
const Pips = ({ n }: { n: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x={1.2} y={1.2} width={21.6} height={21.6} rx={5} fill="#fffef6" stroke="#2b1d14" strokeWidth={2} />
    {DOTS[n - 1]!.map((d) => (
      <circle key={d} cx={6.5 + (d % 3) * 5.5} cy={6.5 + Math.floor(d / 3) * 5.5} r={n === 1 ? 3.4 : 2.1} fill={n === 1 ? '#c3311e' : '#2b1d14'} />
    ))}
  </svg>
)
