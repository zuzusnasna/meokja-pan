import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { unstable_cache } from 'next/cache'
import { faceOf } from '../ais.ts'
import type { Archive } from '../board/archive.ts'
import { call } from '../genrank/client.ts'
import { createBoards, type Pools } from '../genrank/refresh.ts'

export const archive = JSON.parse(gunzipSync(readFileSync(join(process.cwd(), 'data/boards.json.gz'))).toString()) as Archive

export const regions = archive.regions
/** 화면에 늘어놓는 AI 순서. 어느 쪽에서나 같다. */
const CANS = ['tuna', 'peach', 'fish', 'ham', 'corn', 'snail']
export const modelsInOrder = Object.keys(archive.models).sort((a, b) => CANS.indexOf(faceOf(a).can) - CANS.indexOf(faceOf(b).can))

export const regionOf = (slug: string) => regions.find((r) => r.slug === slug) ?? null

const boards = createBoards({
  archive,
  call,
  cached: (key, ttl, load) => unstable_cache(load, ['meokja-pan', 'pools-4', key], { revalidate: ttl })(),
  now: Date.now,
})

/** 빌드할 때는 저장해 둔 판으로 쪽을 만들어 호출을 아끼고, 배포된 뒤에는 API에서 확인한다. */
export const poolsOf = async (slug: string): Promise<Pools | null> =>
  process.env.NEXT_PHASE === 'phase-production-build' ? boards.saved(slug) : boards.get(slug)
