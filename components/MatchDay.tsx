'use client'

import '@fontsource/song-myung/400.css'
import Link from 'next/link'
import { useEffect } from 'react'
import { faceOf } from '@/lib/ais'
import type { Menu, Shop } from '@/lib/board/pool'
import { nextDay, todayKst } from '@/lib/day'
import { lidprint } from '@/lib/fingerprint'
import { josa, native, weekText } from '@/lib/format'
import { matchOf, momentsOf, pledgeIn, type Match } from '@/lib/game/match'
import { guessFor, pick, scoreOf, settle, type Guess } from '@/lib/guess'
import { LEAGUE, matchPath } from '@/lib/links'
import { load } from '@/lib/store'
import { AiPledge } from './AiPledge'
import { Figure } from './Figure'
import styles from './MatchDay.module.css'
import { MatchScene } from './MatchScene'
import { useSend } from './useSend'
import { put, useShelf } from './useShelf'

interface Props {
  region: { slug: string; nick: string }
  menu: Menu
  week: string
  day: string
  shops: Shop[]
  models: string[]
  match: Match
  /** 새 측정이 나왔는지 다 확인했으면 true. 그 전에는 찍은 것을 셈하지 않는다 */
  settled: boolean
  onWatch: () => void
}

/** 사람보다 먼저 둔 오늘의 대국. 누가 이기고 누가 쏘는지, 어느 집으로 가는지가 각서 한 장에 남는다. */
export function MatchDay({ region, menu, week, day, shops, models, match, settled, onWatch }: Props) {
  const { payer, winner, opening, shop } = match
  const name = (seat: number) => opening.seats[seat]!.name
  const meal = menu === 'bap' ? '밥값' : '커피값'
  const goal = opening.board.shops[shop]!
  const { state, send } = useSend(
    async () => {
      const { pledgeImage } = await import('./pledgeImage')
      return pledgeImage({
        ...{ shop: goal, pledge: pledgeIn(match, region.nick, menu), seal: lidprint(name(payer)) },
        ...{ date: weekText(day), nick: region.nick, week, winner: faceOf(opening.seats[winner]!.ai!).can, note: '지문이 없어 깡통 뚜껑을 찍었습니다' },
      })
    },
    `먹자판-각서-${region.nick}-${day}-${name(payer)}.png`,
    `오늘 ${region.nick} AI 대국은 ${josa(name(payer), '이/가')} 쏩니다.`,
  )
  return (
    <section className={styles.match} aria-labelledby="match">
      <div className={styles.head}>
        <h2 id="match">
          오늘의 AI 대국, <em>{josa(name(payer), '이/가')} 쏩니다</em>
        </h2>
        <p>
          오늘 0시, 이 판에 AI {josa(native(models.length), '을/를')} 먼저 앉혔습니다. 저마다 자기가 추천한 집에만 돈을 겁니다. 1등이 갈 집을 고르고, 꼴찌는{' '}
          {meal} 각서를 씁니다.
        </p>
      </div>

      <MatchScene match={match} className={styles.scene} />

      <div className={styles.pledge}>
        <AiPledge match={match} region={region} menu={menu} day={day} />
        <div className={styles.buttons}>
          {/* 아래 양식 둘은 스크립트가 켜지기 전에 누른 것도 React가 기억했다가 action으로 넘긴다 */}
          <form
            action={onWatch}
            onSubmit={(e) => {
              e.preventDefault()
              onWatch()
            }}
          >
            <button type="submit" className={styles.watch}>
              한 판 다시 보기
            </button>
          </form>
          <button type="button" onClick={send} disabled={state === 'busy'}>
            {state === 'busy' ? '그리는 중' : '각서 보내기'}
          </button>
        </div>
        {state === 'failed' && <p role="alert">그림을 만들지 못했습니다. 화면을 캡처해 보내 주세요.</p>}
      </div>

      <div className={styles.story}>
        <ol className={styles.moments} aria-label="승부가 갈린 장면">
          {momentsOf(match).map((m) => (
            <li key={m.text}>
              <Figure kind={faceOf(opening.seats[m.seat]!.ai!).can} />
              <p>
                <b>{m.round}라운드</b> {m.text}.
              </p>
            </li>
          ))}
          <li>
            <Figure kind={faceOf(opening.seats[winner]!.ai!).can} />
            <p>
              <b>끝</b> {josa(name(winner), '이/가')} {match.game.plots[shop]!.owner === winner ? '가진 집 가운데 가장 비싼' : '산 집이 없어 판에서 가장 비싼'}{' '}
              {josa(goal.sign, '을/를')} 골랐습니다. AI {native(goal.ais.length)} 곳이 {goal.times}번 부른 집입니다.
            </p>
          </li>
        </ol>
        <p className={styles.links}>
          <Link href={matchPath(region.slug, menu)}>기보 보기</Link>
          <Link href={LEAGUE}>전국 대국 결과</Link>
        </p>
      </div>

      <Tomorrow region={region.slug} menu={menu} day={day} shops={shops} models={models} settled={settled} />

      <p className={styles.note}>
        주사위는 먹자판이 굴리고, AI 자리는 자기가 추천한 집이면 사고 아니면 지나가는 규칙대로 둡니다. AI가 직접 두는 것이 아니며, 어느 AI의 추천이 더
        맛있는지를 재지도 않습니다.
      </p>
    </section>
  )
}

const NONE: Guess[] = []

type TomorrowProps = Pick<Props, 'menu' | 'day' | 'shops' | 'models' | 'settled'> & { region: string }

/** 내일 쏠 AI에 동그라미를 쳐 두면, 다음 날 맞았는지 알려 준다. */
function Tomorrow({ region, menu, day, shops, models, settled }: TomorrowProps) {
  const list = useShelf('guesses') ?? NONE
  useEffect(() => {
    if (!settled) return
    const payerOn = (d: string) => {
      const { game, payer } = matchOf(shops, models, { region, day: d, menu })
      return game.seats[payer]!.ai!
    }
    const now = settle(list, { region, menu }, day, payerOn)
    if (now !== list) put('guesses', now)
  }, [list, region, menu, day, shops, models, settled])

  const here = { region, menu }
  const mine = guessFor(list, here, nextDay(day))?.ai
  const last = guessFor(list, here, day)
  const { tried, hit } = scoreOf(list)
  // 어제 만든 쪽에서 스크립트가 켜지기 전에 찍었으면 day가 아직 어제다. 누른 때의 내일로 적는다
  const guess = (form: FormData) => put('guesses', pick(load('guesses') ?? [], here, nextDay(todayKst()), String(form.get('ai'))))
  return (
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
            <Figure kind={faceOf(ai).can} />
            {faceOf(ai).short}
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path d="M58 5C27 2 5 21 5 50C5 80 27 96 53 95C81 94 96 74 95 47C94 21 74 5 44 9" />
            </svg>
          </button>
        ))}
      </form>
      <p>
        {mine ? `내일 쏠 AI로 ${josa(faceOf(mine).short, '을/를')} 찍었습니다. 내일 다시 열면 맞았는지 알려 줍니다.` : '찍어 두면 내일 맞았는지 알려 줍니다.'}
      </p>
      {tried > 0 && (
        <p className={styles.score}>
          지금까지 {tried}번 찍어 {hit}번 맞혔습니다
        </p>
      )}
    </fieldset>
  )
}
