import { describe, expect, it, vi } from 'vitest'
import { call, GenRankError } from '@/lib/genrank/client'

const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers })
const wait = vi.fn(async () => {})

describe('call: GenRank.com API 호출', () => {
  it('키를 머리말로만 보내고 language=ko를 붙인다', async () => {
    const fetch = vi.fn(async () => reply(200, { runs: [] }, { 'X-Quota-Remaining': '41' }))
    const r = await call('/runs?scope=regional', { key: 'grk_test', fetch, wait })
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://www.genrank.com/api/v2/runs?scope=regional&language=ko')
    expect(url).not.toContain('grk_')
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer grk_test')
    expect(r).toMatchObject({ data: { runs: [] }, remaining: 41, stale: false })
  })

  it('429면 안내한 시간만큼 기다렸다가 다시 부른다', async () => {
    wait.mockClear()
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply(429, { retry_after_seconds: 3 }))
      .mockResolvedValueOnce(reply(200, { ok: 1 }))
    expect((await call('/runs', { key: 'k', fetch, wait, maxWait: 5 })).data).toEqual({ ok: 1 })
    expect(wait).toHaveBeenCalledWith(3000)
  })

  it('너무 오래 기다리라고 하면 기다리지 않고 알린다', async () => {
    const fetch = vi.fn(async () => reply(429, { retry_after_seconds: 3600 }))
    await expect(call('/runs', { key: 'k', fetch, wait, maxWait: 5 })).rejects.toMatchObject({ status: 429, retryAfter: 3600 })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('503과 연결 실패는 다시 해 보고, 끝내 안 되면 알린다', async () => {
    const down = vi
      .fn()
      .mockResolvedValueOnce(reply(503, {}))
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(reply(200, { ok: 1 }))
    expect((await call('/runs', { key: 'k', fetch: down, wait, tries: 3 })).data).toEqual({ ok: 1 })
    const dead = vi.fn(async () => reply(503, {}))
    await expect(call('/runs', { key: 'k', fetch: dead, wait, tries: 2 })).rejects.toBeInstanceOf(GenRankError)
    expect(dead).toHaveBeenCalledTimes(2)
  })

  it('401이나 404는 다시 부르지 않는다', async () => {
    const fetch = vi.fn(async () => reply(401, { error: { message: 'bad key' } }))
    await expect(call('/runs', { key: 'k', fetch, wait, tries: 3 })).rejects.toMatchObject({ status: 401 })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('키가 없으면 부르지 않는다', async () => {
    const fetch = vi.fn()
    await expect(call('/runs', { key: '', fetch, wait })).rejects.toMatchObject({ status: 0 })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('오래 걸리면 끊는다', async () => {
    const fetch = vi.fn(
      (_: unknown, init?: RequestInit) => new Promise<Response>((_, no) => init!.signal!.addEventListener('abort', () => no(init!.signal!.reason))),
    )
    await expect(call('/runs', { key: 'k', fetch: fetch as never, wait, timeout: 20, tries: 1 })).rejects.toBeInstanceOf(GenRankError)
  })
})
