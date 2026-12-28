import { expect, test, type Page } from '@playwright/test'
import { busyGame, finishedGame, fixDice, hurry } from './player'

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

/** 옆으로 넘친 폭, 13px보다 작은 글자, 44px보다 낮은 단추 */
const measure = (page: Page) =>
  page.evaluate(() => {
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

test.skip(({ isMobile }) => !isMobile, '휴대폰에서만 잰다')

for (const { name, width, height } of SCREENS)
  test(`${name} ${width}×${height}: 첫 화면에서 바로 누르고, 옆으로 밀리지 않고, 작은 글자와 단추가 없다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const path of ['/', '/busan/coffee', '/busan/ask', '/busan/match', SHOP, '/league', '/news', '/rules']) {
      await page.goto(path)
      expect.soft(await measure(page), path).toEqual({ wide: 0, tiny: [], short: [] })
    }
    await page.goto('/')
    await expect(page.getByRole('button', { name: '주사위 굴리기' })).toBeInViewport({ ratio: 1 })
  })

test('글꼴이 늦게 와도 판과 굴리는 단추가 밀리지 않는다', async ({ page }) => {
  let arrive = () => {}
  const late = new Promise<void>((ok) => (arrive = ok))
  await page.route('**/*.woff2', async (route) => {
    await late
    await route.continue()
  })
  const board = page.getByRole('region', { name: '마포 먹자판' }).locator('[data-cell="0"]')
  const before: number[] = []
  for (const { width, height } of SCREENS) {
    await page.setViewportSize({ width, height })
    if (before.length === 0) await page.goto('/', { waitUntil: 'commit' })
    before.push((await board.boundingBox())!.y)
  }
  arrive()
  await expect.poll(() => page.evaluate(() => document.fonts.check("38px 'Yeon Sung'", '먹자판'))).toBe(true)
  for (const [i, { width, height }] of SCREENS.entries()) {
    await page.setViewportSize({ width, height })
    expect.soft(Math.abs((await board.boundingBox())!.y - before[i]!), `${width}×${height}`).toBeLessThan(2)
  }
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

test('비스듬히 누운 판의 맨 아랫줄까지 화면에 그려진다', async ({ browser }) => {
  // 요소의 크기는 멀쩡한데 브라우저가 아랫줄을 칠하지 않은 적이 있어, 찍은 그림의 색을 본다
  for (const [width, height, deviceScaleFactor] of [
    [320, 568, 2],
    [360, 740, 1.5],
    [390, 844, 3],
  ] as const) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor })
    const page = await context.newPage()
    await page.goto('/', { waitUntil: 'networkidle' })
    const bands = await page.locator('[data-cell] > span:last-child').evaluateAll((all) => {
      const at = all.map((el) => ({ box: el.getBoundingClientRect(), color: getComputedStyle(el).backgroundColor })).filter((b) => b.color.startsWith('rgb('))
      const low = Math.max(...at.map((b) => b.box.bottom))
      return at.filter((b) => b.box.bottom > low - 3).map((b) => ({ x: b.box.left + 4, y: b.box.top + b.box.height / 2, color: b.color }))
    })
    expect(bands.length).toBe(3)
    const shot = `data:image/png;base64,${(await page.screenshot()).toString('base64')}`
    await page.goto('about:blank')
    const off = await page.evaluate(
      async ({ shot, bands, scale }) => {
        const image = await createImageBitmap(await (await fetch(shot)).blob())
        const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        pen.drawImage(image, 0, 0)
        // 본래 색과 가장 많이 어긋난 만큼
        return bands.map(({ x, y, color }) => {
          const seen = pen.getImageData(x * scale, y * scale, 1, 1).data
          return Math.max(...color.match(/\d+/g)!.map((n, i) => Math.abs(Number(n) - seen[i]!)))
        })
      },
      { shot, bands, scale: deviceScaleFactor },
    )
    expect.soft(Math.max(...off), `${width}×${height}`).toBeLessThan(20)
    await context.close()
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

test('가게를 여섯 곳 가져도 목록이 잘리지 않고, 두는 동안의 단추와 글자도 작지 않다', async ({ page }) => {
  await page.addInitScript((game) => localStorage.setItem('meokja-pan:1:game', game), JSON.stringify(busyGame()))
  for (const { width, height } of SCREENS.slice(0, 4)) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const roll = page.getByRole('button', { name: '주사위 굴리기' })
    await expect(roll).toBeInViewport({ ratio: 1 })
    const homes = page.getByRole('list', { name: '민수의 가게와 받을 밥값' })
    await expect(homes.getByRole('button')).toHaveCount(6)
    expect.soft(await homes.evaluate((el) => el.scrollHeight - el.clientHeight), `${width}×${height}`).toBeLessThanOrEqual(1)
    // 아주 작은 휴대폰에서는 굴리는 단추를 먼저 보여 주고, 목록은 밀어서 본다
    if (height < 600) await page.evaluate(() => document.querySelector('[data-go=roll]')!.parentElement!.parentElement!.scrollIntoView({ block: 'end' }))
    const [list, foot] = [(await homes.boundingBox())!, (await roll.locator('..').boundingBox())!]
    expect.soft(list.y + list.height, `${width}×${height}: 목록이 단추 자리에 가리지 않는다`).toBeLessThanOrEqual(foot.y + 1)
    expect.soft(await measure(page), `${width}×${height}`).toEqual({ wide: 0, tiny: [], short: [] })
  }
})

for (const [name, game] of [
  ['살지 고를 때', () => busyGame({ name: 'offer', shop: 1 })],
  ['갈 집을 고르고 각서를 쓸 때', finishedGame],
] as const)
  test(`${name}에도 작은 글자와 단추가 없다`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.addInitScript((saved) => localStorage.setItem('meokja-pan:1:game', saved), JSON.stringify(game()))
    await page.goto('/')
    const fine = async (when: string) => expect.soft(await measure(page), when).toEqual({ wide: 0, tiny: [], short: [] })
    if (name === '살지 고를 때') {
      await expect(page.getByRole('button', { name: '땅문서 자세히' })).toBeVisible()
      await fine('살지 고를 때')
      await page.locator('[data-deed]').click({ position: { x: 50, y: 50 } })
      await expect(page.getByRole('dialog'), '간판을 눌러도 땅문서가 열린다').toBeVisible()
      await fine('땅문서')
    } else {
      await expect(page.locator('[data-go=pick]').first()).toBeVisible()
      await fine('갈 집을 고를 때')
      await page.locator('[data-go=pick]').first().click()
      await expect(page.locator('[data-go=thumb]')).toBeVisible()
      await fine('각서')
    }
  })
