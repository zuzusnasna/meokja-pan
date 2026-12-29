import { paidText, stateOf } from '@/lib/ledger'
import type { Treat } from '@/lib/store'
import type { Visit } from '@/lib/visits'
import styles from './Ledger.module.css'
import { useShelf } from './useShelf'

const day = (at: number) => {
  const d = new Date(at)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

const NONE: Visit[] = []

/** 누가 몇 번 걸렸고 쐈는지 적어 두는 장부. 이 브라우저에만 남는다. */
export function Ledger({ treats, onClear }: { treats: Treat[]; onClear: () => void }) {
  const visits = useShelf('visits') ?? NONE
  if (treats.length === 0) return null
  return (
    <section className={styles.ledger}>
      <h3>밥값 장부</h3>
      <p className={styles.top}>{paidText(treats, Date.now())}</p>
      <ul>
        {treats
          .slice(-5)
          .reverse()
          .map((t) => (
            <li key={t.at}>
              <span>{day(t.at)}</span>
              <b>{t.shop}</b>
              <span>{stateOf(t, visits)}</span>
            </li>
          ))}
      </ul>
      <p className={styles.note}>
        이 휴대폰(브라우저)에만 남습니다.
        <button type="button" onClick={onClear}>
          기록 지우기
        </button>
      </p>
    </section>
  )
}
