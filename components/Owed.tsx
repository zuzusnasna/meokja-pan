'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { josa } from '@/lib/format'
import { naverMap } from '@/lib/links'
import { load, type Treat } from '@/lib/store'
import { arrive, owedOf, type Visit } from '@/lib/visits'
import styles from './Owed.module.css'
import { put, useShelf } from './useShelf'

const NONE: never[] = []

/** 각서는 썼는데 아직 쏘지 않은 밥. 다시 열면 맨 위에 붙어 있고, 쐈다고 찍으면 떨어진다. 없으면 fallback을 보여 준다. */
export function Owed({ fallback }: { fallback: ReactNode }) {
  const treats: Treat[] = useShelf('treats') ?? NONE
  const visits: Visit[] = useShelf('visits') ?? NONE
  const [now, setNow] = useState(0)
  useEffect(() => setNow(Date.now()), [treats])
  const owed = now === 0 ? null : owedOf(treats, visits, now)
  if (!owed) return fallback
  const paid = () => put('visits', arrive(load('visits') ?? [], { region: owed.region, slug: owed.slug, sign: owed.shop, at: Date.now() }))
  const skip = () =>
    put(
      'treats',
      (load('treats') ?? []).map((t) => (t.at === owed.at ? { ...t, skipped: true } : t)),
    )
  return (
    <section className={styles.owed} aria-label="아직 안 쏜 밥">
      <p>
        아직 안 쏜 밥 <b>{owed.payer ? `${josa(owed.payer, '이/가')} ${owed.shop}에서 쏩니다` : `${owed.shop}에 갈 차례입니다`}</b>
      </p>
      <div>
        <button type="button" onClick={paid}>
          {owed.payer ? '쐈어요' : '다녀왔어요'}
        </button>
        <a href={naverMap(owed.nick, owed.shop)} target="_blank" rel="noreferrer">
          길 찾기
        </a>
        <button type="button" onClick={skip}>
          안 갔어요
        </button>
      </div>
    </section>
  )
}
