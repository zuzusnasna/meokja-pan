'use client'

import { useEffect, useState } from 'react'
import type { Shop } from '@/lib/board/pool'
import { josa } from '@/lib/format'
import { paidText } from '@/lib/ledger'
import { load, type Treat } from '@/lib/store'
import { askAbout, countIn } from '@/lib/visits'
import styles from './Diary.module.css'
import { Foot } from './Foot'
import { put, useShelf } from './useShelf'
import { useVisits } from './useVisits'

const NONE: Treat[] = []

/** 다시 왔을 때 볼 것: 날마다 바뀌는 판, 다녀온 집에 찍는 발도장, 누가 쐈는지 적는 기록장 */
export function Diary({ region, shops }: { region: { slug: string; nick: string }; shops: Shop[] }) {
  const treats = useShelf('treats') ?? NONE
  const { visits, toggle } = useVisits()
  const [now, setNow] = useState(0)
  useEffect(() => setNow(Date.now()), [treats])
  const ask = now === 0 ? null : askAbout(treats, visits, now)
  const done = countIn(
    visits,
    region.slug,
    shops.map((s) => s.slug),
  )
  const skip = (at: number) =>
    put(
      'treats',
      (load('treats') ?? []).map((t) => (t.at === at ? { ...t, skipped: true } : t)),
    )

  return (
    <section className={styles.diary} aria-label="다시 오면 볼 것">
      {ask && (
        <div className={styles.ask}>
          <p>
            지난번에 고른 <b>{ask.shop}</b>, 다녀왔나요?
          </p>
          <div>
            <button type="button" onClick={() => toggle({ region: ask.region, slug: ask.slug, sign: ask.shop })}>
              <Foot />
              발도장 찍기
            </button>
            <button type="button" onClick={() => skip(ask.at)}>
              안 갔어요
            </button>
          </div>
        </div>
      )}
      <dl>
        <div>
          <dt>오늘의 판</dt>
          <dd>날마다 0시에 가게 열두 곳이 새로 깔립니다.</dd>
        </div>
        <div>
          <dt>{region.nick} 발도장</dt>
          <dd>
            <b>
              {shops.length}곳 중 {done}곳
            </b>
            <a href="#streets">다녀온 집에 찍기</a>
            <span className={styles.stamps} style={{ '--n': Math.ceil(shops.length / 2) } as React.CSSProperties} aria-hidden="true">
              {shops.map((s, i) => (
                <i key={s.slug} className={i < done ? styles.done : ''}>
                  <Foot />
                </i>
              ))}
            </span>
          </dd>
        </div>
        <div>
          <dt>쏜 기록장</dt>
          <dd>
            {now === 0
              ? '각서에 지장을 찍으면 누가 쐈는지 적힙니다.'
              : treats.length === 0
                ? '각서에 지장을 찍으면 누가 쐈는지 적힙니다.'
                : paidText(treats, now)}
          </dd>
        </div>
      </dl>
      {done === shops.length && <p className={styles.full}>{josa(`${region.nick} 판`, '을/를')} 다 돌았습니다!</p>}
    </section>
  )
}
