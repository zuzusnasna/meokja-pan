'use client'

import { sound } from '@/lib/sound'
import styles from './BeenButton.module.css'
import { Foot } from './Foot'
import { useVisits } from './useVisits'

/** 실제로 다녀온 집에 발도장을 찍는 단추. 한 번 더 누르면 지운다. */
export function BeenButton({ region, slug, sign, className = '' }: { region: string; slug: string; sign: string; className?: string }) {
  const { been, toggle } = useVisits()
  const on = been(region, slug)
  return (
    <button
      type="button"
      className={`${styles.been} ${on ? styles.on : ''} ${className}`}
      aria-pressed={on}
      aria-label={`${sign}, 다녀왔어요`}
      onClick={() => {
        if (!on) sound('stamp')
        toggle({ region, slug, sign })
      }}
    >
      <Foot />
      {on ? '다녀온 집' : '다녀왔어요'}
    </button>
  )
}
