import type { Shop } from './pool.ts'

/**
 * AI마다 통이 하나씩 있고, 통에는 쪽지가 들어 있다.
 * 쪽지 한 장은 그 AI가 최근 네 주의 답변에서 이 판의 가게를 한 번 댄 것이다. 그래서 자주 댄 집일수록 잘 나온다.
 */
export const slipsOf = (shops: Shop[], ai: string): number[] => shops.map((s) => s.hits[s.ais.indexOf(ai)] ?? 0)

export const countOf = (slips: number[]) => slips.reduce((sum, n) => sum + n, 0)

/** 쪽지 한 장을 뽑아 거기 적힌 가게 번호를 돌려준다. 빈 통이면 null이다. */
export function draw(slips: number[], random: number): number | null {
  let left = random * countOf(slips)
  for (const [shop, n] of slips.entries()) if (n > 0 && (left -= n) < 0) return shop
  return null
}

/**
 * 종이판에서 접어 쓰는 AI 주사위의 여섯 면. 댄 비율대로 면을 나누고, 남는 면은 끝수가 큰 집부터 준다.
 * 아는 집이 여섯 곳을 넘으면 많이 댄 집만 오른다.
 */
export function facesOf(slips: number[]): number[] {
  const all = countOf(slips)
  if (all === 0) return []
  const share = slips.map((n, shop) => ({ shop, faces: Math.floor((6 * n) / all), rest: ((6 * n) / all) % 1 }))
  let left = 6 - share.reduce((sum, s) => sum + s.faces, 0)
  for (const s of [...share].sort((a, b) => b.rest - a.rest || a.shop - b.shop)) if (left > 0 && slips[s.shop]! > 0) (s.faces++, left--)
  return share.flatMap(({ shop, faces }) => Array<number>(faces).fill(shop))
}
