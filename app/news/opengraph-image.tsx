import { newsCard, shareSize } from '@/lib/server/shareCard'

export const alt = '먹자신문 1면. 네이버의 두 AI와 구글의 두 AI가 같은 밥집을 먼저 댄 횟수를 네모로 센 그림'
export const size = shareSize
export const contentType = 'image/png'

export default function Image() {
  return newsCard()
}
