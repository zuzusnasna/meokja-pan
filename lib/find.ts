import type { Region } from './regions.ts'

export interface Found<R> {
  region: R
  /** 이 이름 때문에 나왔다. 동네 이름 그대로 찾았으면 null */
  via: string | null
}

/** 띄어쓰기와 끝에 붙은 시, 구, 동, 역을 떼고 견준다. 떼어서 한 글자가 되면 그대로 둔다. */
function bare(text: string): string {
  const joined = text.replace(/\s/g, '')
  const cut = joined.replace(/(특별자치시|특별자치도|특별시|광역시|시|구|동|역)$/, '')
  return cut.length >= 2 ? cut : joined
}

/** '홍대'를 넣으면 마포가 나온다. 이름이 바로 맞는 동네를 먼저 보여 준다. */
export function findRegions<R extends Pick<Region, 'nick' | 'name' | 'group' | 'aliases'>>(regions: R[], text: string): Found<R>[] {
  const asked = bare(text)
  if (asked.length < 2) return []
  const like = (word: string) => {
    const w = bare(word)
    return w.length >= 2 && (w.includes(asked) || asked.includes(w))
  }
  const exact = regions.filter((r) => like(r.nick) || like(r.name.split(' ').at(-1)!))
  const near = regions
    .filter((r) => !exact.includes(r))
    .flatMap((region) =>
      region.aliases
        .filter(like)
        .slice(0, 1)
        .map((via) => ({ region, via })),
    )
  const around = regions.filter((r) => !exact.includes(r) && !near.some((n) => n.region === r) && r.group === asked)
  return [...exact.map((region) => ({ region, via: null })), ...near, ...around.map((region) => ({ region, via: null }))]
}
