import { hash, rng } from './board/deal.ts'

/**
 * 이름마다 다른 지문. 소용돌이 무늬를 이름에서 나온 난수로 비틀어 그린다.
 * 돌려주는 값은 viewBox 0 0 100 124에 그리는 선들이다.
 */
export function fingerprint(name: string): string[] {
  const next = rng(hash(`지문:${name}`))
  const waves = Array.from({ length: 4 }, (_, i) => ({ n: i + 1, a: (next() - 0.5) * (i < 2 ? 5 : 2.4), p: next() * Math.PI * 2 }))
  const cx = 50 + (next() - 0.5) * 8
  const cy = 66 + (next() - 0.5) * 12
  const lines: string[] = []
  for (let r = 3; r < 72; r += 4.5) {
    let line = ''
    // 손가락이 눌린 자리에는 빈틈이 있다.
    let gap = 6 + Math.floor(next() * 40)
    for (let i = 0; i <= 90; i++) {
      const a = (i * Math.PI) / 45
      const bend = waves.reduce((sum, w) => sum + w.a * Math.sin(w.n * a + w.p + r * 0.05), 0) * Math.min(1, r / 22)
      const x = cx + Math.cos(a) * (r * 0.86 + bend * 0.6)
      const y = cy + Math.sin(a) * (r * (Math.sin(a) < 0 ? 1.12 : 0.98) + bend)
      const inside = ((x - 50) / 44) ** 2 + ((y - 62) / 57) ** 2 < 1
      if (inside && gap > 0) {
        line += `${line === '' || line.endsWith(' ') ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
        gap--
      } else {
        if (line && !line.endsWith(' ')) line += ' '
        if (gap <= 0) gap = 10 + Math.floor(next() * 46)
      }
    }
    if (line) lines.push(line.trim())
  }
  return lines
}

/**
 * AI는 지문이 없으니 깡통 뚜껑에 인주를 묻혀 찍는다. 따개가 놓인 쪽과 인주가 덜 묻은 자리가 저마다 다르다.
 * 지문과 같은 자리(viewBox 0 0 100 124)에 그리는 선들이다.
 */
export function lidprint(name: string): string[] {
  const next = rng(hash(`뚜껑:${name}`))
  const [cx, cy] = [50, 62]
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const ring = (r: number, gaps: number) => {
    const holes = Array.from({ length: gaps }, () => [next() * 60, 1 + next() * 3] as const)
    let line = ''
    for (let i = 0; i <= 60; i++) {
      if (holes.some(([from, long]) => (i - from + 60) % 60 < long)) {
        if (line && !line.endsWith(' ')) line += ' '
        continue
      }
      const a = (i * Math.PI) / 30
      line += `${line === '' || line.endsWith(' ') ? 'M' : 'L'}${at(cx + Math.cos(a) * r, cy + Math.sin(a) * r)}`
    }
    return line.trim()
  }
  const turn = next() * Math.PI * 2
  const spin = (x: number, y: number) => at(cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn))
  /** 타원을 따라 도는 선. 따개의 고리와 구멍을 그린다 */
  const oval = (x: number, rx: number, ry: number) =>
    Array.from({ length: 25 }, (_, i) => `${i ? 'L' : 'M'}${spin(x + Math.cos((i * Math.PI) / 12) * rx, Math.sin((i * Math.PI) / 12) * ry)}`).join('')
  const ribs = 3 + Math.floor(next() * 3)
  return [
    ring(46, 4),
    ring(42.5, 5),
    ring(32, 3),
    ...Array.from({ length: ribs }, (_, i) => `M${spin(-11 - i * 4.2, -12 + i * 2.4)}L${spin(-11 - i * 4.2, 12 - i * 2.4)}`),
    oval(13, 15, 9.5),
    oval(17, 7.5, 5),
    oval(0, 3.4, 3.4),
  ]
}
