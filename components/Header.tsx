'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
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
  // 스크립트가 켜지기 전에 고른 동네로 간다
  useEffect(() => {
    const picked = select.current!.value
    if (picked !== current) router.push(boardPath(picked, menu))
  }, [current, menu, router])
  const groups = [...new Set(regions.map((r) => r.group))]
  return (
    <label className={styles.picker}>
      <span className="sr">동네 고르기</span>
      <select ref={select} value={current} autoComplete="off" onChange={(e) => router.push(boardPath(e.target.value, menu))}>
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
