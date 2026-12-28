/**
 * 한 주에 한 번, 동네마다 판에 올릴 후보를 새로 뽑아 data/boards.json.gz에 담는다.
 *   GENRANK_API_KEY=... npm run snapshot
 *   npm run snapshot -- --from <저장해 둔 원문 폴더>   (API를 부르지 않는다. weeks/에 지난 주의 답이 있으면 함께 잇는다)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { Archive } from '../lib/board/archive.ts'
import { ASKED, firstsOf, spreadOf } from '../lib/board/firsts.ts'
import { movesOf, tallyOf } from '../lib/board/news.ts'
import { buildPool, callersIn, questionsFor, type Menu, type Place } from '../lib/board/pool.ts'
import { echoAll, echoIn, follow, swayOf, type Asked } from '../lib/board/repeats.ts'
import { call } from '../lib/genrank/client.ts'
import type { ApiResult, ApiRun } from '../lib/genrank/types.ts'
import { placesOf, toRegion, type ApiRegion } from '../lib/regions.ts'

const patient = { timeout: 60_000, tries: 6, maxWait: 90 }
const from = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1]! : null

const latest = (list: { week_start: string }[]) =>
  list
    .map((x) => x.week_start)
    .sort()
    .at(-1)!

async function load(): Promise<{ regions: ApiRegion[]; results: ApiResult[]; week: string }> {
  if (from) {
    const read = <T>(file: string) => JSON.parse(readFileSync(join(from, file), 'utf8')) as T
    const results = readdirSync(join(from, 'bulk'))
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => read<{ results: ApiResult[] }>(`bulk/${f}`).results)
    return { regions: read<{ regions: ApiRegion[] }>('api/regions_ko.json').regions, results, week: latest(results) }
  }
  const { data: runs } = await call<{ runs: ApiRun[] }>('/runs?scope=regional&weeks=1', patient)
  const done = runs.runs.filter((r) => r.status === 'completed')
  if (done.length === 0) throw new Error('이번 주 측정이 아직 끝나지 않았습니다')
  const { data, remaining: today } = await call<{ regions: ApiRegion[] }>('/regions', patient)
  const slugs = data.regions.flatMap((r) =>
    questionsFor(
      r.slug,
      r.leaves.filter((l) => l.published).map((l) => l.key),
    ),
  )
  // 여러 질문을 한 번에 불러도 한도는 질문 수만큼 준다. 모자라면 시작하지 않는다.
  if (today !== null && today < slugs.length) {
    console.log(`::warning::오늘 남은 호출이 ${today}건이라 질문 ${slugs.length}개를 받을 수 없습니다. 저장해 둔 판을 그대로 둡니다`)
    process.exit(0)
  }
  const results: ApiResult[] = []
  for (let i = 0; i < slugs.length; i += 20) {
    const { data: page, remaining } = await call<{ results: ApiResult[] }>(`/questions/results?slugs=${slugs.slice(i, i + 20).join(',')}`, patient)
    results.push(...page.results)
    console.log(`질문 ${results.length}/${slugs.length} · 오늘 남은 호출 ${remaining ?? '?'}`)
  }
  return { regions: data.regions, results, week: latest(done) }
}

const loaded = await load()
const { regions, week } = loaded
// 지난주 답이 섞여 오면 이번 주 것으로 적지 않는다.
const results = loaded.results.filter((r) => r.week_start === week)
if (results.length < loaded.results.length) console.warn(`${week} 주의 답이 아닌 질문 ${loaded.results.length - results.length}개를 뺐습니다`)
const byRegion = Map.groupBy(results, (r) => r.question.slug.split('--')[1]!)
const MENUS = ['bap', 'coffee'] as const
const callers: Record<Menu, string[][]> = { bap: [], coffee: [] }

const FILE = 'data/boards.json.gz'
const old = existsSync(FILE) ? (JSON.parse(gunzipSync(readFileSync(FILE)).toString()) as Archive) : null

/** 따로 받아 둔 지난 주의 답. 파일 이름은 '2026-12-20.places-dining--busan.json' 꼴이다. */
const earlier = new Map<string, ApiResult[]>()
if (from && existsSync(join(from, 'weeks')))
  for (const file of readdirSync(join(from, 'weeks'))
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const r = JSON.parse(readFileSync(join(from, 'weeks', file), 'utf8')) as ApiResult
    earlier.set(r.question.slug, [...(earlier.get(r.question.slug) ?? []), r])
  }

/** 지난 세 번의 답에 이번 답을 잇는다. */
function weeksOf(place: Place, mine: ApiResult[], menu: Menu): Asked[] {
  const past = earlier.get(`${ASKED[menu]}--${place.slug}`)
  const before = past
    ? past.reduce<Asked[]>((weeks, r) => follow(weeks, { week: r.week_start, firsts: firstsOf(place, [r], menu) }), [])
    : (old?.weeks?.[place.slug]?.[menu] ?? [])
  return follow(before, { week, firsts: firstsOf(place, mine, menu) })
}
const archive: Archive = {
  week,
  models: {},
  regions: [],
  pools: {},
  weeks: {},
  echo: {},
  news: { tally: { bap: tallyOf([]), coffee: tallyOf([]) }, before: null, moves: [] },
}

for (const r of regions) {
  const mine = byRegion.get(r.slug)
  const dining = mine?.find((x) => x.question.slug.startsWith('places-dining--'))
  if (!mine || !dining) continue
  for (const m of mine.flatMap((x) => x.models)) archive.models[m.model_id] = m.name
  const region = toRegion(r, regions, mine.map((x) => x.question.slug).sort(), dining.question.text)
  const place = { slug: r.slug, places: placesOf(region) }
  const pools = { bap: buildPool(place, mine, 'bap'), coffee: buildPool(place, mine, 'coffee') }
  if (pools.bap.length < 12 || pools.coffee.length < 12) {
    console.warn(`${region.name}: 가게가 모자라 뺐습니다 (밥 ${pools.bap.length}, 커피 ${pools.coffee.length})`)
    continue
  }
  archive.regions.push(region)
  archive.pools[r.slug] = pools
  archive.weeks[r.slug] = { bap: weeksOf(place, mine, 'bap'), coffee: weeksOf(place, mine, 'coffee') }
  archive.echo[r.slug] = { bap: echoIn(place, mine, 'bap'), coffee: echoIn(place, mine, 'coffee') }
  for (const menu of MENUS) callers[menu].push(...callersIn(place, mine, menu).map((c) => c.ais))
}
archive.regions.sort((a, b) => a.group.localeCompare(b.group, 'ko') || a.nick.localeCompare(b.nick, 'ko'))

archive.news.tally = { bap: tallyOf(callers.bap), coffee: tallyOf(callers.coffee) }

// 땅값이 오르내린 집은 저장해 둔 지난 판과 견준다. 같은 주를 다시 만들 때는 지난번에 견준 것을 그대로 둔다.
if (old && archive.regions.length < old.regions.length * 0.9)
  throw new Error(`동네가 ${old.regions.length}곳에서 ${archive.regions.length}곳으로 줄었습니다. 측정이 덜 끝난 것으로 보고 저장하지 않습니다`)
if (old && week < old.week) throw new Error(`받아 온 측정(${week})이 저장해 둔 판(${old.week})보다 오래됐습니다`)
if (old && old.week < week) Object.assign(archive.news, { before: old.week, moves: movesOf(old.pools, archive.pools) })
else if (old?.week === week && old.news) Object.assign(archive.news, { before: old.news.before, moves: old.news.moves })

mkdirSync('data', { recursive: true })
const packed = gzipSync(JSON.stringify(archive), { level: 9 })
writeFileSync(FILE, packed)
const { places, same, apart } = spreadOf(Object.values(archive.weeks).map((w) => w.bap.at(-1)!.firsts))
console.log(`맨 먼저 부른 밥집이 모두 같은 동네 ${same}곳, 모두 다른 동네 ${apart}곳 (${places}곳 중)`)
for (const menu of MENUS) {
  const { asked, kept, changed, by } = swayOf(Object.values(archive.weeks).map((w) => w[menu]))
  const { asks, total, once, always, top } = echoAll(Object.entries(archive.echo).map(([region, e]) => [region, e[menu]]))
  console.log(`${menu}: 네 번 물은 ${asked}짝 가운데 내내 같은 집 ${kept}, 매번 다른 집 ${changed}`, by)
  console.log(
    `${menu}: 불린 집 ${total}곳, 한 번만 ${once}곳, ${asks}번 모두 ${always}곳, 가장 많이`,
    top.map((t) => `${t.region} ${t.sign} ${t.times}번`).join(', '),
  )
}

// API 명세에 적힌 동네 목록도 새 판에 맞춘다.
const SPEC = 'public/openapi.json'
const spec = JSON.parse(readFileSync(SPEC, 'utf8'))
spec.paths['/api/board/{region}'].get.parameters[0].schema.enum = archive.regions.map((r) => r.slug)
writeFileSync(SPEC, `${JSON.stringify(spec, null, 2)}\n`)
console.log(`${week} 주 · 동네 ${archive.regions.length}곳 · ${(packed.length / 1024).toFixed(0)}KB`)
