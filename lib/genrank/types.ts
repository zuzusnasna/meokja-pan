/** GenRank.com API v2 응답 가운데 먹자판이 쓰는 부분만 적었다. https://www.genrank.com/api/v2/docs */

export interface ApiEntity {
  id: string
  slug: string
  name: string
}

export interface ApiAnswer {
  model_id: string
  week_start: string
  status: 'ok' | 'empty' | 'failed'
  response_text: string | null
  entities: (ApiEntity & { rank: number | null; role: string })[]
}

/** 최근 4주 동안 한 AI가 한 가게를 몇 번 불렀는지. */
export interface ApiCell {
  model_id: string
  entity_id: string
  trials: number
  mentions: number
}

export interface ApiResult {
  question: { slug: string; text: string }
  week_start: string
  models: { model_id: string; name: string }[]
  responses: ApiAnswer[]
  cells_4w: { from_week: string; to_week: string; cells: ApiCell[] }
  entities: ApiEntity[]
}

export interface ApiRun {
  week_start: string
  scope: string
  status: 'running' | 'completed' | 'failed'
  completed_at: string | null
}
