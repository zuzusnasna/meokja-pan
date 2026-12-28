'use client'

import { load } from '@/lib/store'
import { stamp, visited, type Visit } from '@/lib/visits'
import { put, useShelf } from './useShelf'

const NONE: Visit[] = []

/** 실제로 다녀온 집. 어느 쪽에서 찍어도 모든 쪽에 보인다. */
export function useVisits() {
  const visits = useShelf('visits') ?? NONE
  return {
    visits,
    been: (region: string, slug: string) => visited(visits, region, slug),
    toggle: (v: Omit<Visit, 'at'>) => put('visits', stamp(load('visits') ?? [], { ...v, at: Date.now() })),
  }
}
