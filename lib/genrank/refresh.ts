import type { Archive } from '../board/archive.ts'
import { firstsOf } from '../board/firsts.ts'
import { buildPool, type Menu, type Shop } from '../board/pool.ts'
import { echoIn, follow, type Asked, type Echo } from '../board/repeats.ts'
import { placesOf, type Region } from '../regions.ts'
import { GenRankError, type Reply } from './client.ts'
import type { ApiResult, ApiRun } from './types.ts'

/*
 * 새 측정이 나오면 판을 다시 만드는 순서 (아래 refresh)
 *
 * 1. 3시간에 한 번 GET /runs로 가장 최근에 끝난 측정 주를 묻는다.
 * 2. 새 주가 나왔으면 그 동네를 처음 여는 요청에서 GET /questions/results로 그 주의 답을 다시 받는다.
 * 3. 받은 답으로 판, 땅값, 소개 문장, 네 주의 표를 다시 만들어 저장한다. 같은 주에는 다시 부르지 않는다.
 * 4. 받지 못하면 저장해 둔 판을 내주고, 왜 그런지(why)를 화면에 알린다.
 *
 * 월요일 아침에는 scripts/snapshot.ts가 75곳을 한꺼번에 받아 저장해 둔 판 자체를 바꾼다. (.github/workflows/weekly.yml)
 */
const HOUR = 3600
/** 새 측정 주가 나왔는지 묻는 간격(초) */
export const CHECK_EVERY = 3 * HOUR
/** 한 주의 판을 저장해 두는 기간(초). 다음 측정이 끝날 때까지 남아 있어야 한다 */
export const KEEP_FOR = 8 * 24 * HOUR
/** 오늘 남은 호출이 이보다 적으면 새 판을 만들지 않는다. 질문 하나가 한 건이고, 한 동네에 많아야 6건을 쓴다. */
export const FLOOR = 24

/**
 * 가장 최근 측정으로 판을 깔지 못한 까닭. 화면이 까닭마다 다른 말로 알린다.
 * down: 연결 실패나 서버 오류, limit: 호출 한도, early: 이번 주 답이 아직 덜 모임, few: 답에 나온 가게가 모자람
 */
export type Why = 'down' | 'limit' | 'early' | 'few'

export interface Pools {
  week: string
  pools: Record<Menu, Shop[]>
  /** 최근 네 번 물었을 때 AI가 맨 먼저 부른 집 */
  weeks: Record<Menu, Asked[]>
  /** 최근 네 번의 답에 같은 집이 얼마나 다시 나왔나 */
  echo: Record<Menu, Echo>
  /** 가장 최근 측정으로 만든 판인지 GenRank.com API에서 확인했으면 true */
  live: boolean
  /** live가 false일 때 그 까닭 */
  why: Why | null
}

export interface Parts {
  archive: Archive
  call: <T>(path: string) => Promise<Reply<T>>
  /** 여러 서버가 함께 쓰는 저장소. 같은 key는 ttl초 동안 다시 load하지 않는다 */
  cached: <T>(key: string, ttl: number, load: () => Promise<T>) => Promise<T>
  now: () => number
}

/** 그 동네의 이번 주 답이 아직 없다 */
class NotYet extends Error {}
/** 한도에 닿았거나 연결되지 않아 쉬는 중이라 부르지 않았다 */
class Resting extends Error {}

interface Rest {
  /** 이때까지 부르지 않는다 */
  until: number
  why: Why
}

/** 다음 한국 시간 자정 */
const midnightKst = (now: number) => (Math.floor((now + 9 * HOUR * 1000) / 86_400_000) + 1) * 86_400_000 - 9 * HOUR * 1000

type Call = Parts['call']

/** 가장 최근에 끝난 측정 주를 묻는다. */
async function latestWeek(call: Call): Promise<string> {
  const { data, stale } = await call<{ runs: ApiRun[] }>('/runs?scope=regional&weeks=1')
  if (stale) throw new GenRankError('GenRank.com이 예전 답을 보냈습니다')
  const week = data.runs
    .filter((r) => r.status === 'completed')
    .map((r) => r.week_start)
    .sort()
    .at(-1)
  if (!week) throw new GenRankError('끝난 측정이 없습니다')
  return week
}

/** 그 주의 답을 받아 판을 새로 만든다. 가게가 모자라면 null이고, 그 주에는 다시 묻지 않는다. */
async function newBoard(call: Call, region: Region, week: string) {
  const { data } = await call<{ results: ApiResult[] }>(`/questions/results?slugs=${region.questions.join(',')}`)
  const results = data.results.filter((r) => r.week_start === week)
  if (results.length === 0) throw new NotYet(`${week} 주의 답이 아직 없습니다`)
  const place = { slug: region.slug, places: placesOf(region) }
  const pools = { bap: buildPool(place, results, 'bap'), coffee: buildPool(place, results, 'coffee') }
  if (pools.bap.length < 12 || pools.coffee.length < 12) return null
  return {
    pools,
    firsts: { bap: firstsOf(place, results, 'bap'), coffee: firstsOf(place, results, 'coffee') },
    echo: { bap: echoIn(place, results, 'bap'), coffee: echoIn(place, results, 'coffee') },
  }
}

/**
 * 동네 판을 GenRank.com API에서 만든다. 느리거나 멈추거나 한도에 닿으면 저장해 둔 판으로 게임을 계속한다.
 */
export function createBoards({ archive, call, cached, now }: Parts) {
  /** GenRank.com에 닿지 않거나 한도에 닿으면 모든 동네가 함께 쉰다 */
  let rest: Rest = { until: 0, why: 'down' }
  /** 답이 아직 바뀌지 않은 동네는 그 동네만 쉰다 */
  const resting = new Map<string, Rest>()
  /** 마지막으로 확인한 가장 최근 측정 */
  let seen = { week: '', at: 0 }

  const guarded: Call = async <T>(path: string) => {
    if (now() < rest.until) throw new Resting()
    const reply = await call<T>(path)
    if (reply.remaining !== null && reply.remaining < FLOOR) rest = { until: midnightKst(now()), why: 'limit' }
    return reply
  }

  /** 저장한 것이 있으면 그것을 쓰고, 같은 것을 동시에 여럿이 물으면 한 번만 부른다. */
  const flying = new Map<string, Promise<unknown>>()
  const once = <T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> => {
    const going = flying.get(key) as Promise<T> | undefined
    if (going) return going
    const started = cached(key, ttl, load).finally(() => flying.delete(key))
    flying.set(key, started)
    return started
  }

  /** 새 측정이 나왔으면 판을 다시 만들고, 아니면 이미 만들어 저장한 판을 쓴다. */
  const refresh = async (region: Region) => {
    // GET /runs: 가장 최근에 끝난 측정 주를 3시간에 한 번 묻는다
    const turn = Math.floor(now() / (CHECK_EVERY * 1000))
    seen = await once(`week:${turn}`, CHECK_EVERY, async () => ({ week: await latestWeek(guarded), at: now() }))
    const { week } = seen

    // GET /questions/results: 새 주가 나오면 저장한 이름이 달라지므로, 그 주의 답을 다시 받아 판을 만들고 저장한다
    const board = await once(`board:${region.slug}:${week}`, KEEP_FOR, () => newBoard(guarded, region, week))
    return { week, board }
  }

  /** 저장해 둔 판도 가장 최근 측정으로 만든 것이라면 그렇다고 알린다. */
  const savedOf = (slug: string, why: Why): Pools => {
    const live = seen.week === archive.week && now() - seen.at < 6 * HOUR * 1000
    return { week: archive.week, pools: archive.pools[slug]!, weeks: archive.weeks[slug]!, echo: archive.echo[slug]!, live, why: live ? null : why }
  }
  const regionOf = (slug: string) => archive.regions.find((r) => r.slug === slug)

  return {
    saved: (slug: string) => (regionOf(slug) ? savedOf(slug, 'down') : null),
    async get(slug: string): Promise<Pools | null> {
      const region = regionOf(slug)
      if (!region) return null
      const pause = resting.get(slug)
      if (pause && now() < pause.until) return savedOf(slug, pause.why)
      try {
        const { week, board } = await refresh(region)
        if (!board) return savedOf(slug, 'few')
        const past = archive.weeks[slug]!
        const weeks = { bap: follow(past.bap, { week, firsts: board.firsts.bap }), coffee: follow(past.coffee, { week, firsts: board.firsts.coffee }) }
        return { week, pools: board.pools, weeks, echo: board.echo, live: true, why: null }
      } catch (error) {
        if (error instanceof Resting) return savedOf(slug, rest.why)
        // 연결 실패, 한도, 틀린 키, 서버 오류는 어느 동네나 같다. 그 밖은 이 동네만의 일이다.
        const why: Why = error instanceof NotYet ? 'early' : error instanceof GenRankError && error.status === 429 ? 'limit' : 'down'
        if (error instanceof GenRankError && error.status !== 400 && error.status !== 404) {
          const until = now() + (why === 'limit' ? (error.retryAfter ?? 60) * 1000 : 5 * 60_000)
          if (until > rest.until) rest = { until, why }
        } else resting.set(slug, { until: now() + HOUR * 1000, why })
        return savedOf(slug, why)
      }
    },
  }
}
