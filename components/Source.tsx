import { weekText } from '@/lib/format'
import { GENRANK, questionPage } from '@/lib/links'
import { noticeOf, type Trouble } from '@/lib/notice'
import styles from './Source.module.css'
import type { Freshness } from './useFreshPool'

const STATE: Record<Freshness, string> = {
  checking: '새 측정 확인 중',
  live: '최신 측정입니다',
  saved: '저장해 둔 판입니다',
}

interface Props {
  /** 이 판을 깐 질문. 출처를 누르면 그 답변으로 간다 */
  question: string | undefined
  nick: string
  week: string
  state: Freshness
  trouble: Trouble | null
  onRetry: () => void
}

/** 지금 깔린 판이 언제 측정한 것인지 적는다. 가장 최근 측정을 받지 못했으면 까닭과 할 수 있는 일을 알린다. */
export function Source({ question, nick, week, state, trouble, onRetry }: Props) {
  return (
    <div className={styles.source} data-state={state}>
      <p>
        <a href={question ? questionPage(question) : GENRANK} target="_blank" rel="noreferrer">
          출처: GenRank.com
        </a>
        , {weekText(week)} 측정. <span>{STATE[state]}</span>
      </p>
      <div role="status">
        {trouble && <NoticeCard trouble={trouble} nick={nick} week={week} busy={state === 'checking' && trouble !== 'slow'} onRetry={onRetry} />}
      </div>
    </div>
  )
}

/** 가게 문에 거는 팻말처럼 생긴 알림 */
export function NoticeCard({
  trouble,
  nick,
  week,
  busy = false,
  onRetry,
}: {
  trouble: Trouble
  nick: string
  week: string
  busy?: boolean
  /** 비우면 단추 없이 말만 보여 준다 */
  onRetry?: () => void
}) {
  const { title, body, retry } = noticeOf(trouble, { nick, week })
  return (
    <div className={styles.notice} data-trouble={trouble}>
      <svg viewBox="0 0 60 58" aria-hidden="true">
        <path d="M30 5L9 25M30 5L51 25" fill="none" stroke="#2b1d14" strokeWidth={2.4} strokeLinecap="round" />
        <circle cx={30} cy={5} r={3.4} fill="#2b1d14" />
        <rect x={3} y={24} width={54} height={30} fill="#c3311e" stroke="#2b1d14" strokeWidth={2.6} />
        <text x={30} y={45} fill="#fff4d6" fontFamily="var(--do)" fontSize={17} textAnchor="middle">
          {trouble === 'slow' ? '잠깐만' : '준비 중'}
        </text>
      </svg>
      <div>
        <b>{title}</b>
        <p>{body}</p>
        {retry && onRetry && (
          <button type="button" onClick={onRetry} disabled={busy}>
            {busy ? '확인하는 중' : '다시 확인'}
          </button>
        )}
      </div>
    </div>
  )
}
