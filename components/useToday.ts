'use client'

import { useEffect, useState } from 'react'
import { todayKst, untilTomorrow } from '@/lib/day'

/** 한국 시간으로 오늘. 쪽을 만든 날로 시작해서, 화면이 켜지거나 자정을 넘기면 바로 고친다. */
export function useToday(first: string): string {
  const [day, setDay] = useState(first)
  useEffect(() => {
    const check = () => setDay(todayKst())
    check()
    const timer = setTimeout(check, untilTomorrow() + 500)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [day])
  return day
}
