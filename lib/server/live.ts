import type { Archive } from '../board/archive.ts'
import { firstsOf, type First } from '../board/firsts.ts'
import { buildPool, type Menu, type Shop } from '../board/pool.ts'
import { GenRankError, type Reply } from '../genrank/client.ts'
import type { ApiResult, ApiRun } from '../genrank/types.ts'
import { placesOf, type Region } from '../regions.ts'

export interface Pools {
  week: string
  pools: Record<Menu, Shop[]>
  /** AI가 맨 먼저 부른 집 */
  firsts: Record<Menu, First[]>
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

class NotYet extends Error {}

/** 다음 한국 시간 자정 */
const midnightKst = (now: number) => (Math.floor((now + 9 * HOUR * 1000) / 86_400_000) + 1) * 86_400_000 - 9 * HOUR * 1000

/**
 * 동네 판을 GenRank.com API에서 만든다. 지수는 한 주에 한 번 바뀌므로 동네마다 주 1회만 부르고,
 * 느리거나 멈추거나 한도에 닿으면 저장해 둔 판으로 게임을 계속한다.
 */
export function createBoards({ archive, call, cached, now }: Parts) {
  /** GenRank.com에 닿지 않거나 한도에 닿으면 모든 동네가 함께 쉰다 */
  let restUntil = 0
  /** 답이 아직 바뀌지 않은 동네는 그 동네만 쉰다 */
  const resting = new Map<string, number>()
  /** 마지막으로 확인한 가장 최근 측정 */
  let seen = { week: '', at: 0 }

  const guarded = async <T>(path: string): Promise<Reply<T>> => {
    const reply = await call<T>(path)
    if (reply.remaining !== null && reply.remaining < FLOOR) restUntil = midnightKst(now())
    return reply
  }

  /** 같은 것을 동시에 여럿이 물으면 한 번만 부른다. */
  const flying = new Map<string, Promise<unknown>>()
  const once = <T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> => {
    const going = flying.get(key) as Promise<T> | undefined
    if (going) return going
    const started = cached(key, ttl, load).finally(() => flying.delete(key))
    flying.set(key, started)
    return started
  }

  const latestWeek = async () => {
    const week = await once('week', 3 * HOUR, async () => {
      const { data, stale } = await guarded<{ runs: ApiRun[] }>('/runs?scope=regional&weeks=1')
      if (stale) throw new GenRankError('GenRank.com이 예전 답을 보냈습니다')
      const week = data.runs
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

  /** 그 주 답으로 만든 판. 가게가 모자라면 null이고, 그 주에는 다시 묻지 않는다. */
  const fresh = (region: Region, week: string) =>
    once(`board:${region.slug}:${week}`, 8 * 24 * HOUR, async () => {
      const { data } = await guarded<{ results: ApiResult[] }>(`/questions/results?slugs=${region.questions.join(',')}`)
      const results = data.results.filter((r) => r.week_start === week)
      if (results.length === 0) throw new NotYet(`${week} 주의 답이 아직 없습니다`)
      const place = { slug: region.slug, places: placesOf(region) }
      const pools = { bap: buildPool(place, results, 'bap'), coffee: buildPool(place, results, 'coffee') }
      if (pools.bap.length < 12 || pools.coffee.length < 12) return null
      return { pools, firsts: { bap: firstsOf(place, results, 'bap'), coffee: firstsOf(place, results, 'coffee') } }
    })

  /** 저장해 둔 판도 가장 최근 측정으로 만든 것이라면 그렇다고 알린다. */
  const savedOf = (slug: string): Pools => ({
    week: archive.week,
    pools: archive.pools[slug]!,
    firsts: archive.firsts[slug]!,
    live: seen.week === archive.week && now() - seen.at < 6 * HOUR * 1000,
  })
  const regionOf = (slug: string) => archive.regions.find((r) => r.slug === slug)

  return {
    saved: (slug: string) => (regionOf(slug) ? savedOf(slug) : null),
    async get(slug: string): Promise<Pools | null> {
      const region = regionOf(slug)
      if (!region) return null
      if (now() < Math.max(restUntil, resting.get(slug) ?? 0)) return savedOf(slug)
      try {
        const week = await latestWeek()
        if (now() < restUntil) return savedOf(slug)
        const made = await fresh(region, week)
        return made ? { week, ...made, live: true } : savedOf(slug)
      } catch (error) {
        // 연결 실패, 한도, 틀린 키, 서버 오류는 어느 동네나 같다. 그 밖은 이 동네만의 일이다.
        if (error instanceof GenRankError && error.status !== 400 && error.status !== 404)
          restUntil = Math.max(restUntil, now() + (error.status === 429 ? (error.retryAfter ?? 60) * 1000 : 5 * 60_000))
        else resting.set(slug, now() + HOUR * 1000)
        return savedOf(slug)
      }
    },
  }
}
