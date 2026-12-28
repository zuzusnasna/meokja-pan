import { newsCard, shareSize } from '@/lib/server/shareCard'

export const alt = '먹자신문 1면. 네 번 물어 네 번 다 같은 밥집을 댄 비율과 AI마다의 막대그래프'
export const size = shareSize
export const contentType = 'image/png'

export default function Image() {
  return newsCard()
}
