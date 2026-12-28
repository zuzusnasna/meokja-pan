const BASE = 'https://www.genrank.com/api/v2'

export class GenRankError extends Error {
  /** HTTP 상태. 연결하지 못했으면 0 */
  readonly status: number
  /** 429일 때 기다리라고 한 초 */
  readonly retryAfter: number | null
  constructor(message: string, status = 0, retryAfter: number | null = null) {
    super(message)
    this.name = 'GenRankError'
    this.status = status
    this.retryAfter = retryAfter
  }
}

export interface CallOptions {
  key?: string
  /** 한 번 부를 때 기다리는 시간(ms) */
  timeout?: number
  tries?: number
  /** 429 안내를 따라 기다릴 수 있는 가장 긴 시간(초) */
  maxWait?: number
  fetch?: typeof fetch
  wait?: (ms: number) => Promise<void>
}

export interface Reply<T> {
  data: T
  /** 오늘 남은 호출 수 */
  remaining: number | null
  /** GenRank.com이 예전 답을 대신 보냈는지 */
  stale: boolean
}

const sleep = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

/** 서버에서만 부른다. 키는 환경 변수 GENRANK_API_KEY에서 읽고 주소나 기록에 남기지 않는다. */
export async function call<T>(path: string, options: CallOptions = {}): Promise<Reply<T>> {
  const { key = process.env.GENRANK_API_KEY ?? '', timeout = 9_000, tries = 2, maxWait = 4, fetch: get = fetch, wait = sleep } = options
  if (!key) throw new GenRankError('GENRANK_API_KEY가 없습니다')
  const url = `${BASE}${path}${path.includes('?') ? '&' : '?'}language=ko`

  let last = new GenRankError('GenRank.com에 연결하지 못했습니다')
  for (let turn = 1; turn <= tries; turn++) {
    let res: Response
    try {
      res = await get(url, { headers: { authorization: `Bearer ${key}`, accept: 'application/json' }, signal: AbortSignal.timeout(timeout), cache: 'no-store' })
      if (res.ok) {
        const left = res.headers.get('x-quota-remaining')
        return { data: (await res.json()) as T, remaining: left === null ? null : Number(left), stale: res.headers.has('x-genrank-stale') }
      }
    } catch (cause) {
      last = new GenRankError(`GenRank.com에 연결하지 못했습니다: ${cause instanceof Error ? cause.name : '알 수 없음'}`)
      if (turn < tries) await wait(400 * turn)
      continue
    }
    const body = (await res.json().catch(() => ({}))) as { retry_after_seconds?: number }
    const after = body.retry_after_seconds ?? (Number(res.headers.get('retry-after')) || null)
    last = new GenRankError(`GenRank.com 응답 ${res.status}`, res.status, after)
    const again = res.status === 429 ? (after ?? 1) <= maxWait : res.status >= 500
    if (!again) throw last
    if (turn < tries) await wait(res.status === 429 ? (after ?? 1) * 1000 : 400 * turn)
  }
  throw last
}
