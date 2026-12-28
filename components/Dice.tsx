'use client'

import { useEffect, useRef } from 'react'
import { hash, rng } from '@/lib/board/deal'
import { apply, DICE_MS, FACES, hull, LATE_MS, poseAt, ROLL_MS, ROUND, SIDE, throwOf, type Pose, type V3 } from '@/lib/dice3d'
import { INK, RED } from '@/lib/palette'
import styles from './Dice.module.css'
import { DISTANCE, EYE, PIVOT, TALL, TILT } from './stage'

const LIGHT = [255, 254, 246] as const
const SHADE = [206, 185, 136] as const
/** 빛은 왼쪽 위에서 온다. 말과 판의 그림자와 같은 쪽이다. */
const SUN: V3 = [-0.36, -0.44, 0.82]
/** 눈을 새기는 자리. 면 한가운데가 0이고 면의 반이 1이다. */
const A = 0.5
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-A, -A],
    [A, A],
  ],
  3: [
    [-A, -A],
    [0, 0],
    [A, A],
  ],
  4: [
    [-A, -A],
    [A, -A],
    [-A, A],
    [A, A],
  ],
  5: [
    [-A, -A],
    [A, -A],
    [0, 0],
    [-A, A],
    [A, A],
  ],
  6: [
    [-A, -A],
    [A, -A],
    [-A, 0],
    [A, 0],
    [-A, A],
    [A, A],
  ],
}

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const rad = (TILT * Math.PI) / 180

interface Lens {
  /** 판 한 변의 길이(px) */
  b: number
  width: number
  height: number
}

/** 판 위의 점을 CSS 3D가 비추는 자리와 똑같이 화면으로 옮긴다. */
function lens({ b, width, height }: Lens) {
  const cx = width / 2
  const eye = height * EYE
  const far = DISTANCE * b
  const camera = ([x, y, z]: V3): V3 => {
    const Y = (y - PIVOT) * b
    const Z = z * b
    return [(x - 0.5) * b, PIVOT * b + Y * Math.cos(rad) - Z * Math.sin(rad) - eye, Y * Math.sin(rad) + Z * Math.cos(rad)]
  }
  const point = (p: V3): [number, number] => {
    const [x, y, z] = camera(p)
    const k = far / (far - z)
    return [cx + x * k, eye + y * k]
  }
  const faces = (at: V3, n: V3) => {
    const c = camera(at)
    const m: V3 = [n[0], n[1] * Math.cos(rad) - n[2] * Math.sin(rad), n[1] * Math.sin(rad) + n[2] * Math.cos(rad)]
    return dot(m, [-c[0], -c[1], far - c[2]]) > 0
  }
  return { point, faces, scale: (at: V3) => far / (far - camera(at)[2]) }
}

function outline(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

const AROUND = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8)

/** 꼭짓점마다 동그라미를 두고 함께 감싸면 모서리가 둥근 덩어리의 테두리가 된다. */
const rounded = (points: [number, number][], r: number) =>
  hull(points.flatMap(([x, y]) => AROUND.map((a): [number, number] => [x + Math.cos(a) * r, y + Math.sin(a) * r])))

const CORNERS: V3[] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): V3 => [x, y, z])))

function drawShadow(ctx: CanvasRenderingContext2D, { at, turn }: Pose, v: ReturnType<typeof lens>, b: number) {
  const inner = SIDE / 2 - ROUND
  const feet = CORNERS.map((c) => {
    const p = add(at, apply(turn, c), inner)
    return v.point([p[0] - (SUN[0] / SUN[2]) * p[2], p[1] - (SUN[1] / SUN[2]) * p[2], 0])
  })
  const air = Math.max(0, at[2] - SIDE * 0.87)
  outline(ctx, rounded(feet, ROUND * b))
  ctx.fillStyle = `rgba(64, 40, 16, ${(0.36 / (1 + air * 9)).toFixed(3)})`
  ctx.fill()
}

function drawDie(ctx: CanvasRenderingContext2D, { at, turn }: Pose, v: ReturnType<typeof lens>, b: number) {
  const inner = SIDE / 2 - ROUND
  const k = b * v.scale(at)
  const ink = Math.max(1.3, b * 0.0044)
  const body = rounded(
    CORNERS.map((c) => v.point(add(at, apply(turn, c), inner))),
    ROUND * k,
  )
  const ys = body.map(([, y]) => y)
  const rim = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys))
  rim.addColorStop(0, '#fff9e6')
  rim.addColorStop(0.5, '#f0e3c0')
  rim.addColorStop(1, '#b89f69')
  outline(ctx, body)
  ctx.lineWidth = ink * 2
  ctx.strokeStyle = INK
  ctx.stroke()
  ctx.fillStyle = rim
  ctx.fill()
  ctx.save()
  ctx.clip()

  for (const [name, f] of Object.entries(FACES)) {
    const n = apply(turn, f.n)
    const center = add(at, n, SIDE / 2)
    if (!v.faces(center, n)) continue
    const e1 = apply(turn, f.e1)
    const e2 = apply(turn, f.e2)
    const spot = (x: number, y: number): V3 => add(add(center, e1, x * inner), e2, y * inner)
    const bright = Math.min(1, Math.max(0, (dot(n, SUN) + 0.42) / 1.2))
    const tone = LIGHT.map((c, i) => Math.round(SHADE[i]! + (c - SHADE[i]!) * bright))
    outline(ctx, [spot(-1, -1), spot(1, -1), spot(1, 1), spot(-1, 1)].map(v.point))
    ctx.fillStyle = ctx.strokeStyle = `rgb(${tone.join(',')})`
    ctx.lineWidth = ROUND * 0.75 * k
    ctx.fill()
    ctx.stroke()

    const one = name === '1'
    const r = one ? 0.36 : 0.2
    ctx.fillStyle = one ? RED : INK
    for (const [px, py] of PIPS[Number(name)]!) {
      const [cx, cy] = v.point(spot(px * 1.12, py * 1.12))
      const [ux, uy] = v.point(spot(px * 1.12 + r, py * 1.12))
      const [wx, wy] = v.point(spot(px * 1.12, py * 1.12 + r))
      ctx.save()
      ctx.transform(ux - cx, uy - cy, wx - cx, wy - cy, cx, cy)
      ctx.beginPath()
      ctx.arc(0, 0, 1, 0, Math.PI * 2)
      ctx.restore()
      ctx.fill()
    }
  }
  ctx.restore()
}

interface DiceProps {
  dice: [number, number]
  /** 던질 때마다 하나씩 는다 */
  throws: number
  /** 구르는 중이면 true. false가 되면 그 자리에서 멈춘다 */
  rolling: boolean
  /** 구르는 빠르기. 0.5면 반만큼 걸린다 */
  pace: number
}

/** 무대 위에 겹쳐 그리므로 부모는 판을 담은 무대여야 한다. */
export function Dice({ dice, throws, rolling, pace }: DiceProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [a, b] = dice

  useEffect(() => {
    const el = canvas.current!
    const stage = el.parentElement!
    const ctx = el.getContext('2d')
    if (!ctx) return
    const next = rng(hash(`${throws}:${a}:${b}`))
    const pair = [throwOf(a, 0, next), throwOf(b, 1, next)]

    const draw = (ms: number) => {
      const { width, height } = stage.getBoundingClientRect()
      // 다른 쪽으로 넘어가면 판이 접히면서 크기가 0이 된다. 그릴 것이 없다
      if (width === 0 || height === 0) return
      const size = height / TALL
      const ratio = Math.min(3, window.devicePixelRatio || 1)
      const w = Math.round(el.clientWidth * ratio)
      const h = Math.round(el.clientHeight * ratio)
      if (el.width !== w || el.height !== h) [el.width, el.height] = [w, h]
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, el.clientWidth, el.clientHeight)
      ctx.lineJoin = 'round'
      const v = lens({ b: size, width, height })
      const poses = pair.map((p, i) => poseAt(p, ms < 0 ? 1 : Math.max(0, (ms - i * LATE_MS) / ROLL_MS))).sort((p, q) => p.at[1] - q.at[1])
      for (const p of poses) drawShadow(ctx, p, v, size)
      for (const p of poses) drawDie(ctx, p, v, size)
    }

    let frame = 0
    const still = !rolling || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const began = performance.now()
    const step = (now: number) => {
      const ms = (now - began) / pace
      if (ms >= DICE_MS) return draw(-1)
      draw(ms)
      frame = requestAnimationFrame(step)
    }
    if (still) draw(-1)
    else frame = requestAnimationFrame(step)

    let first = true
    const watch = new ResizeObserver(() => {
      if (first) first = false
      else draw(-1)
    })
    watch.observe(stage)
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
    }
  }, [throws, a, b, rolling, pace])

  return <canvas ref={canvas} className={styles.dice} role="img" aria-label={`주사위 ${a}, ${b}`} />
}
