'use client'

import { useEffect, useState } from 'react'
import type { Menu, Shop } from '@/lib/board/pool'

export interface PoolReply {
  week: string
  shops: Shop[]
  /** GenRank.com API에서 확인한 판이면 true, 저장해 둔 판이면 false */
  live: boolean
}

export type Freshness = 'checking' | 'live' | 'saved'

/** 쪽에 실려 온 판을 먼저 보여 주고, 새 측정이 나왔는지 서버에 물어본다. */
export function useFreshPool(region: string, menu: Menu, first: { week: string; shops: Shop[] }) {
  const [data, setData] = useState<{ week: string; shops: Shop[]; state: Freshness }>({ ...first, state: 'checking' })

  useEffect(() => {
    let gone = false
    fetch(`/api/board/${region}?menu=${menu}`, { signal: AbortSignal.timeout(12_000) })
      .then((r) => (r.ok ? (r.json() as Promise<PoolReply>) : Promise.reject(new Error(String(r.status)))))
      .then((reply) => {
        if (gone) return
        // 같은 주면 가게가 갑자기 바뀌지 않게 지금 판을 그대로 둔다.
        setData((d) => ({
          ...(reply.week > d.week ? { week: reply.week, shops: reply.shops } : { week: d.week, shops: d.shops }),
          state: reply.live ? 'live' : 'saved',
        }))
      })
      .catch(() => {
        if (!gone) setData((d) => ({ ...d, state: 'saved' }))
      })
    return () => void (gone = true)
  }, [region, menu])

  return data
}
