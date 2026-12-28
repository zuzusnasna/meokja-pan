import { describe, expect, it } from 'vitest'
import type { Shop } from '@/lib/board/pool'
import { whoText } from '@/lib/who'

const GPT = 'openai/gpt-6-luna'
const CLAUDE = 'anthropic/claude-haiku-5.5'
const GEMINI = 'google/gemini-3.5-flash-lite'
const MODELS = [GPT, CLAUDE, GEMINI]
const shop = (ais: string[], hits: number[], asked = 4) => ({ ais, hits, asked }) as Shop

describe('어느 AI가 이 집을 불렀나', () => {
  it('모두 불렀으면 그렇다고 적는다', () => {
    expect(whoText(shop(MODELS, [1, 2, 1]), MODELS)).toBe('AI 세 곳이 모두 한 번은 부른 집입니다.')
  })

  it('한 곳만 불렀으면 그 이름을 앞세운다', () => {
    expect(whoText(shop([CLAUDE], [2]), MODELS)).toBe('클로드만 부른 집입니다. 나머지 두 곳의 답에는 나오지 않았습니다.')
  })

  it('부르지 않은 곳을 적는다', () => {
    expect(whoText(shop([GPT, GEMINI], [1, 2]), MODELS)).toBe('AI 두 곳이 불렀습니다. 클로드의 답에는 나오지 않았습니다.')
  })

  it('물을 때마다 빠짐없이 부른 AI가 있으면 덧붙인다', () => {
    expect(whoText(shop([GPT, GEMINI], [4, 1]), MODELS)).toBe('AI 두 곳이 불렀습니다. 클로드의 답에는 나오지 않았습니다. GPT는 물을 때마다 이 집을 불렀습니다.')
  })
})
