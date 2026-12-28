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
  '오늘 밥은 누가 쏠까요? 동네 맛집을 사고파는 판에서 꼴찌가 밥값을 냅니다. AI 여섯 곳도 자기가 추천한 집에 돈을 걸고, 지면 각서를 씁니다. 전국 75개 동네, 날마다 새 판. 데이터 출처 GenRank.com.'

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
