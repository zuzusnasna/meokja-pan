/**
 * render.py가 찍은 사진(art/out)을 다듬어 화면에 쓰는 크기 둘로 적는다(public/pieces).
 * 공유 그림을 그리는 도구는 WebP를 모르므로 거기에 쓸 PNG도 따로 둔다(assets/pieces). node art/finish.ts
 */
import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const here = import.meta.dirname
const [from, to, cards] = [join(here, 'out'), join(here, '../public/pieces'), join(here, '../assets/pieces')]
const smooth = (t: number) => Math.min(Math.max(t, 0), 1) ** 2 * (3 - 2 * Math.min(Math.max(t, 0), 1))

await mkdir(to, { recursive: true })
await mkdir(cards, { recursive: true })
for (const file of await readdir(from)) {
  const name = /^(\w+-(?:closed|open|down|stand))\.png$/.exec(file)?.[1]
  if (!name) continue
  const { data, info } = await sharp(join(from, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height } = info
  for (let i = 0; i < data.length; i += 4) {
    const [x, y] = [((i / 4) % width) / width, (height - Math.floor(i / 4 / width)) / width]
    // 그림자가 사진 끝에서 뚝 끊기지 않게 가장자리로 갈수록 지운다
    const edge = smooth((1 - x) / 0.12) * smooth(x / 0.06) * smooth(y / 0.06)
    const shadow = Math.max(data[i]!, data[i + 1]!, data[i + 2]!) < 8
    const alpha = data[i + 3]! * edge * (shadow ? 0.72 * smooth((1 - x) / 0.3) * smooth(x / 0.2) * smooth(y / 0.2) : 1)
    // 거의 보이지 않는 얼룩까지 남기면 사진의 네모난 테두리가 비친다
    data[i + 3] = alpha < 8 ? 0 : Math.round(alpha)
  }
  const photo = sharp(data, { raw: { width, height, channels: 4 } })
  await photo
    .clone()
    .webp({ quality: 84, alphaQuality: 80, effort: 6 })
    .toFile(join(to, `${name}.webp`))
  await photo
    .clone()
    .resize(200)
    .sharpen({ sigma: 0.4 })
    .webp({ quality: 86, alphaQuality: 80, effort: 6 })
    .toFile(join(to, `${name}-200.webp`))
  // 공유 그림에는 통조림 여섯과 만두만 나온다
  if (/-(closed|open|down)$|^mandu/.test(name))
    await photo
      .clone()
      .resize(260)
      .png({ palette: true, quality: 90, effort: 10 })
      .toFile(join(cards, `${name}.png`))
}
