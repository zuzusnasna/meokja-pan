/**
 * 통조림 라벨, 쪽지, 종이 말에 찍을 그림을 만든다. render.py가 이 그림을 통과 종이에 둘러 렌더링한다.
 *   npm run art   (Blender가 필요하다. pip install bpy)
 * 라벨은 통 둘레를 한 바퀴 펼친 띠이고 한가운데가 앞이다. 치수는 shapes.json에서 셈한다.
 */
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FOODS, Drawn, type CanKind } from '../components/Drawn'
import { CREAM, INK, RED, STREET } from '../lib/palette'

interface Shape {
  box: boolean
  half: number
  depth: number
  corner: number
  height: number
  label: [number, number]
}
const SHAPES = JSON.parse(readFileSync('art/shapes.json', 'utf8')) as Record<CanKind, Shape>
const OUT = 'art/out'
const TALL = 512
const [YELLOW, GREEN, BLUE] = STREET

/** 통 둘레의 길이 */
const around = (s: Shape) => (s.box ? 4 * (s.half - s.corner) + 4 * (s.depth - s.corner) : 0) + 2 * Math.PI * s.corner

const times = <T,>(n: number, of: (i: number) => T) => Array.from({ length: n }, (_, i) => of(i))

/** 점 둘과 줄 하나. AI는 표정이 없다 */
const Face = ({ x, y, s, c = INK }: { x: number; y: number; s: number; c?: string }) => (
  <g fill={c} transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={-8} r={2.7} />
    <circle cx={8} r={2.7} />
    <rect x={-4.6} y={6} width={9.2} height={2.5} rx={1.25} />
  </g>
)

/** 라벨 위아래에 두른 띠 */
const Bands = ({ w, h, c, part = 0.07 }: { w: number; h: number; c: string; part?: number }) => (
  <g fill={c}>
    <rect width={w} height={h * part} />
    <rect y={h * (1 - part)} width={w} height={h * part} />
  </g>
)

const wave = (w: number, y: number, up: number) => `M0 ${y}${times(24, () => `q${w / 96} ${-up} ${w / 48} 0t${w / 48} 0`).join('')}`

const LABELS: Record<CanKind, (w: number, h: number) => ReactNode> = {
  tuna: (w, h) => (
    <>
      <rect width={w} height={h} fill="#fbf6e6" />
      <path d={`${wave(w, h * 0.72, h * 0.16)}V${h}H0Z`} fill={BLUE} />
      <path d={wave(w, h * 0.84, h * 0.12)} fill="none" stroke="#fbf6e6" strokeWidth={h * 0.045} />
      <rect width={w} height={h * 0.09} fill={RED} />
      <Face x={w / 2} y={h * 0.36} s={h / 27} />
    </>
  ),
  peach: (w, h) => (
    <>
      <rect width={w} height={h} fill="#e97b38" />
      <Bands w={w} h={h} c="#fbf0d2" />
      <g transform={`translate(${w / 2 + h * 0.23} ${h * 0.7}) scale(${h / 150})`}>
        <path d="M0 26C-24 26 -30 6 -22 -8C-15 -20 -4 -18 0 -10C4 -18 16 -20 22 -8C30 6 24 26 0 26Z" fill="#ffd08f" />
        <path d="M0 -10C-5 4 -5 14 0 26" fill="none" stroke="#e97b38" strokeWidth={4} strokeLinecap="round" />
        <path d="M2 -14C4 -28 20 -30 28 -24C22 -12 10 -10 2 -14Z" fill={GREEN} />
      </g>
      <Face x={w / 2 - h * 0.05} y={h * 0.33} s={h / 44} />
    </>
  ),
  fish: (w, h) => (
    <>
      <rect width={w} height={h} fill={BLUE} />
      <Bands w={w} h={h} c={YELLOW} />
      <g transform={`translate(${w / 2} ${h * 0.73}) scale(${h / 150})`}>
        <path d="M-44 0C-26 -19 6 -19 26 -3L44 -16V16L26 3C6 19 -26 19 -44 0Z" fill="#e8eef0" />
        <circle cx={-28} cy={-2} r={3.4} fill={INK} />
        <path d="M-14 -11q7 11 0 22" fill="none" stroke={BLUE} strokeWidth={3.4} />
      </g>
      <Face x={w / 2} y={h * 0.34} s={h / 46} c={CREAM} />
    </>
  ),
  ham: (w, h) => (
    <>
      <rect width={w} height={h} fill="#d2465c" />
      <rect y={h * 0.76} width={w} height={h * 0.12} fill="#ffe3d3" />
      <rect width={w} height={h * 0.07} fill="#8f2416" />
      <Face x={w / 2} y={h * 0.4} s={h / 32} c={CREAM} />
    </>
  ),
  corn: (w, h) => (
    <>
      <rect width={w} height={h} fill={YELLOW} />
      <rect y={h * 0.7} width={w} height={h * 0.3} fill={GREEN} />
      {[0.71, 0.84].map((y, row) => (
        <g key={y} fill="#fff0ad">
          {times(45, (i) => (
            <ellipse key={i} cx={(w / 44) * (i + (row ? 0 : 0.5))} cy={h * y} rx={w / 100} ry={h * 0.075} />
          ))}
        </g>
      ))}
      <Face x={w / 2} y={h * 0.31} s={h / 40} />
    </>
  ),
  snail: (w, h) => (
    <>
      <rect width={w} height={h} fill={GREEN} />
      <rect width={w} height={h * 0.09} fill={CREAM} />
      <path
        d="M4 2a6 6 0 1 0 -9 4a14 14 0 0 0 20 -10a19 19 0 1 0 -26 17"
        transform={`translate(${w / 2 + h * 0.5} ${h * 0.6}) scale(${h / 100})`}
        fill="none"
        stroke={CREAM}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Face x={w / 2 - h * 0.14} y={h * 0.42} s={h / 31} c={CREAM} />
    </>
  ),
}

/** 통에 꽂힌 쪽지. 멀리서 글씨로 보일 만큼만 줄을 그었다 */
const Slip = () => (
  <>
    <rect width={180} height={460} fill="#fffaf0" />
    <rect width={180} height={16} fill={RED} />
    <rect x={34} y={44} width={112} height={16} rx={2} fill={INK} />
    <rect x={52} y={74} width={76} height={10} rx={2} fill={INK} opacity={0.55} />
  </>
)

const sheet = (w: number, h: number, art: ReactNode, box = `0 0 ${w} ${h}`) =>
  `<style>*{margin:0}body{background:#fffaf0}svg{display:block}</style>${renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width={w} height={h} viewBox={box}>
      {art}
    </svg>,
  )}`

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage()
const shoot = async (name: string, w: number, h: number, html: string) => {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(html)
  await page.screenshot({ path: `${OUT}/${name}.png` })
}

for (const [kind, draw] of Object.entries(LABELS) as [CanKind, (typeof LABELS)[CanKind]][]) {
  const s = SHAPES[kind]
  const w = Math.round((around(s) / (s.label[1] - s.label[0])) * TALL)
  await shoot(`label-${kind}`, w, TALL, sheet(w, TALL, draw(w, TALL)))
}
await shoot('slip', 180, 460, sheet(180, 460, <Slip />))

/** 종이 말을 오려 낼 바깥선. 그림을 흰 테두리까지 까맣게 칠한 뒤 둘레를 따라 걸어 점을 뜬다. */
const outlines: Record<string, [number, number][]> = {}
for (const kind of FOODS) {
  await shoot(`food-${kind}`, 960, 960, sheet(960, 960, <Drawn kind={kind} />, '0 0 80 80'))
  const edge = await page.evaluate(() => {
    const zoom = 8
    const pad = 40
    const canvas = document.createElement('canvas')
    const side = (canvas.width = canvas.height = 80 * zoom + pad * 2)
    const pen = canvas.getContext('2d')!
    pen.translate(pad, pad)
    pen.scale(zoom, zoom)
    pen.lineJoin = 'round'
    pen.lineWidth = 9
    const shape = new Path2D(document.querySelector('svg svg path')!.getAttribute('d')!)
    pen.fill(shape)
    pen.stroke(shape)
    const { data } = pen.getImageData(0, 0, side, side)
    const on = (x: number, y: number) => data[(y * side + x) * 4 + 3]! > 127
    const start = Array.from({ length: side * side }, (_, i) => [i % side, Math.floor(i / side)] as const).find(([x, y]) => on(x, y))!
    const around = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const // prettier-ignore
    const walk: [number, number][] = []
    let [x, y]: readonly [number, number] = start
    let facing = 0
    do {
      walk.push([(x - pad) / zoom, (y - pad) / zoom])
      let turn = (facing + 5) % 8
      while (!on(x + around[turn]![0], y + around[turn]![1])) turn = (turn + 1) % 8
      x += around[turn]![0]
      y += around[turn]![1]
      facing = turn
    } while (x !== start[0] || y !== start[1])
    return walk
  })
  // 220점으로 줄이면서 이웃한 점 스물아홉의 평균을 내 계단을 없앤다
  outlines[kind] = times(220, (i) => {
    const near = times(29, (j) => edge[(Math.floor((i / 220) * edge.length) + j - 14 + edge.length) % edge.length]!)
    return [0, 1].map((axis) => near.reduce((sum, p) => sum + p[axis]!, 0) / near.length) as [number, number]
  })
}
writeFileSync(`${OUT}/outlines.json`, JSON.stringify(outlines))
await browser.close()
