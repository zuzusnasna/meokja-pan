import { dayOfImage } from '@/lib/links'
import { leagueCard } from '@/lib/server/shareCard'

/** 전국 리그의 공유 그림. 날마다 결과가 쌓이므로 주소에 날짜를 넣어 새 그림을 받게 한다. */
export async function GET(_: Request, { params }: { params: Promise<{ image: string }> }) {
  return dayOfImage((await params).image) ? leagueCard() : new Response('그런 그림이 없습니다', { status: 404 })
}
