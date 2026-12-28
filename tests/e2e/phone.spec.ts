import { expect, test } from '@playwright/test'
import { fixDice, hurry } from './player'

/** 요즘 많이 쓰는 휴대폰부터 접는 휴대폰, 태블릿까지. 주소창을 뺀 높이로 잰다. */
const SCREENS = [
  { name: '작은 휴대폰', width: 320, height: 568 },
  { name: '갤럭시', width: 360, height: 640 },
  { name: '아이폰', width: 390, height: 664 },
  { name: '큰 휴대폰', width: 430, height: 740 },
  { name: '펼친 휴대폰', width: 673, height: 841 },
  { name: '태블릿', width: 820, height: 1106 },
]
const SHOP = `/seoul-mapo/${encodeURIComponent('마포옥')}`

test.skip(({ isMobile }) => !isMobile, '휴대폰에서만 잰다')

for (const { name, width, height } of SCREENS)
  test(`${name} ${width}×${height}: 첫 화면에서 바로 누르고, 옆으로 밀리지 않고, 작은 글자와 단추가 없다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const path of ['/', '/busan/coffee', '/busan/ask', SHOP, '/news', '/rules']) {
      await page.goto(path)
      const found = await page.evaluate(() => {
        const shown = (el: Element) => {
          const { width, height } = el.getBoundingClientRect()
          return width > 1 && height > 1 && getComputedStyle(el).visibility !== 'hidden'
        }
        const label = (el: Element) => `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24)}`
        // 판의 칸은 그림처럼 줄어들고, 누르면 큰 땅문서가 열린다
        const texts = [...document.querySelectorAll('body *')].filter(
          (el) =>
            shown(el) &&
            !el.closest('[data-cell], svg, .sr, noscript, script, style') &&
            [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== ''),
        )
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          tiny: texts.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 13).map((el) => `${label(el)} ${getComputedStyle(el).fontSize}`),
          short: [...document.querySelectorAll('button, select, input:not([type=radio]), label:has(input[type=radio])')]
            .filter((el) => shown(el) && !el.closest('[data-cell]') && !el.matches('[data-cell]') && el.getBoundingClientRect().height < 43.5)
            .map(label),
        }
      })
      expect.soft(found, path).toEqual({ wide: 0, tiny: [], short: [] })
    }
    await page.goto('/')
    await expect(page.getByRole('button', { name: '주사위 굴리기' })).toBeInViewport({ ratio: 1 })
  })

test('다시 온 사람에게 지난번 동네를 알려 줘도 굴리는 단추가 첫 화면에 남는다', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('meokja-pan:1:last', JSON.stringify({ region: 'busan', nick: '부산', menu: 'bap' })))
  for (const { width, height } of SCREENS) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const back = page.getByRole('link', { name: '지난번에 둔 부산 밥판으로 가기' })
    await expect(back, `${width}×${height}`).toBeInViewport({ ratio: 1 })
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(page.getByRole('button', { name: '주사위 굴리기' }), `${width}×${height}`).toBeInViewport({ ratio: 1 })
  }
})

test('두는 동안에도 판과 단추가 한 화면에 들어온다', async ({ page }) => {
  // 첫 주사위가 살 수 없는 칸에 서면 AI 셋의 차례를 기다려야 하므로, 주사위를 정하고 읽을 시간을 줄인다
  await fixDice(page, 7)
  await hurry(page)
  for (const { width, height } of SCREENS.slice(0, 4)) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => localStorage.removeItem('meokja-pan:1:game'))
    await page.reload()
    await page.getByRole('button', { name: '주사위 굴리기' }).click()
    const next = page.locator('[data-go]:visible').first()
    await expect(next).toBeVisible({ timeout: 20_000 })
    await expect(next, `${width}×${height}`).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  }
})
