import { readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { describe, expect, it } from 'vitest'
import { GET } from '@/app/api/board/[region]/route'
import { regions } from '@/lib/server/boards'

// 빌드할 때처럼 저장해 둔 판으로 답하게 한다. GenRank.com은 부르지 않는다.
process.env.NEXT_PHASE = 'phase-production-build'

const spec = JSON.parse(readFileSync('public/openapi.json', 'utf8'))
const operation = spec.paths['/api/board/{region}'].get
const [region, menu] = operation.parameters

/** 적지 않은 값이 섞여 나와도 걸리도록 모든 객체를 닫는다. */
const close = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(close)
  if (node === null || typeof node !== 'object') return node
  const copy = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, close(v)]))
  return copy.type === 'object' ? { ...copy, additionalProperties: false } : copy
}

const ajv = new Ajv2020({ allErrors: true, keywords: ['components'] }).addFormat('date', /^\d{4}-\d{2}-\d{2}$/)
ajv.addSchema({ $id: 'spec', components: close(spec.components) } as object)
const reply = (status: number) => operation.responses[status].content['application/json']
const check = (status: number) => ajv.compile({ $ref: `spec${reply(status).schema.$ref}` })

const ask = async (slug: string, query = '') => {
  const res = await GET(new Request(`http://localhost/api/board/${slug}${query}`), { params: Promise.resolve({ region: slug }) })
  return { status: res.status, body: await res.json(), cache: res.headers.get('cache-control') }
}

describe('Swagger 명세', () => {
  it('app/api에 있는 경로를 빠짐없이 적는다', () => {
    const made = readdirSync('app/api', { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('route.ts'))
      .map((file) => `/api/${dirname(file).replaceAll('[', '{').replaceAll(']', '}')}`)
    expect(Object.keys(spec.paths).sort()).toEqual(made.sort())
  })

  it('고를 수 있는 동네가 판에 있는 동네와 같다', () => {
    expect(region).toMatchObject({ name: 'region', in: 'path', required: true })
    expect(region.schema.enum).toEqual(regions.map((r) => r.slug))
  })

  it('모든 동네의 밥판과 커피판이 명세대로 온다', async () => {
    const valid = check(200)
    for (const slug of region.schema.enum)
      for (const m of menu.schema.enum) {
        const { status, body } = await ask(slug, `?menu=${m}`)
        expect(status).toBe(200)
        expect(valid(body), `${slug} ${m}: ${ajv.errorsText(valid.errors)}`).toBe(true)
      }
  })

  it('적어 둔 보기도 명세에 맞는다', () => {
    for (const status of [200, 404]) expect(check(status)(reply(status).example), ajv.errorsText(ajv.errors)).toBe(true)
  })

  it('menu를 비우면 적어 둔 기본값으로 답한다', async () => {
    expect(menu.schema.default).toBe('bap')
    expect((await ask('busan')).body).toEqual((await ask('busan', '?menu=bap')).body)
    expect((await ask('busan')).body).not.toEqual((await ask('busan', '?menu=coffee')).body)
  })

  it('없는 동네는 명세에 적은 404로 답한다', async () => {
    const { status, body } = await ask('nowhere')
    expect(status).toBe(404)
    expect(check(404)(body)).toBe(true)
  })
})
