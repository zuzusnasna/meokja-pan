import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Page } from '@playwright/test'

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
