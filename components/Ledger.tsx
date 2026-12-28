import { josa } from '@/lib/format'
import type { Treat } from '@/lib/store'
import styles from './Ledger.module.css'

const day = (at: number) => {
  const d = new Date(at)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

/** 누가 몇 번 쐈는지 적어 두는 장부. 이 브라우저에만 남는다. */
export function Ledger({ treats, onClear }: { treats: Treat[]; onClear: () => void }) {
  if (treats.length === 0) return null
  const now = new Date()
  const month = treats.filter((t) => new Date(t.at).getMonth() === now.getMonth() && new Date(t.at).getFullYear() === now.getFullYear())
  const counts = new Map<string, number>()
  for (const t of month) if (t.payer) counts.set(t.payer, (counts.get(t.payer) ?? 0) + 1)
  const top = [...counts].sort((a, b) => b[1] - a[1])
  return (
    <section className={styles.ledger}>
      <h3>쏜 기록장</h3>
      {top.length > 0 && <p className={styles.top}>이번 달에는 {top.map(([name, n]) => `${josa(name, '이/가')} ${n}번`).join(', ')} 쐈습니다.</p>}
      <ul>
        {treats
          .slice(-5)
          .reverse()
          .map((t) => (
            <li key={t.at}>
              <span>{day(t.at)}</span>
              <b>{t.shop}</b>
              <span>{t.payer ? `${josa(t.payer, '이/가')} 쏨` : '혼자 감'}</span>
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
