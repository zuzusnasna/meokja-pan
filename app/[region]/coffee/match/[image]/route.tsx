import { dayOfImage } from '@/lib/links'
import { regionOf } from '@/lib/server/boards'
import { matchCard } from '@/lib/server/shareCard'

/** 그날 대국의 공유 그림. 주소에 날짜가 있어 어제 나눈 그림은 어제 결과를 그대로 보여 준다. */
export async function GET(_: Request, { params }: { params: Promise<{ region: string; image: string }> }) {
  const { region, image } = await params
  const day = dayOfImage(image)
  return day && regionOf(region) ? matchCard(region, 'coffee', day) : new Response('그런 그림이 없습니다', { status: 404 })
}
