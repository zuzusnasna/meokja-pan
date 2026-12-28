import type { Menu } from './board/pool.ts'

/** 동네판 주소 */
export const boardPath = (region: string, menu: Menu) => `/${region}${menu === 'coffee' ? '/coffee' : ''}`

/** 두던 판을 바로 이어서 여는 주소 */
export const resumePath = (region: string, menu: Menu) => `${boardPath(region, menu)}?resume=1`

/** 종이로 뽑아 쓰는 판 */
export const printPath = (region: string, menu: Menu) => `${boardPath(region, menu)}/print`

/** GenRank.com에서 이 가게와 이 답변을 직접 볼 수 있는 쪽 */
const SITE = 'https://www.genrank.com/ko-kr'

export const shopPage = (slug: string) => `${SITE}/e/${encodeURIComponent(slug)}`
export const questionPage = (slug: string) => `${SITE}/q/${slug}`
export const GENRANK = SITE

/** 이름이 같은 다른 동네 집이 나오지 않게 동네 이름을 붙여 찾는다. */
const near = (nick: string, name: string) => encodeURIComponent(name.includes(nick) ? name : `${nick} ${name}`)
export const naverMap = (nick: string, name: string) => `https://map.naver.com/p/search/${near(nick, name)}`
export const kakaoMap = (nick: string, name: string) => `https://map.kakao.com/link/search/${near(nick, name)}`
