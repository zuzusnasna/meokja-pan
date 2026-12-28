'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import type { Menu } from '@/lib/board/pool'
import { boardPath } from '@/lib/links'
import styles from './Header.module.css'
import { Down } from './icons'

export interface RegionLink {
  slug: string
  nick: string
  group: string
}

export const Logo = ({ small = false }: { small?: boolean }) => (
  <Link href="/" className={`${styles.logo} ${small ? styles.small : ''}`} data-text="먹자판" aria-label="먹자판 처음으로">
    먹자판
  </Link>
)

/** 동네는 휴대폰의 기본 고르기 창으로 고른다. 75곳을 시도별로 묶었다. */
export function RegionPicker({ regions, current, menu }: { regions: RegionLink[]; current: string; menu: Menu }) {
  const router = useRouter()
  const select = useRef<HTMLSelectElement>(null)
  const [going, start] = useTransition()
  const [picked, pick] = useState(current)
  const [cut, setCut] = useState(false)
  const go = useCallback(
    (slug: string) => {
      // 인터넷이 끊겼으면 빈 화면으로 넘어가지 않고 지금 판을 지킨다
      setCut(!navigator.onLine)
      if (!navigator.onLine) return
      pick(slug)
      start(() => router.push(boardPath(slug, menu)))
    },
    [menu, router],
  )
  // 스크립트가 켜지기 전에 고른 동네로 간다
  useEffect(() => {
    const early = select.current!.value
    if (early !== current) go(early)
  }, [current, go])
  const nick = regions.find((r) => r.slug === picked)!.nick
  const groups = [...new Set(regions.map((r) => r.group))]
  return (
    <label className={styles.picker}>
      <span className="sr">동네 고르기</span>
      <select ref={select} value={going ? picked : current} autoComplete="off" onChange={(e) => go(e.target.value)}>
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {regions
              .filter((r) => r.group === g)
              .map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.nick}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      <Down />
      <span role="status" className={going || cut ? styles.going : 'sr'}>
        {going ? `${nick} 판을 까는 중` : cut ? '인터넷이 끊겨 다른 동네로 가지 못합니다' : ''}
      </span>
    </label>
  )
}

export function MenuSwitch({ region, menu }: { region: string; menu: Menu }) {
  return (
    <nav className={styles.menu} aria-label="차림">
      {(['bap', 'coffee'] as const).map((m) => (
        <Link key={m} href={boardPath(region, m)} aria-current={m === menu ? 'page' : undefined} scroll={false}>
          {m === 'bap' ? '밥' : '커피'}
        </Link>
      ))}
    </nav>
  )
}
