'use client'

import { useMemo, useRef, useState } from 'react'
import { fingerprint } from '@/lib/fingerprint'
import styles from './Thumb.module.css'

const HOLD = 650

/** 꾹 누르면 지장이 찍히는 자리. 자판으로는 엔터를 누르면 된다. */
export function Thumb({ name, done, onDone }: { name: string; done: boolean; onDone: () => void }) {
  const lines = useMemo(() => fingerprint(name), [name])
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const press = () => {
    if (done) return
    setHolding(true)
    timer.current = setTimeout(() => {
      setHolding(false)
      onDone()
    }, HOLD)
  }
  const lift = () => {
    clearTimeout(timer.current)
    setHolding(false)
  }

  return (
    <button
      type="button"
      data-go={done ? undefined : 'thumb'}
      className={`${styles.pad} ${holding ? styles.holding : ''} ${done ? styles.done : ''}`}
      aria-label={done ? `${name}의 지장` : `${name}의 지장 찍기`}
      disabled={done}
      onPointerDown={press}
      onPointerUp={lift}
      onPointerLeave={lift}
      onPointerCancel={lift}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && !done && onDone()}
    >
      <svg viewBox="0 0 100 124" aria-hidden="true">
        {lines.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
      {!done && <span>지장</span>}
    </button>
  )
}
