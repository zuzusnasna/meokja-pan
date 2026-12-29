import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/jua/400.css'
import '@fontsource/yeon-sung/400.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ABOUT, LINE, SITE } from '@/lib/site'

const title = `먹자판: ${LINE}`

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: title, template: '%s | 먹자판' },
  description: ABOUT,
  applicationName: '먹자판',
  openGraph: { type: 'website', siteName: '먹자판', locale: 'ko_KR', title, description: ABOUT, url: '/' },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { themeColor: '#1d4a3a', viewportFit: 'cover' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
