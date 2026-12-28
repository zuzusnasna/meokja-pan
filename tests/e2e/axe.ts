import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Locator, Page } from '@playwright/test'

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

interface Found {
  id: string
  impact: string
  nodes: { target: string[] }[]
}

/** 지금 화면에서 접근성 기준(WCAG 2.1 AA)에 걸리는 곳 */
export async function hurdles(page: Page) {
  await page.evaluate(AXE)
  const found = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (o: object) => Promise<{ violations: Found[] }> } }).axe
    return (await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations
  })
  return found.map((v) => {
    const where = v.nodes.slice(0, 9).map((n) => n.target.join(' '))
    return `${v.id} (${v.impact}) ${where.join(' | ')}`
  })
}

/** 글씨와 담요의 밝기 차이. 담요에는 무늬가 깔려 있어 axe가 재지 못하므로 담요 색과 직접 견준다. */
export const onFelt = (text: Locator) =>
  text.evaluate((e) => {
    const light = (color: string) => {
      const paint = document.createElement('canvas').getContext('2d')!
      paint.fillStyle = color
      paint.fillRect(0, 0, 1, 1)
      const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    }
    const [low, high] = [light(getComputedStyle(e).color), light(getComputedStyle(document.documentElement).getPropertyValue('--wool'))].sort((a, b) => a - b)
    return (high! + 0.05) / (low! + 0.05)
  })
