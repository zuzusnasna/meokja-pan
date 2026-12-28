import { newsCard, shareSize } from '@/lib/server/shareCard'

export const alt = '먹자신문 1면. AI 여섯 곳이 모두 부른 밥집의 수와 막대그래프'
export const size = shareSize
export const contentType = 'image/png'

export default function Image() {
  return newsCard()
}
