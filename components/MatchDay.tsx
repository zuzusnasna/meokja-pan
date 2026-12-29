'use client'

import '@fontsource/song-myung/400.css'
import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import type { Menu } from '@/lib/board/pool'
import { lidprint } from '@/lib/fingerprint'
import { josa, native, weekText } from '@/lib/format'
import { momentsOf, pledgeIn, type Match } from '@/lib/game/match'
import { LEAGUE, matchPath } from '@/lib/links'
import { AiPledge } from './AiPledge'
import { Figure } from './Figure'
import styles from './MatchDay.module.css'
import { MatchScene } from './MatchScene'
import { useSend } from './useSend'

interface Props {
  region: { slug: string; nick: string }
  menu: Menu
  week: string
  day: string
  models: string[]
  match: Match
  onWatch: () => void
}

/** 사람보다 먼저 둔 오늘의 대국. 누가 이기고 누가 쏘는지, 어느 집으로 가는지가 각서 한 장에 남는다. */
export function MatchDay({ region, menu, week, day, models, match, onWatch }: Props) {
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
          오늘 0시, 이 판에 AI {josa(native(models.length), '을/를')} 먼저 앉혔습니다. 저마다 자기 통에서 나온 집으로만 다니며 돈을 겁니다. 1등이 갈 집을
          고르고, 꼴찌는 {meal} 각서를 씁니다.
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

      <p className={styles.note}>
        통에는 최근 4주 동안 그 AI가 실제로 댄 집이 댄 횟수만큼 들어 있고, 어느 쪽지가 나올지는 날짜로 정합니다. AI를 새로 부르지 않으며, 어느 AI의 추천이 더
        맛있는지를 재지도 않습니다.
      </p>
    </section>
  )
}
