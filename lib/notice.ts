import { weekText } from './format.ts'
import type { Why } from './genrank/refresh.ts'

/**
 * 가장 최근 측정을 보여 주지 못하는 까닭.
 * slow: 답이 늦는 중, late: 기다리다 그만둠, offline: 이 휴대폰의 인터넷이 끊김. 나머지는 서버가 알려 준다.
 */
export type Trouble = 'slow' | 'late' | 'offline' | Why

export interface Notice {
  title: string
  body: string
  /** 다시 물으면 달라질 수 있는 일인지 */
  retry: boolean
}

/** 자료가 늦거나 끊기거나 모자랄 때 화면에 적는 말. 무슨 일인지와 지금 할 수 있는 일을 함께 말한다. */
export function noticeOf(trouble: Trouble, { nick, week }: { nick: string; week: string }): Notice {
  const saved = `${weekText(week)} 측정`
  const said: Record<Trouble, [title: string, body: string, retry?: true]> = {
    slow: ['GenRank.com 답이 늦습니다', `기다리지 않고 ${saved} 판으로 시작해도 됩니다. 새 답이 오면 알아서 바꿉니다.`],
    late: ['기다렸지만 답이 오지 않았습니다', `${saved}으로 저장해 둔 판을 깔았습니다. 놀이는 그대로 됩니다.`, true],
    offline: ['인터넷이 끊겼습니다', '지금 깔린 판은 끝까지 할 수 있습니다. 지도와 원문은 인터넷이 이어지면 열립니다.', true],
    down: ['GenRank.com에 연결하지 못했습니다', `${saved}으로 저장해 둔 판을 깔았습니다. 놀이는 그대로 됩니다.`, true],
    limit: ['GenRank.com에 물어볼 수 있는 횟수가 찼습니다', `${saved}으로 저장해 둔 판을 깔았습니다. 횟수가 풀리면 알아서 다시 확인합니다.`],
    early: ['이번 주 답이 아직 덜 모였습니다', `다 모일 때까지 ${saved} 판으로 놉니다.`, true],
    few: [`이번 주 답에는 ${nick} 가게가 열두 곳이 안 됩니다`, `판을 다 채울 수 없어 ${saved} 판을 그대로 씁니다.`],
  }
  const [title, body, retry = false] = said[trouble]
  return { title, body, retry }
}
