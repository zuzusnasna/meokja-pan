'use client'

import Link from 'next/link'
import { useEffect, useMemo } from 'react'
import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { nextDay, todayKst, weekOf } from '@/lib/day'
import { josa } from '@/lib/format'
import { matchOf } from '@/lib/game/match'
import { guessFor, pick, scoreOf, settle, type Guess } from '@/lib/guess'
import { LEAGUE } from '@/lib/links'
import { load } from '@/lib/store'
import { Figure } from './Figure'
import { put, useShelf } from './useShelf'
import styles from './Week.module.css'

interface Props {
  region: { slug: string; nick: string }
  menu: Menu
  day: string
  shops: Shop[]
  models: string[]
  /** 새 측정이 나왔는지 다 확인했으면 true. 그 전에는 찍은 것을 셈하지 않는다 */
  settled: boolean
}

const NONE: Guess[] = []
const NAMES = ['월', '화', '수', '목', '금', '토', '일']

/** 날마다 0시에 한 칸씩 차는 표. 쏜 AI는 넘어져 있고, 내일 칸은 비어 있어 누구일지 찍어 둔다. */
export function Week({ region, menu, day, shops, models, settled }: Props) {
  const here = { region: region.slug, menu }
  const list = useShelf('guesses') ?? NONE
  const payers = useMemo(() => {
    const days = weekOf(day).filter((d) => d <= day)
    return new Map(
      days.map((d) => {
        const { game, payer } = matchOf(shops, models, { region: region.slug, day: d, menu })
        return [d, game.seats[payer]!.ai!] as const
      }),
    )
  }, [shops, models, region.slug, day, menu])

  useEffect(() => {
    if (!settled) return
    const payerOn = (d: string) => {
      const { game, payer } = matchOf(shops, models, { region: region.slug, day: d, menu })
      return game.seats[payer]!.ai!
    }
    const now = settle(list, { region: region.slug, menu }, day, payerOn)
    if (now !== list) put('guesses', now)
  }, [list, region.slug, menu, day, shops, models, settled])

  const tomorrow = nextDay(day)
  const mine = guessFor(list, here, tomorrow)?.ai
  const last = guessFor(list, here, day)
  const { tried, hit } = scoreOf(list)
  // 어제 만든 쪽에서 스크립트가 켜지기 전에 찍었으면 day가 아직 어제다. 누른 때의 내일로 적는다
  const guess = (form: FormData) => put('guesses', pick(load('guesses') ?? [], here, nextDay(todayKst()), String(form.get('ai'))))

  return (
    <section className={styles.week} aria-labelledby="week">
      <div className={styles.head}>
        <h2 id="week">이번 주 쏜 AI</h2>
        <Link href={LEAGUE}>전국 결과</Link>
      </div>
      <p className={styles.lead}>날마다 0시에 AI 여섯이 이 판을 먼저 둡니다. 꼴찌가 그날 밥을 삽니다.</p>

      <ol className={styles.days}>
        {weekOf(day).map((d, i) => {
          const payer = payers.get(d)
          const told = guessFor(list, here, d)?.ai
          const label = d === day ? '오늘' : d === tomorrow ? '내일' : NAMES[i]!
          return (
            <li key={d} className={d === day ? styles.today : d === tomorrow ? styles.tomorrow : ''} data-day={label}>
              <span>{label}</span>
              {payer ? (
                <Figure kind={faceOf(payer).can} pose="down" size={56} />
              ) : d === tomorrow && told ? (
                <Figure kind={faceOf(told).can} size={56} />
              ) : (
                <i aria-hidden="true">{d === tomorrow ? '?' : ''}</i>
              )}
              {payer && told === payer && <Ring />}
              <b>{payer ? faceOf(payer).short : d === tomorrow && told ? faceOf(told).short : '\u00a0'}</b>
            </li>
          )
        })}
      </ol>

      <fieldset className={styles.guess}>
        <legend>내일은 누가 쏠까요?</legend>
        {last?.payer && (
          <p className={last.payer === last.ai ? styles.hit : ''}>
            {last.payer === last.ai
              ? `오늘 쏠 AI로 ${josa(faceOf(last.ai).short, '을/를')} 찍어 맞혔습니다!`
              : `오늘 쏠 AI로 ${josa(faceOf(last.ai).short, '을/를')} 찍었는데 빗나갔습니다.`}
          </p>
        )}
        <form className={styles.cans} action={guess}>
          {models.map((ai) => (
            <button key={ai} type="submit" name="ai" value={ai} aria-pressed={ai === mine}>
              <Figure kind={faceOf(ai).can} size={56} />
              {faceOf(ai).short}
              <Ring />
            </button>
          ))}
        </form>
        <p>
          {mine
            ? `내일 쏠 AI로 ${josa(faceOf(mine).short, '을/를')} 찍었습니다. 내일 다시 열면 맞았는지 알려 줍니다.`
            : '하나 찍어 두면 내일 맞았는지 알려 줍니다.'}
          {tried > 0 && ` 지금까지 ${tried}번 찍어 ${hit}번 맞혔습니다.`}
        </p>
      </fieldset>
    </section>
  )
}

/** 빨간 펜으로 친 동그라미 */
const Ring = () => (
  <svg viewBox="0 0 100 100" className={styles.ring} aria-hidden="true">
    <path d="M58 5C27 2 5 21 5 50C5 80 27 96 53 95C81 94 96 74 95 47C94 21 74 5 44 9" />
  </svg>
)
