import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/jua/400.css'
import '@fontsource/yeon-sung/400.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { SITE } from '@/lib/site'

const title = '먹자판: 동네 맛집 걸고 하는 밥값 내기 보드게임'
const description =
  '1등이 오늘 갈 집을 고르고, 꼴찌가 밥값을 냅니다. AI 여섯 곳이 추천한 우리 동네 맛집으로 휴대폰 하나로 하는 보드게임. 전국 75개 동네, 날마다 새 판. 데이터 출처 GenRank.com.'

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
