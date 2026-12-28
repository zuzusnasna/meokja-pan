'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Menu, Shop } from '@/lib/board/pool'
import type { Trouble } from '@/lib/notice'
import type { Why } from '@/lib/genrank/refresh'

export interface PoolReply {
  week: string
  shops: Shop[]
  /** 가장 최근 측정으로 만든 판인지 GenRank.com API에서 확인했으면 true */
  live: boolean
  /** live가 false일 때 그 까닭 */
  why: Why | null
}

export type Freshness = 'checking' | 'live' | 'saved'

interface Fresh {
  week: string
  shops: Shop[]
  state: Freshness
  /** 화면에 알릴 일. 없으면 null */
  trouble: Trouble | null
}

/** 이만큼 기다려도 답이 없으면 늦는다고 알리고, 이만큼 더 지나면 그만 기다린다(ms). */
const SLOW = 2_500
const LATE = 12_000

/** 쪽에 실려 온 판을 먼저 보여 주고, 새 측정이 나왔는지 서버에 물어본다. 무엇이 잘못되면 까닭을 돌려준다. */
export function useFreshPool(region: string, menu: Menu, first: { week: string; shops: Shop[] }) {
  const [data, setData] = useState<Fresh>({ ...first, state: 'checking', trouble: null })
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    let gone = false
    const patch = (change: (d: Fresh) => Partial<Fresh>) => gone || setData((d) => ({ ...d, ...change(d) }))
    // 다시 묻는 동안에는 알림을 그대로 둔다. 사라졌다 나타나면 화면이 들썩인다
    const slow = setTimeout(() => patch((d) => ({ trouble: d.trouble ?? 'slow' })), SLOW)
    patch(() => ({ state: 'checking' }))
    fetch(`/api/board/${region}?menu=${menu}`, { signal: AbortSignal.timeout(LATE), cache: turn === 0 ? 'default' : 'reload' })
      .then((r) => (r.ok ? (r.json() as Promise<PoolReply>) : Promise.reject(new Error(String(r.status)))))
      .then((reply) =>
        patch((d) => ({
          // 같은 주면 가게가 갑자기 바뀌지 않게 지금 판을 그대로 둔다.
          ...(reply.week > d.week && { week: reply.week, shops: reply.shops }),
          state: reply.live ? 'live' : 'saved',
          trouble: reply.live ? null : (reply.why ?? 'down'),
        })),
      )
      .catch((e: Error) => patch(() => ({ state: 'saved', trouble: !navigator.onLine ? 'offline' : e.name === 'TimeoutError' ? 'late' : 'down' })))
      .finally(() => clearTimeout(slow))
    return () => {
      gone = true
      clearTimeout(slow)
    }
  }, [region, menu, turn])

  const retry = useCallback(() => setTurn((n) => n + 1), [])
  useEffect(() => {
    const lost = () => setData((d) => ({ ...d, trouble: 'offline' }))
    addEventListener('offline', lost)
    addEventListener('online', retry)
    return () => {
      removeEventListener('offline', lost)
      removeEventListener('online', retry)
    }
  }, [retry])

  return { ...data, retry }
}
