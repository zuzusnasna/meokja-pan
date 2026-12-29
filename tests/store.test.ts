import { afterEach, describe, expect, it, vi } from 'vitest'
import { keyOf, load, save } from '@/lib/store'

/** 브라우저 저장소 흉내 */
function shelf(kept: Record<string, unknown>) {
  const box = new Map(Object.entries(kept).map(([k, v]) => [keyOf(k), JSON.stringify(v)]))
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => box.get(k) ?? null,
    setItem: (k: string, v: string) => void box.set(k, v),
    removeItem: (k: string) => void box.delete(k),
  })
}

describe('브라우저에 남긴 것', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('적은 대로 읽는다', () => {
    shelf({})
    save('count', 3)
    expect(load('count')).toBe(3)
    save('count', null)
    expect(load('count')).toBeNull()
  })

  it('두던 판은 지금 규칙으로 둔 것만 꺼낸다', () => {
    const kept = { region: 'busan', nick: '부산', menu: 'bap', week: '2026-12-27', deal: 1, at: 1 }
    shelf({ game: { ...kept, game: { turn: 0, dice: [3, 4], stage: { name: 'roll' } } } })
    expect(load('game'), '주사위로 두던 판은 이어 둘 수 없다').toBeNull()
    shelf({ game: { ...kept, game: { turn: 0, said: null, stage: { name: 'ask' } } } })
    expect(load('game')?.nick).toBe('부산')
  })

  it('읽을 수 없는 글이 남아 있으면 없는 것으로 친다', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{깨짐' })
    expect(load('names')).toBeNull()
  })
})
