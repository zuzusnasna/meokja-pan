import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/jua/400.css'
import '@fontsource/yeon-sung/400.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { SITE } from '@/lib/site'

const title = '먹자판: AI가 추천한 우리 동네 맛집 보드게임'
const description =
  '이긴 사람이 고르고, 진 사람이 쏩니다. AI 여섯 곳이 추천한 우리 동네 맛집이 판에 오르는 종이 보드게임. 전국 75개 동네, 매주 새 판. 데이터 출처 GenRank.com.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: title, template: '%s | 먹자판' },
  description,
  applicationName: '먹자판',
  openGraph: { type: 'website', siteName: '먹자판', locale: 'ko_KR', title, description, url: '/' },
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
