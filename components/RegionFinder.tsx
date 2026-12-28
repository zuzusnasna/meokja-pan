'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Menu } from '@/lib/board/pool'
import { findRegions } from '@/lib/find'
import { josa } from '@/lib/format'
import { boardPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import styles from './RegionFinder.module.css'

export type Place = Pick<Region, 'slug' | 'nick' | 'name' | 'group' | 'aliases'>

/** 역이나 옆 동네 이름을 넣으면 그 자리가 든 판을 찾아 준다. '홍대'는 마포로 간다. */
export function RegionFinder({ places, menu }: { places: Place[]; menu: Menu }) {
  const [text, setText] = useState('')
  const asked = text.trim()
  const found = findRegions(places, asked).slice(0, 6)
  return (
    <search className={styles.finder}>
      <label>
        <span>동네나 역 이름으로 찾기</span>
        <input
          type="search"
          value={text}
          placeholder="홍대, 판교, 해운대"
          maxLength={12}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div role="status">
        {asked.replace(/\s/g, '').length >= 2 &&
          (found.length > 0 ? (
            <ul>
              {found.map(({ region, via }) => (
                <li key={region.slug}>
                  <Link href={boardPath(region.slug, menu)} prefetch={false}>
                    {region.nick}
                    <small>{via ? `${via}, ${region.name}` : region.name}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {josa(`‘${asked}’`, '이/가')} 든 판은 아직 없습니다. GenRank.com이 측정하는 {places.length}곳에만 판을 깝니다. 아래에서 가까운 동네를 고르세요.
            </p>
          ))}
      </div>
    </search>
  )
}
