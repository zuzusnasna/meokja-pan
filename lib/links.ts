import type { Menu } from './board/pool.ts'

/** 동네판 주소 */
export const boardPath = (region: string, menu: Menu) => `/${region}${menu === 'coffee' ? '/coffee' : ''}`

/** 종이로 뽑아 쓰는 판 */
export const printPath = (region: string, menu: Menu) => `${boardPath(region, menu)}/print`

/** GenRank.com에서 이 가게와 이 답변을 직접 볼 수 있는 쪽 */
const SITE = 'https://www.genrank.com/ko-kr'

export const shopPage = (slug: string) => `${SITE}/e/${encodeURIComponent(slug)}`
export const questionPage = (slug: string) => `${SITE}/q/${slug}`
export const GENRANK = SITE

export const naverMap = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`
export const kakaoMap = (query: string) => `https://map.kakao.com/link/search/${encodeURIComponent(query)}`
