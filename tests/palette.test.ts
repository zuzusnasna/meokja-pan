import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { CREAM, INK, STREET, WOOL } from '@/lib/palette'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
const token = (name: string) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))?.[1]

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

it('그림에 쓰는 색과 화면에 쓰는 색이 같다', () => {
  expect(['yellow', 'green', 'blue', 'red', 'ink', 'cream', 'wool'].map(token)).toEqual([...STREET, INK, CREAM, WOOL])
})

it('간판의 값은 어느 골목 색 위에서도 읽힌다', () => {
  expect(contrast(STREET[0], INK)).toBeGreaterThan(4.5)
  for (const color of STREET.slice(1)) for (const on of ['#ffffff', CREAM, token('paper-light')!]) expect(contrast(color, on)).toBeGreaterThan(4.5)
})
