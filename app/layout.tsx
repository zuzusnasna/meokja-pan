import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/jua/400.css'
import '@fontsource/yeon-sung/400.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { SITE } from '@/lib/site'

const title = '먹자판: AI를 주사위로 쓰는 밥값 내기'
const description =
  'AI에게 맛집을 물으면 물을 때마다 다른 집을 댑니다. 그래서 주사위로 씁니다. AI가 실제로 댄 집으로 말이 가고, 꼴찌가 오늘 밥값을 냅니다. 전국 75개 동네, 날마다 새 판. 데이터 출처 GenRank.com.'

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
