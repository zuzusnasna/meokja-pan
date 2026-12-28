import type { PoolReply } from '@/components/useFreshPool'
import { poolsOf } from '@/lib/server/boards'

export async function GET(request: Request, { params }: { params: Promise<{ region: string }> }) {
  const { region } = await params
  const menu = new URL(request.url).searchParams.get('menu') === 'coffee' ? 'coffee' : 'bap'
  const found = await poolsOf(region)
  if (!found) return Response.json({ error: '없는 동네입니다' }, { status: 404 })
  const { week, pools, live, why } = found
  // 최신으로 확인하지 못한 답은 곧 다시 물을 수 있게 잠깐만 둔다
  const keep = live ? 1800 : 30
  return Response.json({ week, shops: pools[menu], live, why } satisfies PoolReply, {
    headers: { 'Cache-Control': `public, max-age=${live ? 60 : 0}, s-maxage=${keep}, stale-while-revalidate=${live ? 7200 : 0}` },
  })
}
