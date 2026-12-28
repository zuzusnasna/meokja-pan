'use client'

import { useSyncExternalStore } from 'react'
import { keyOf, save, type Shelf } from '@/lib/store'

const CHANGED = 'meokja-pan:shelf'
/** 같은 글이면 같은 값을 돌려줘야 화면을 다시 그리지 않는다 */
const read = new Map<string, { raw: string | null; value: unknown }>()

const listen = (tell: () => void) => {
  addEventListener('storage', tell)
  addEventListener(CHANGED, tell)
  return () => {
    removeEventListener('storage', tell)
    removeEventListener(CHANGED, tell)
  }
}

function look(name: string): unknown {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(keyOf(name))
    const known = read.get(name)
    if (known?.raw !== raw) read.set(name, { raw, value: raw === null ? null : JSON.parse(raw) })
  } catch {
    read.set(name, { raw, value: null })
  }
  return read.get(name)!.value
}

/** 브라우저에 적어 둔 것을 읽는다. 어디서 고치든 이 값을 쓰는 화면이 모두 따라 바뀐다. */
export const useShelf = <K extends keyof Shelf>(name: K): Shelf[K] | null =>
  useSyncExternalStore(
    listen,
    () => look(name) as Shelf[K] | null,
    () => null,
  )

/** 적어 두고 화면에 알린다. */
export function put<K extends keyof Shelf>(name: K, value: Shelf[K] | null) {
  save(name, value)
  dispatchEvent(new Event(CHANGED))
}
