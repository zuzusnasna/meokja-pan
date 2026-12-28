/**
 * 주사위를 굴리는 계산. 화면을 모르는 순수 함수다.
 *
 * 좌표는 판 위의 평면이다. x는 오른쪽, y는 앞(아래), z는 판에서 위로 솟는 쪽이고 판 한 변이 1이다.
 * 눈은 규칙 엔진이 먼저 정한다. 여기서는 그 눈이 위로 오도록 끝나는 구르기를 만든다.
 */
export type V3 = [number, number, number]
export type M3 = [V3, V3, V3]

/** 주사위 한 변 */
export const SIDE = 0.118
/** 둥근 모서리 반지름 */
export const ROUND = SIDE * 0.17
/** 구르는 시간(ms) */
export const ROLL_MS = 1150
/** 둘째 주사위는 이만큼 늦게 던진다(ms) */
export const LATE_MS = 45
/** 던져서 두 개가 모두 멈출 때까지(ms) */
export const DICE_MS = ROLL_MS + LATE_MS

const { sin, cos, abs, PI } = Math

export const mul = (a: M3, b: M3): M3 => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j]! + r[1] * b[1][j]! + r[2] * b[2][j]!)) as M3
export const apply = (m: M3, v: V3): V3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3

/** 축 (x, y, z) 둘레로 a만큼 돌린다. */
export function spin([x, y, z]: V3, a: number): M3 {
  const c = cos(a)
  const s = sin(a)
  const t = 1 - c
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ]
}

/** 눈이 새겨진 면의 방향. 마주 보는 면을 더하면 7이다. */
export const FACES: Record<number, { n: V3; e1: V3; e2: V3 }> = {
  1: { n: [0, 0, 1], e1: [1, 0, 0], e2: [0, 1, 0] },
  6: { n: [0, 0, -1], e1: [1, 0, 0], e2: [0, 1, 0] },
  2: { n: [0, 1, 0], e1: [1, 0, 0], e2: [0, 0, 1] },
  5: { n: [0, -1, 0], e1: [1, 0, 0], e2: [0, 0, 1] },
  3: { n: [1, 0, 0], e1: [0, 1, 0], e2: [0, 0, 1] },
  4: { n: [-1, 0, 0], e1: [0, 1, 0], e2: [0, 0, 1] },
}

const X: V3 = [1, 0, 0]
const Y: V3 = [0, 1, 0]
const Z: V3 = [0, 0, 1]
const LIFT: Record<number, M3> = { 1: spin(X, 0), 6: spin(X, PI), 2: spin(X, PI / 2), 5: spin(X, -PI / 2), 3: spin(Y, -PI / 2), 4: spin(Y, PI / 2) }

/** 지금 위를 보는 눈 */
export function topOf(m: M3): number {
  let top = 1
  let best = -2
  for (const [n, f] of Object.entries(FACES)) {
    const up = apply(m, f.n)[2]
    if (up > best) [best, top] = [up, Number(n)]
  }
  return top
}

/** 이 자세일 때 주사위 한가운데가 바닥에서 떨어져 있는 높이. 어떤 자세로도 판을 뚫지 않게 한다. */
export const lift = (m: M3) => ROUND + (SIDE / 2 - ROUND) * (abs(m[2][0]) + abs(m[2][1]) + abs(m[2][2]))

export interface Pose {
  at: V3
  turn: M3
}

/** [시작, 길이, 높이]. 손에서 날아와 네 번 튀고 멈춘다. */
const HOPS = [
  [0.3, 0.24, 0.105],
  [0.54, 0.17, 0.045],
  [0.71, 0.1, 0.014],
  [0.81, 0.06, 0.004],
] as const
/** 판에 부딪히는 순간. 소리를 여기에 맞춘다. */
export const HITS = HOPS.map(([from]) => from)

function height(t: number): number {
  if (t < HOPS[0][0]) {
    const u = t / HOPS[0][0]
    return 0.24 * (1 - u * u) + 0.1 * u * (1 - u)
  }
  for (const [from, len, high] of HOPS) {
    const u = (t - from) / len
    if (u >= 0 && u < 1) return 4 * high * u * (1 - u)
  }
  return 0
}

export interface Throw {
  /** 위로 올 눈 */
  n: number
  end: [number, number]
  start: [number, number]
  /** 멈췄을 때 비스듬히 놓인 각도 */
  yaw: number
}

/** 던질 때마다 떨어지는 자리와 각도가 조금씩 다르다. */
export function throwOf(n: number, die: 0 | 1, next: () => number): Throw {
  const side = die ? 1 : -1
  const jitter = (w: number) => (next() - 0.5) * w
  return {
    n,
    end: [0.5 + side * (0.1 + jitter(0.03)), 0.6 + side * 0.012 + jitter(0.05)],
    start: [0.5 + side * 0.13 + jitter(0.12), 1.16],
    yaw: (Math.floor(next() * 4) * PI) / 2 + side * (0.16 + next() * 0.32),
  }
}

/** t는 0(던짐)에서 1(멈춤). 나아간 거리만큼 구르기 때문에 미끄러져 보이지 않는다. */
export function poseAt(w: Throw, t: number): Pose {
  const left = t >= 1 ? 0 : (1 - t) ** 2.3
  const dx = w.end[0] - w.start[0]
  const dy = w.end[1] - w.start[1]
  const far = Math.hypot(dx, dy)
  const roll = spin([-dy / far, dx / far, 0], (-left * far * 1.25) / (SIDE / 2))
  const turn = mul(mul(roll, spin(Z, w.yaw + left * 1.7)), LIFT[w.n]!)
  return { at: [w.end[0] - dx * left, w.end[1] - dy * left, lift(turn) + (t >= 1 ? 0 : height(t))], turn }
}

/** 화면에 비친 점들을 감싸는 가장 작은 볼록한 테두리 */
export function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: [number, number][]) => {
    const out: [number, number][] = []
    for (const q of list) {
      while (out.length > 1) {
        const [ax, ay] = out[out.length - 2]!
        const [bx, by] = out[out.length - 1]!
        if ((bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax) > 0) break
        out.pop()
      }
      out.push(q)
    }
    out.pop()
    return out
  }
  return [...half(p), ...half([...p].reverse())]
}
