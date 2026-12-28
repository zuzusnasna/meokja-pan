/** 배포된 주소. Vercel이 넣어 주는 값을 쓰고, 도메인을 따로 붙이면 SITE_URL로 바꾼다. */
export const SITE =
  process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const REPO = 'https://github.com/zuzusnasna/meokja-pan'

export const HOME_REGION = 'seoul-mapo'
