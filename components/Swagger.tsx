'use client'

import 'swagger-ui-dist/swagger-ui.css'
import { useEffect, useRef, useState } from 'react'
import styles from './Swagger.module.css'

const SAYS = {
  loading: '명세를 불러오는 중입니다.',
  failed: '명세 화면을 불러오지 못했습니다. 새로 고치거나 명세 파일을 직접 여세요.',
}

/** 명세 파일을 Swagger UI로 그린다. 큰 꾸러미라 이 쪽을 열었을 때만 받는다. */
export function Swagger({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')

  useEffect(() => {
    const root = box.current!
    let gone = false
    const show = (next: typeof state) => !gone && setState(next)
    // Swagger UI의 고르는 칸에는 이름이 없어서 화면 낭독기가 읽지 못한다.
    const names = new MutationObserver(() => {
      for (const row of root.querySelectorAll<HTMLElement>('tr[data-param-name]'))
        row.querySelector('select')?.setAttribute('aria-label', row.dataset.paramName!)
    })
    names.observe(root, { childList: true, subtree: true })
    import('swagger-ui-dist/swagger-ui-es-bundle.js')
      .then(({ default: SwaggerUI }) => {
        if (gone) return
        SwaggerUI({
          domNode: root,
          url,
          docExpansion: 'full',
          defaultModelsExpandDepth: 0,
          defaultModelExpandDepth: 3,
          displayRequestDuration: true,
          tryItOutEnabled: true,
          validatorUrl: null,
          onComplete: () => show('ready'),
        })
      })
      .catch(() => show('failed'))
    return () => {
      gone = true
      names.disconnect()
    }
  }, [url])

  return (
    <>
      {state !== 'ready' && (
        <p className={styles.wait} role="status">
          {SAYS[state]} <a href={url}>openapi.json</a>
        </p>
      )}
      <div ref={box} className={styles.box} />
    </>
  )
}
