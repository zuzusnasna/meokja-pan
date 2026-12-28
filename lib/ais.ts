/** GenRank.com이 재는 AI를 게임 안에서 부르는 이름과 통조림 그림. */
export interface AiFace {
  name: string
  short: string
  can: 'corn' | 'snail' | 'tuna' | 'peach' | 'fish' | 'ham'
}

const FACES: [RegExp, AiFace][] = [
  [/naver.*(overview|briefing)/i, { name: '네이버 AI 브리핑', short: '네이버 브리핑', can: 'corn' }],
  [/naver/i, { name: '네이버 AI 탭', short: '네이버 탭', can: 'snail' }],
  [/openai|gpt/i, { name: 'GPT', short: 'GPT', can: 'tuna' }],
  [/anthropic|claude/i, { name: '클로드', short: '클로드', can: 'peach' }],
  [/gemini/i, { name: '제미나이', short: '제미나이', can: 'fish' }],
  [/google/i, { name: '구글 AI 개요', short: '구글 AI', can: 'ham' }],
]

/** 새 모델이 들어와도 이름은 나오도록 모르는 모델은 아이디 뒷부분을 쓴다. */
export function faceOf(modelId: string): AiFace {
  const known = FACES.find(([re]) => re.test(modelId))
  if (known) return known[1]
  const tail = modelId.split('/').pop()!
  return { name: tail, short: tail, can: 'ham' }
}
