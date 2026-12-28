import { faceOf } from '@/lib/ais'
import { kindsOf, type First, type Spread } from '@/lib/board/firsts'
import { leafOf, type Menu } from '@/lib/board/pool'
import { native, weekText } from '@/lib/format'
import { questionPage } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { Figure } from './Figure'
import styles from './FirstPicks.module.css'
import { Sign } from './Sign'

interface Props {
  region: Region
  menu: Menu
  firsts: First[]
  models: string[]
  week: string
  /** 모든 동네를 견준 결과. 이 판과 같은 주에 잰 것만 받는다 */
  spread: Spread | null
}

/** 같은 질문에 AI마다 맨 먼저 부른 집. 주사위로 정하는 까닭이 여기 있다. */
export function FirstPicks({ region, menu, firsts, models, week, spread }: Props) {
  if (firsts.length < 2) return null
  const kinds = kindsOf(firsts)
  const what = menu === 'bap' ? '맛집' : '카페'
  const question = region.questions.find((q) => leafOf(q) === (menu === 'bap' ? 'places-dining' : 'places-cafes'))
  const inOrder = [...firsts].sort((a, b) => models.indexOf(a.ai) - models.indexOf(b.ai))
  return (
    <section className={styles.band}>
      <h2>
        AI {native(firsts.length)} 곳에 {region.nick} {what}
        {menu === 'bap' ? '을' : '를'} 물으면 {kinds === 1 ? '모두 한 집을' : `${native(kinds)} 집을`} 말합니다
      </h2>
      <ul>
        {inOrder.map((f) => (
          <li key={f.ai} className={firsts.filter((x) => x.slug === f.slug).length > 1 ? styles.shared : ''}>
            <b>{faceOf(f.ai).short}</b>
            <Figure kind={faceOf(f.ai).can} />
            <p>
              <Sign text={f.sign} />
            </p>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        “{region.nick} {what} 추천해 줘”에 저마다 맨 먼저 부른 집입니다.{' '}
        {spread &&
          (spread.same === 0
            ? `동네 ${spread.places}곳에 똑같이 물었는데, 모두 같은 집을 부른 동네는 한 곳도 없었습니다. `
            : `동네 ${spread.places}곳에 똑같이 물었는데, 모두 같은 집을 부른 동네는 ${spread.same}곳뿐이었습니다. `)}
        누구 말을 들을지 고르는 대신 주사위를 굴리세요.
      </p>
      {question && (
        <a href={questionPage(question)} target="_blank" rel="noreferrer">
          GenRank.com에서 이 질문의 답변 보기 ({weekText(week)} 측정)
        </a>
      )}
    </section>
  )
}
