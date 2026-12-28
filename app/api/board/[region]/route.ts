import type { PoolReply } from '@/components/useFreshPool'
import { poolsOf } from '@/lib/server/boards'

export async function GET(request: Request, { params }: { params: Promise<{ region: string }> }) {
  const { region } = await params
  const menu = new URL(request.url).searchParams.get('menu') === 'coffee' ? 'coffee' : 'bap'
  const found = await poolsOf(region)
  if (!found) return Response.json({ error: '없는 동네입니다' }, { status: 404 })
  const { week, pools, live } = found
  const keep = live ? 1800 : 120
  return Response.json({ week, shops: pools[menu], live } satisfies PoolReply, {
    headers: { 'Cache-Control': `public, max-age=60, s-maxage=${keep}, stale-while-revalidate=${keep * 4}` },
  })
}
