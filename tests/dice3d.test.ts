import { describe, expect, it } from 'vitest'
import { rng } from '@/lib/board/deal'
import { apply, FACES, hull, lift, poseAt, SIDE, throwOf, topOf, type V3 } from '@/lib/dice3d'

const throws = Array.from({ length: 240 }, (_, i) => ({ n: (i % 6) + 1, w: throwOf((i % 6) + 1, (i % 2) as 0 | 1, rng(i * 97)) }))

describe('주사위 굴리기', () => {
  it('규칙이 정한 눈이 위로 온 채 판에 반듯이 멈춘다', () => {
    for (const { n, w } of throws) {
      const end = poseAt(w, 1)
      expect(topOf(end.turn)).toBe(n)
      expect(end.at[2]).toBeCloseTo(SIDE / 2, 6)
      expect(poseAt(w, 1.5)).toEqual(end)
    }
  })

  it('구르는 동안 어떤 모서리도 판을 뚫지 않는다', () => {
    for (const { w } of throws)
      for (let t = 0; t <= 1; t += 0.02) {
        const { at, turn } = poseAt(w, t)
        expect(at[2]).toBeGreaterThanOrEqual(lift(turn) - 1e-9)
        expect(lift(turn)).toBeGreaterThanOrEqual(SIDE / 2 - 1e-9)
      }
  })

  it('두 주사위는 겹치지 않고 판 가운데에 멈춘다', () => {
    for (let i = 0; i < 200; i++) {
      const next = rng(i)
      const a = poseAt(throwOf(1, 0, next), 1).at
      const b = poseAt(throwOf(6, 1, next), 1).at
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(SIDE * 1.3)
      for (const p of [a, b]) for (const v of [p[0], p[1]]) expect(v > 0.3 && v < 0.72).toBe(true)
    }
  })

  it('끝에 가까울수록 덜 움직인다', () => {
    const { w } = throws[0]!
    const gap = (t: number) => Math.hypot(poseAt(w, t + 0.05).at[1] - poseAt(w, t).at[1])
    expect(gap(0)).toBeGreaterThan(gap(0.4))
    expect(gap(0.4)).toBeGreaterThan(gap(0.9))
  })

  it('마주 보는 면을 더하면 7이고 면의 세 방향은 서로 수직이다', () => {
    const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    for (const n of [1, 2, 3])
      expect(
        apply(
          [
            [-1, 0, 0],
            [0, -1, 0],
            [0, 0, -1],
          ],
          FACES[n]!.n,
        ).map((v) => v + 0),
      ).toEqual(FACES[7 - n]!.n.map((v) => v + 0))
    for (const f of Object.values(FACES)) expect([dot(f.n, f.e1), dot(f.n, f.e2), dot(f.e1, f.e2)].map(Math.abs)).toEqual([0, 0, 0])
  })

  it('테두리는 안쪽 점을 빼고 감싼다', () => {
    expect(
      hull([
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
        [1, 1],
        [1, 0.5],
      ]),
    ).toHaveLength(4)
  })
})
