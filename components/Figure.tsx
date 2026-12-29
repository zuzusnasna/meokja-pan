import { CANS, type FigureKind } from './Drawn'

export type { CanKind, FigureKind } from './Drawn'
export type Pose = 'closed' | 'open' | 'down'

/** 사진의 자리. 큰 것은 480px, 작은 것은 200px이다. */
export const photoOf = (kind: FigureKind, pose: Pose = 'closed', small = true) =>
  `/pieces/${kind}-${CANS.some((c) => c === kind) ? pose : 'stand'}${small ? '-200' : ''}.webp`

/** 화면에 놓는 통조림(AI)과 종이 말(사람). art/에서 찍은 사진이고, 크기는 쓰는 자리의 CSS가 정한다. */
export function Figure({ kind, pose, size = 40, className }: { kind: FigureKind; pose?: Pose; size?: number; className?: string }) {
  return (
    <img
      src={photoOf(kind, pose, false)}
      srcSet={`${photoOf(kind, pose)} 200w, ${photoOf(kind, pose, false)} 480w`}
      sizes={`${size}px`}
      width={size}
      // 열린 통은 뚜껑이 서 있어 위로 더 길다
      height={pose === 'open' ? Math.round(size * 1.42) : size}
      alt=""
      decoding="async"
      className={className}
    />
  )
}
