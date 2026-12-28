/** GenRank.com이 재는 AI를 게임 안에서 부르는 이름과 통조림 그림. */
export interface AiFace {
  name: string
  short: string
  /** 만든 회사. 모르는 모델이면 비운다 */
  maker: string
  can: 'corn' | 'snail' | 'tuna' | 'peach' | 'fish' | 'ham'
}

const FACES: [RegExp, AiFace][] = [
  [/naver.*(overview|briefing)/i, { name: '네이버 AI 브리핑', short: '네이버 브리핑', maker: '네이버', can: 'corn' }],
  [/naver/i, { name: '네이버 AI 탭', short: '네이버 탭', maker: '네이버', can: 'snail' }],
  [/openai|gpt/i, { name: 'GPT', short: 'GPT', maker: '오픈AI', can: 'tuna' }],
  [/anthropic|claude/i, { name: '클로드', short: '클로드', maker: '앤트로픽', can: 'peach' }],
  [/gemini/i, { name: '제미나이', short: '제미나이', maker: '구글', can: 'fish' }],
  [/google/i, { name: '구글 AI 개요', short: '구글 AI', maker: '구글', can: 'ham' }],
]

/** 같은 회사의 같은 AI면 버전이 달라도 같은 값. 모르는 모델은 저마다 다른 AI로 본다. */
const familyOf = (modelId: string) => FACES.find(([re]) => re.test(modelId))?.[1].can ?? modelId

/** 최근 4주 사이에 모델 버전이 바뀌어도 한 AI로 세도록, 옛 아이디를 지금 쓰는 아이디로 바꾼다. */
export function currentIds(models: string[]): (modelId: string) => string {
  const now = new Map(models.map((m) => [familyOf(m), m]))
  return (id) => now.get(familyOf(id)) ?? id
}

/** 새 모델이 들어와도 이름은 나오도록 모르는 모델은 아이디 뒷부분을 쓴다. */
export function faceOf(modelId: string): AiFace {
  const known = FACES.find(([re]) => re.test(modelId))
  if (known) return known[1]
  const tail = modelId.split('/').pop()!
  return { name: tail, short: tail, maker: '', can: 'ham' }
}
