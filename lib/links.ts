import type { Menu, Shop } from './board/pool.ts'

/** 동네판 주소 */
export const boardPath = (region: string, menu: Menu) => `/${region}${menu === 'coffee' ? '/coffee' : ''}`

/** 두던 판을 바로 이어서 여는 주소 */
export const resumePath = (region: string, menu: Menu) => `${boardPath(region, menu)}?resume=1`

/** 오늘의 AI 대국을 판 위에서 처음부터 다시 보는 주소 */
export const watchPath = (region: string, menu: Menu) => `${boardPath(region, menu)}?watch`

/** 오늘의 AI 대국 기보 */
export const matchPath = (region: string, menu: Menu) => `${boardPath(region, menu)}/match`

/** 전국 대국 결과와 AI 순위 */
export const LEAGUE = '/league'

/** 날마다 바뀌는 쪽의 공유 그림. 주소에 날짜가 있어 어제 나눈 그림과 섞이지 않는다 */
export const dayImage = (path: string, day: string) => `${path}/${day}.png`

/** 그림 주소에서 날짜를 되찾는다. 달력에 없는 날이면 null */
export function dayOfImage(file: string): string | null {
  const day = /^(\d{4}-\d{2}-\d{2})\.png$/.exec(file)?.[1]
  const date = new Date(`${day}T00:00:00Z`)
  return day && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) ? day : null
}

/** 이 판을 깐 질문과 AI마다 한 답 */
export const askPath = (region: string, menu: Menu) => `${boardPath(region, menu)}/ask`

/** 종이로 뽑아 쓰는 판 */
export const printPath = (region: string, menu: Menu) => `${boardPath(region, menu)}/print`

/** 가게 한 곳의 주소. 항목 주소 끝에 붙은 동네는 앞에 이미 있으므로 뗀다. */
export const shopPath = (region: string, slug: string) => `/${region}/${encodeURIComponent(keyIn(region, slug))}`
const keyIn = (region: string, slug: string) => (slug.endsWith(`-${region}`) ? slug.slice(0, -region.length - 1) : slug)

/** 주소의 마지막 토막으로 그 동네 판에 오른 가게를 찾는다. */
export function shopOf(pools: Record<Menu, Shop[]>, region: string, param: string): { menu: Menu; shop: Shop } | null {
  let key: string
  try {
    key = decodeURIComponent(param)
  } catch {
    return null
  }
  for (const menu of ['bap', 'coffee'] as const) {
    const shop = pools[menu].find((s) => keyIn(region, s.slug) === key)
    if (shop) return { menu, shop }
  }
  return null
}

/** GenRank.com에서 이 가게와 이 답변을 직접 볼 수 있는 쪽 */
const SITE = 'https://www.genrank.com/ko-kr'

export const shopPage = (slug: string) => `${SITE}/e/${encodeURIComponent(slug)}`
export const questionPage = (slug: string) => `${SITE}/q/${slug}`
export const GENRANK = SITE

/** 이름이 같은 다른 동네 집이 나오지 않게 동네 이름을 붙여 찾는다. */
const near = (nick: string, name: string) => encodeURIComponent(name.includes(nick) ? name : `${nick} ${name}`)
export const naverMap = (nick: string, name: string) => `https://map.naver.com/p/search/${near(nick, name)}`
export const kakaoMap = (nick: string, name: string) => `https://map.kakao.com/link/search/${near(nick, name)}`
