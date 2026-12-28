export interface Region {
  slug: string
  /** 사람들이 부르는 이름. 질문 문장에서 가져온다 */
  nick: string
  /** 시도까지 적은 이름 */
  name: string
  /** 묶어서 보여 줄 시도 */
  group: string
  aliases: string[]
  /** 이 동네에서 측정하는 식당·카페 질문 */
  questions: string[]
}

export interface ApiRegion {
  id: string
  slug: string
  level: string
  parent_id: string | null
  name_ko: string
  aliases: string[] | null
  leaves: { key: string; published: boolean }[]
}

const SIDO: Record<string, string> = {
  충청북도: '충북',
  충청남도: '충남',
  경상북도: '경북',
  경상남도: '경남',
  전라남도: '전남',
}
const shortSido = (name: string) => SIDO[name] ?? name.replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, '')

export function toRegion(r: ApiRegion, all: ApiRegion[], questions: string[], sample: string): Region {
  const parent = all.find((p) => p.id === r.parent_id)
  const group = shortSido((parent ?? r).name_ko)
  const nick = sample.split(' ')[0]!
  return {
    slug: r.slug,
    nick,
    group,
    name: parent ? `${group} ${r.name_ko}` : r.name_ko,
    aliases: [...new Set(r.aliases ?? [])].filter((a) => a !== nick),
    questions,
  }
}

/** 상호 끝에 붙었을 때 떼어 낼 동네 이름들 */
export const placesOf = (r: Region): string[] => {
  const own = r.name.split(' ').slice(-1)[0]!
  return [...new Set([r.nick, ...r.aliases, own, own.replace(/(특별자치시|특별자치도|특별시|광역시|시|구)$/, '')])].filter((p) => p.length >= 2)
}
