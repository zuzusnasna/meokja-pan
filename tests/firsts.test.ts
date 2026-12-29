import { describe, expect, it } from 'vitest'
import { firstsOf, questionOf, spreadOf } from '@/lib/board/firsts'
import type { ApiResult } from '@/lib/genrank/types'

const place = { slug: 'siheung', places: ['시흥', '오이도'] }

/** AI마다 부른 이름을 순서대로 적으면 GenRank.com 응답 모양으로 만든다. null이면 답을 받지 못한 것이다. */
const asked = (leaf: string, said: Record<string, string[] | null>): ApiResult => ({
  question: { slug: `${leaf}--siheung`, text: '시흥 맛집 추천해 줘' },
  week_start: '2026-12-27',
  models: Object.keys(said).map((model_id) => ({ model_id, name: model_id })),
  responses: Object.entries(said).map(([model_id, names]) => ({
    model_id,
    week_start: '2026-12-27',
    status: names ? 'ok' : 'failed',
    response_text: names?.join(', ') ?? null,
    // 응답의 순서와 상관없이 rank를 따르는지 보려고 거꾸로 담는다
    entities: (names ?? []).map((name, i) => ({ id: name, slug: `${name}-slug`, name, rank: i + 1, role: 'answer' })).reverse(),
  })),
  entities: [],
  cells_4w: { from_week: '', to_week: '', cells: [] },
})

describe('AI마다 맨 먼저 부른 집', () => {
  it('답변에 가장 먼저 나온 가게를 고른다', () => {
    const got = firstsOf(place, [asked('places-dining', { 'openai/gpt': ['역전회관', '마포옥'], 'google/gemini': ['마포옥', '역전회관'] })], 'bap')
    expect(got).toEqual([
      { ai: 'openai/gpt', slug: '역전회관-slug', sign: '역전회관' },
      { ai: 'google/gemini', slug: '마포옥-slug', sign: '마포옥' },
    ])
  })

  it('시장 골목과 체인점은 건너뛴다', () => {
    const got = firstsOf(place, [asked('places-dining', { 'openai/gpt': ['오이도 조개구이 거리', '샤브올데이 시흥점', '일번지'] })], 'bap')
    expect(got.map((f) => f.sign)).toEqual(['일번지'])
  })

  it('지점까지 적은 이름과 짧게 적은 이름을 한 집으로 본다', () => {
    const got = firstsOf(place, [asked('places-dining', { 'openai/gpt': ['청춘조개본점'], 'google/gemini': ['청춘조개 오이도본점'] })], 'bap')
    expect(new Set(got.map((f) => f.slug)).size).toBe(1)
    expect(new Set(got.map((f) => f.sign)).size).toBe(1)
  })

  it('답을 받지 못한 AI는 뺀다', () => {
    const got = firstsOf(place, [asked('places-dining', { 'openai/gpt': null, 'google/gemini': ['마포옥'] })], 'bap')
    expect(got.map((f) => f.ai)).toEqual(['google/gemini'])
  })

  it('밥판은 맛집 질문, 커피판은 카페 질문의 답을 본다', () => {
    const both = [
      asked('places-dining-korean', { 'openai/gpt': ['한식집'] }),
      asked('places-dining', { 'openai/gpt': ['밥집'] }),
      asked('places-cafes', { 'openai/gpt': ['찻집'] }),
    ]
    expect(firstsOf(place, both, 'bap')[0]!.sign).toBe('밥집')
    expect(firstsOf(place, both, 'coffee')[0]!.sign).toBe('찻집')
    expect(firstsOf(place, [], 'bap')).toEqual([])
  })
})

describe('동네마다 얼마나 갈렸나', () => {
  const f = (...signs: string[]) => signs.map((sign, i) => ({ ai: `ai${i}`, slug: sign, sign }))
  it('모두 같은 동네와 모두 다른 동네를 센다', () => {
    expect(spreadOf([f('가', '가', '가'), f('가', '나', '다'), f('가', '가', '나'), f('라', '마', '바')])).toEqual({
      places: 4,
      same: 1,
      apart: 2,
      by: [0, 1, 1, 2],
    })
  })
  it('두 곳도 답하지 않은 동네는 세지 않는다', () => {
    expect(spreadOf([[], f('가'), f('가', '나')])).toEqual({ places: 1, same: 0, apart: 1, by: [0, 0, 1] })
  })
})

describe('판을 깐 질문', () => {
  it('차림마다 맨 먼저 묻는 질문을 고른다. 없으면 비운다', () => {
    const asked = ['places-cafes--busan', 'places-dining-korean--busan', 'places-dining--busan']
    expect(questionOf(asked, 'bap')).toBe('places-dining--busan')
    expect(questionOf(asked, 'coffee')).toBe('places-cafes--busan')
    expect(questionOf([], 'bap')).toBeUndefined()
  })
})
