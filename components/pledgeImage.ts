import { createElement } from 'react'
import { signFace, signLines } from '@/lib/board/sign'
import type { Shop } from '@/lib/board/pool'
import { weekText } from '@/lib/format'
import type { Pledge } from '@/lib/game/pledge'
import { INK, RED, STREET } from '@/lib/palette'
import { Figure, type FigureKind } from './Figure'

interface Info {
  shop: Shop
  pledge: Pledge
  /** 서약인 옆에 찍는 도장. 사람은 지문, AI는 깡통 뚜껑이다 */
  seal: string[]
  date: string
  nick: string
  week: string
  winner: FigureKind
  /** 도장 아래에 적는 한 줄 */
  note?: string
}

const W = 1080
const H = 1350
const FONT = { do: '"Do Hyeon"', jua: '"Jua"', yeon: '"Yeon Sung"', plex: '"IBM Plex Sans KR"', song: '"Song Myung"' }

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return line ? [...lines, line] : lines
}

async function figureImage(kind: FigureKind): Promise<HTMLImageElement> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const svg = renderToStaticMarkup(createElement(Figure, { kind })).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"')
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  return image
}

/** 보내기 좋은 각서 그림을 그린다. */
export async function pledgeImage({ shop, pledge, seal, date, nick, week, winner, note = '' }: Info): Promise<Blob> {
  const body = `${pledge.before}${shop.sign}${pledge.after}`
  const face = signFace(shop.sign)
  const [champion] = await Promise.all([
    figureImage(winner),
    document.fonts.load(`40px ${FONT.song}`, `각서서약인${body}${pledge.signer}${date}`),
    document.fonts.load(`40px ${FONT.yeon}`, `먹자판${shop.quotes[0]?.text ?? ''}`),
    document.fonts.load(`40px ${FONT.jua}`, `${nick}1등이 고르고, 꼴찌가 쏩니다`),
    document.fonts.load(`600 40px ${FONT.plex}`, `출처: GenRank.com ${weekText(week)} 측정${shop.sign}${note}`),
    document.fonts.load(`40px ${FONT[face]}`, shop.sign),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#1d4a3a'
  ctx.fillRect(0, 0, W, H)
  for (const y of [0, H - 40]) {
    ctx.fillStyle = '#c9402d'
    ctx.fillRect(0, y, W, 40)
    for (let x = 18; x < W; x += 72) {
      for (const [r, color] of [
        [22, '#f2dfa9'],
        [11, '#1d4a3a'],
      ] as const) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(x + 18, y + 20 - r * 0.6)
        ctx.lineTo(x + 18 + r, y + 20)
        ctx.lineTo(x + 18, y + 20 + r * 0.6)
        ctx.lineTo(x + 18 - r, y + 20)
        ctx.fill()
      }
    }
  }

  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.font = `104px ${FONT.yeon}`
  ctx.strokeStyle = '#fff4d6'
  ctx.lineWidth = 22
  ctx.strokeText('먹자판', 64, 162)
  ctx.fillStyle = RED
  ctx.fillText('먹자판', 64, 162)
  ctx.font = `36px ${FONT.jua}`
  ctx.fillStyle = '#fff4d6'
  ctx.textAlign = 'right'
  ctx.fillText('1등이 고르고', W - 64, 118)
  ctx.fillText('꼴찌가 쏩니다', W - 64, 164)
  ctx.textAlign = 'left'

  // 종이
  ctx.fillStyle = 'rgba(8, 22, 16, .45)'
  ctx.fillRect(78, 222, W - 128, 988)
  ctx.fillStyle = '#fbf2d9'
  ctx.fillRect(60, 204, W - 120, 988)
  ctx.strokeStyle = INK
  ctx.lineWidth = 6
  ctx.strokeRect(60, 204, W - 120, 988)

  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.font = `84px ${FONT.song}`
  ctx.fillText('각   서', W / 2, 322)
  ctx.textAlign = 'left'
  ctx.font = `47px ${FONT.song}`
  let y = 420
  for (const l of wrap(ctx, body, W - 250)) {
    ctx.fillText(l, 125, y)
    y += 74
  }

  // 간판
  const sign = { x: 125, y: Math.max(y + 6, 700), w: 330, h: 250 }
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(sign.x, sign.y, sign.w, sign.h)
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#fff4d6' : STREET[shop.tier]!
    ctx.fillRect(sign.x + (sign.w / 10) * i, sign.y, sign.w / 10, 46)
  }
  ctx.fillStyle = STREET[shop.tier]!
  ctx.fillRect(sign.x, sign.y + sign.h - 52, sign.w, 52)
  ctx.strokeStyle = INK
  ctx.lineWidth = 6
  ctx.strokeRect(sign.x, sign.y, sign.w, sign.h)
  ctx.textAlign = 'center'
  ctx.fillStyle = shop.tier === 0 ? INK : '#fff'
  ctx.font = `600 30px ${FONT.plex}`
  ctx.fillText(`${nick} ${shop.kind}`, sign.x + sign.w / 2, sign.y + sign.h - 15)
  const { lines, size } = signLines(shop.sign)
  const px = Math.min(sign.w * size, 146 / lines.length)
  ctx.fillStyle = INK
  ctx.font = `${face === 'plex' ? '600 ' : ''}${px}px ${FONT[face]}`
  lines.forEach((l, i) => ctx.fillText(l, sign.x + sign.w / 2, sign.y + 122 + (i - (lines.length - 1) / 2) * px * 1.04 + px * 0.36))
  ctx.textAlign = 'left'

  // AI가 한 말
  const quote = shop.quotes[0]
  if (quote) {
    ctx.font = `38px ${FONT.yeon}`
    const said = wrap(ctx, `“${quote.text}”`, W - 60 - 65 - (sign.x + sign.w + 34)).slice(0, 5)
    said.forEach((l, i) => ctx.fillText(l, sign.x + sign.w + 34, sign.y + 42 + i * 50))
  }

  ctx.font = `42px ${FONT.song}`
  ctx.fillText(date, 125, 1070)
  ctx.fillText(`서약인  ${pledge.signer}`, 125, 1134)
  ctx.save()
  ctx.translate(745, 965)
  ctx.rotate(0.16)
  ctx.scale(1.72, 1.72)
  ctx.strokeStyle = RED
  ctx.lineWidth = 2.7
  ctx.lineCap = 'round'
  for (const d of seal) ctx.stroke(new Path2D(d))
  ctx.restore()
  ctx.drawImage(champion, W - 196, 1160, 150, 150)
  if (note) {
    ctx.fillStyle = '#6b5238'
    ctx.font = `600 27px ${FONT.plex}`
    ctx.fillText(note, 125, 1175)
  }

  ctx.fillStyle = '#f2dfa9'
  ctx.font = `600 30px ${FONT.plex}`
  ctx.fillText(`출처: GenRank.com, ${weekText(week)} 측정`, 64, 1250)
  ctx.fillText(location.host, 64, 1290)

  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('그림을 만들지 못했습니다'))), 'image/png'))
}
