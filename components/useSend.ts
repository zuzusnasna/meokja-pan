'use client'

import { useRef, useState } from 'react'
import { sendImage } from './sendImage'

/** 그림을 그려 다른 앱으로 보낸다. 같은 이름의 그림은 한 번만 그린다. */
export function useSend(make: () => Promise<Blob>, name: string, text: string) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const drawn = useRef<{ name: string; file: Promise<File> } | null>(null)

  const draw = () => {
    if (drawn.current?.name !== name) {
      const file = make()
        .then((blob) => new File([blob], name, { type: 'image/png' }))
        .catch((e) => {
          drawn.current = null
          throw e
        })
      drawn.current = { name, file }
    }
    return drawn.current!.file
  }
  const send = async () => {
    setState('busy')
    try {
      await sendImage(await draw(), text)
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  return { state, draw, send }
}
