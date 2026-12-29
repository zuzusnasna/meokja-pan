/** 배포된 주소. Vercel이 넣어 주는 값을 쓰고, 도메인을 따로 붙이면 SITE_URL로 바꾼다. */
export const SITE =
  process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const REPO = 'https://github.com/zuzusnasna/meokja-pan'

export const HOME_REGION = 'seoul-mapo'

/** 작품을 한 줄로 말할 때 쓰는 이름 */
export const LINE = 'AI를 주사위로 쓰는 밥값 내기'

/** 검색 결과와 단톡방 미리보기에 뜨는 소개 */
export const ABOUT =
  '금요일 저녁, 회사 동기 셋이 “아무거나”만 세 번째 말할 때 펴는 보드게임입니다. AI에게 맛집을 물으면 물을 때마다 다른 집을 댑니다. 그 대답으로 말을 옮겨, 한 판에 갈 집과 쏠 사람을 정합니다. 전국 75개 동네, 날마다 새 판. 데이터 출처 GenRank.com.'
