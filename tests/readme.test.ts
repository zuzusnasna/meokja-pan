import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8')
const README = read('README.md')
const DOCS = ['README.md', 'docs/development.md', 'docs/design.md'] as const

/** 언어를 적은 코드 묶음의 내용 */
const fences = (text: string, lang: string) => [...text.matchAll(new RegExp(`\`\`\`${lang}\\n([\\s\\S]*?)\`\`\``, 'g'))].map((m) => m[1]!)
/** 제목을 GitHub이 주소로 바꾸는 방법 */
const anchorOf = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
const titlesOf = (text: string) => [...text.replace(/```[\s\S]*?```/g, '').matchAll(/^#{1,6} (.+)$/gm)].map((m) => m[1]!)

describe('README', () => {
  it('노는 방법 다음에 실행 명령, API 경로, 갱신 코드, 폴더, 검사와 배포를 차례로 적는다', () => {
    expect(titlesOf(README).slice(1, 7)).toEqual([
      '노는 방법',
      '직접 돌려 보기 (개발자용)',
      '쓰는 GenRank.com API',
      '새 측정이 나오면 판을 다시 만드는 코드',
      '폴더 구조',
      '검사와 배포',
    ])
  })

  it('옮겨 적은 갱신 코드는 실제 코드 그대로다', () => {
    const [code] = fences(README, 'ts')
    const trim = (text: string) => text.replace(/^\s+/gm, '')
    expect(code).toBeTruthy()
    expect(trim(read('lib/genrank/refresh.ts'))).toContain(trim(code!))
  })

  it('적어 둔 API 경로와 코드가 부르는 경로가 같다', () => {
    const written = [...README.matchAll(/GET https:\/\/www\.genrank\.com\/api\/v2(\/[a-z/{}가-힣]+)/g)].map((m) => m[1]!)
    const called = ['lib/genrank/refresh.ts', 'scripts/snapshot.ts'].flatMap((file) =>
      [...read(file).matchAll(/call<[^(]+\(\s*[`'](\/[a-z/]+)/g)].map((m) => m[1]!),
    )
    expect(new Set(written.filter((path) => !path.includes('{')))).toEqual(new Set(called))
  })

  it('환경 변수 표는 .env.example과 같다', () => {
    const names = [...read('.env.example').matchAll(/^#? ?([A-Z_]+)=/gm)].map((m) => m[1]!)
    expect([...README.matchAll(/^\| `([A-Z_]+)` \|/gm)].map((m) => m[1]!)).toEqual(names)
  })
})

describe.each(DOCS)('%s', (file) => {
  const text = read(file)

  it('적어 둔 npm 명령이 모두 package.json에 있다', () => {
    const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> }
    const used = [...text.matchAll(/npm (?:run ([a-z0-9]+)|(test|start))/g)].map((m) => m[1] ?? m[2]!)
    expect(used.filter((name) => !scripts[name])).toEqual([])
  })

  it('저장소 안으로 가는 링크와 그림이 모두 있다', () => {
    const links = [...text.matchAll(/\]\((?!https?:)([^)\s]+)\)/g)].map((m) => decodeURI(m[1]!))
    const broken = links.filter((link) => {
      const [path, anchor] = link.split('#') as [string, string?]
      const target = path ? join(dirname(file), path) : file
      if (!existsSync(join(import.meta.dirname, '..', target))) return true
      return anchor !== undefined && !titlesOf(read(target)).map(anchorOf).includes(anchor)
    })
    expect(broken).toEqual([])
  })
})
