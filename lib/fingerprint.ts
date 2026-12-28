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
