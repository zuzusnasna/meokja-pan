import { trim } from './Things'

/**
 * 판을 비스듬히 놓는 각도와 보는 거리. 판은 CSS 3D로, 주사위는 캔버스로 그리기 때문에
 * 두 그림이 같은 자리에 겹치도록 숫자를 여기 한 곳에서 정한다. 길이는 판 한 변이 1이다.
 */
export const TILT = 24
/** 눈에서 판까지의 거리 */
export const DISTANCE = 2.9
/** 무대 높이에서 눈높이가 있는 자리 */
export const EYE = 0.4
/** 판을 기울이는 축이 지나가는 자리 */
export const PIVOT = 0.46

/** 무대의 높이. 기울어져 짧아진 판이 꼭 들어간다 */
export const TALL = 1.012

export const stageVars = {
  '--tilt': `${TILT}deg`,
  '--distance': DISTANCE,
  '--eye': `${EYE * 100}%`,
  '--pivot': PIVOT,
  '--tall': TALL,
  '--trim': trim,
} as Record<string, string | number>
