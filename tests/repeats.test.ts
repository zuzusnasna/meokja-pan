import { describe, expect, it } from 'vitest'
import type { First } from '@/lib/board/firsts'
import { echoAll, echoIn, echoOf, follow, rowsOf, swayOf, type Asked } from '@/lib/board/repeats'
import type { ApiResult } from '@/lib/genrank/types'

const f = (ai: string, sign: string, slug = `${sign}-slug`): First => ({ ai, slug, sign })
const week = (n: number, ...firsts: First[]): Asked => ({ week: `2026-12-0${n}`, firsts })

describe('follow: 지난 답에 이번 답을 잇는다', () => {
  it('최근 네 번만 남기고, 같은 주를 다시 받으면 바꿔 끼운다', () => {
    const four = [1, 2, 3, 4].map((n) => week(n, f('gpt', `집${n}`)))
    expect(follow(four, week(5, f('gpt', '집5'))).map((w) => w.week)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'])
    const again = follow(four, week(4, f('gpt', '새집')))
    expect(again).toHaveLength(4)
    expect(again.at(-1)!.firsts[0]!.sign).toBe('새집')
  })

  it('이번 주보다 나중 주는 잇지 않는다', () => {
    expect(follow([week(6, f('gpt', '가집'))], week(5, f('gpt', '나집'))).map((w) => w.week)).toEqual(['2026-12-05'])
  })

  it('주마다 다르게 적은 같은 집은 이번 주 이름으로 맞춘다', () => {
    const got = follow([week(1, f('gpt', '김네집 평택본점', 'a')), week(2, f('gpt', '김네집', 'b'))], week(3, f('gpt', '평택 김네집', 'c')))
    expect(got.map((w) => w.firsts[0]!.slug)).toEqual(['c', 'c', 'c'])
  })
})

describe('rowsOf: AI마다 네 번 물은 결과', () => {
  const weeks = [week(1, f('gpt', '가집'), f('claude', '마포옥')), week(2, f('gpt', '나집'), f('claude', '마포옥')), week(3, f('claude', '마포옥'))]
  it('AI 순서대로 줄을 세우고 몇 집을 불렀는지 센다', () => {
    const [gpt, claude] = rowsOf(weeks, ['gpt', 'claude'])
    expect(gpt).toMatchObject({ ai: 'gpt', kinds: 2, answers: 2 })
    expect(gpt!.picks.map((p) => p?.sign ?? null)).toEqual(['가집', '나집', null])
    expect(claude).toMatchObject({ ai: 'claude', kinds: 1, answers: 3 })
  })
  it('한 번도 답하지 않은 AI는 뺀다', () => expect(rowsOf(weeks, ['gemini', 'gpt']).map((r) => r.ai)).toEqual(['gpt']))
})

describe('swayOf: 모든 동네를 합쳐 얼마나 흔들렸나', () => {
  const place = (...signs: string[]) => signs.map((s, i) => week(i + 1, f('gpt', s)))
  it('네 번 내내 같은 집, 네 번 다 다른 집을 센다. 네 번을 다 답하지 않았으면 세지 않는다', () => {
    const got = swayOf([place('가', '가', '가', '가'), place('가', '나', '다', '라'), place('가', '가', '나', '나'), place('가', '가')])
    expect(got).toEqual({ asked: 3, kept: 1, changed: 1, by: { gpt: { asked: 3, kept: 1, changed: 1 } } })
  })
  it('아무것도 없으면 0이다', () => expect(swayOf([])).toEqual({ asked: 0, kept: 0, changed: 0, by: {} }))
})

describe('echoOf: 한 동네에서 같은 집이 얼마나 다시 나왔나', () => {
  const shop = (sign: string, times: number) => ({ slug: sign, sign, times })
  it('한 번 나오고 만 집, 빠짐없이 나온 집, 가장 많이 나온 집을 고른다', () => {
    const e = echoOf([shop('가', 1), shop('나', 1), shop('다', 18), shop('라', 5), shop('마', 1)], 24)
    expect(e).toMatchObject({ asks: 24, total: 5, once: 3, always: 0 })
    expect(e.top.map((s) => s.sign)).toEqual(['다', '라', '가', '나', '마'])
    expect(echoOf([shop('가', 24)], 24).always).toBe(1)
  })
  it('가장 많이 나온 집은 다섯 곳까지만 담는다', () => {
    expect(
      echoOf(
        Array.from({ length: 9 }, (_, i) => shop(`집${i}`, i + 1)),
        24,
      ).top,
    ).toHaveLength(5)
  })
  it('동네를 모두 합치면 집 수는 더하고, 많이 나온 집은 동네와 함께 다시 줄 세운다', () => {
    const all = echoAll([
      ['mapo', echoOf([shop('가', 9), shop('나', 1)], 24)],
      ['busan', echoOf([shop('다', 20), shop('라', 24)], 24)],
    ])
    expect(all).toMatchObject({ asks: 24, total: 4, once: 1, always: 1 })
    expect(all.top[0]).toEqual({ region: 'busan', slug: '라', sign: '라', times: 24 })
    expect(all.top.map((s) => s.region)).toEqual(['busan', 'busan', 'mapo', 'mapo'])
  })
})

describe('echoIn: 답에서 바로 센다', () => {
  const cells = (list: [ai: string, shop: string, mentions: number][]) =>
    list.map(([model_id, name, mentions]) => ({ model_id, entity_id: name, trials: 4, mentions }))
  const asked = (leaf: string, list: [string, string, number][]) =>
    ({
      question: { slug: `${leaf}--mapo`, text: '' },
      week_start: '2026-12-27',
      models: [],
      responses: [],
      entities: [...new Set(list.map(([, name]) => name))].map((name) => ({ id: name, slug: name, name, kind: null })),
      cells_4w: { from_week: '', to_week: '', cells: cells(list) },
    }) as unknown as ApiResult
  it('맛집 질문만 보고, AI마다 물은 횟수를 더한다', () => {
    const got = echoIn(
      { slug: 'mapo', places: ['마포'] },
      [
        asked('places-dining', [
          ['gpt', '마포옥', 4],
          ['claude', '마포옥', 3],
          ['gpt', '을밀대', 1],
        ]),
        asked('places-dining-korean', [['gpt', '역전회관', 4]]),
      ],
      'bap',
    )
    expect(got).toMatchObject({ asks: 8, total: 2, once: 1, always: 0 })
    expect(got.top[0]).toMatchObject({ sign: '마포옥', times: 7 })
  })
})
