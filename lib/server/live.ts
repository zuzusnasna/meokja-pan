import type { Archive } from '../board/archive.ts'
import { buildPool, type Menu, type Shop } from '../board/pool.ts'
import { GenRankError, type Reply } from '../genrank/client.ts'
import type { ApiResult, ApiRun } from '../genrank/types.ts'
import { placesOf } from '../regions.ts'

export interface Pools {
  week: string
  pools: Record<Menu, Shop[]>
  /** 가장 최근 측정으로 만든 판인지 GenRank.com API에서 확인했으면 true */
  live: boolean
}

export interface Parts {
  archive: Archive
  call: <T>(path: string) => Promise<Reply<T>>
  /** 여러 서버가 함께 쓰는 저장소. 같은 key는 ttl초 동안 다시 load하지 않는다 */
  cached: <T>(key: string, ttl: number, load: () => Promise<T>) => Promise<T>
  now: () => number
}

/** 오늘 남은 호출이 이보다 적으면 새 판을 만들지 않는다. 질문 하나가 한 건이고, 한 동네에 많아야 6건을 쓴다. */
export const FLOOR = 24
const HOUR = 3600

/** 다음 한국 시간 자정 */
const midnightKst = (now: number) => (Math.floor((now + 9 * HOUR * 1000) / 86_400_000) + 1) * 86_400_000 - 9 * HOUR * 1000

/**
 * 동네 판을 GenRank.com API에서 만든다. 지수는 한 주에 한 번 바뀌므로 동네마다 주 1회만 부르고,
 * 느리거나 멈추거나 한도에 닿으면 저장해 둔 판으로 게임을 계속한다.
 */
export function createBoards({ archive, call, cached, now }: Parts) {
  let restUntil = 0
  /** 마지막으로 확인한 가장 최근 측정 */
  let seen = { week: '', at: 0 }

  const guarded = async <T>(path: string): Promise<T> => {
    const { data, remaining } = await call<T>(path)
    if (remaining !== null && remaining < FLOOR) restUntil = midnightKst(now())
    return data
  }

  const latestWeek = async () => {
    const week = await cached('week', 3 * HOUR, async () => {
      const { runs } = await guarded<{ runs: ApiRun[] }>('/runs?scope=regional&weeks=1')
      const week = runs
        .filter((r) => r.status === 'completed')
        .map((r) => r.week_start)
        .sort()
        .at(-1)
      if (!week) throw new GenRankError('끝난 측정이 없습니다')
      return week
    })
    seen = { week, at: now() }
    return week
  }

  const fresh = (slug: string, week: string) =>
    cached(`board:${slug}:${week}`, 8 * 24 * HOUR, async () => {
      const region = archive.regions.find((r) => r.slug === slug)!
      const { results } = await guarded<{ results: ApiResult[] }>(`/questions/results?slugs=${region.questions.join(',')}`)
      const place = { slug, places: placesOf(region) }
      const pools = { bap: buildPool(place, results, 'bap'), coffee: buildPool(place, results, 'coffee') }
      if (pools.bap.length < 12 || pools.coffee.length < 12) throw new GenRankError('판을 깔기에 가게가 모자랍니다')
      return { week: results[0]!.week_start, pools }
    })

  /** 저장해 둔 판도 가장 최근 측정으로 만든 것이라면 그렇다고 알린다. */
  const savedOf = (slug: string): Pools => ({
    week: archive.week,
    pools: archive.pools[slug]!,
    live: seen.week === archive.week && now() - seen.at < 6 * HOUR * 1000,
  })

  return {
    saved: (slug: string) => (archive.pools[slug] ? savedOf(slug) : null),
    async get(slug: string): Promise<Pools | null> {
      if (!archive.pools[slug]) return null
      if (now() < restUntil) return savedOf(slug)
      try {
        const week = await latestWeek()
        if (now() < restUntil) return savedOf(slug)
        return { ...(await fresh(slug, week)), live: true }
      } catch (error) {
        const after = error instanceof GenRankError && error.status === 429 ? (error.retryAfter ?? 60) * 1000 : 5 * 60_000
        restUntil = Math.max(restUntil, now() + after)
        return savedOf(slug)
      }
    },
  }
}
