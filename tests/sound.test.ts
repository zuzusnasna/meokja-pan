import { afterEach, describe, expect, it, vi } from 'vitest'

/** 소리를 내는 자리만 흉내 낸 AudioContext */
const ramp = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }
const node = { connect: (next: unknown) => next, start() {}, stop() {}, frequency: ramp, gain: ramp }
const made = vi.fn()
class FakeAudio {
  state = 'running'
  sampleRate = 100
  currentTime = 0
  destination = node
  constructor() {
    made()
  }
  createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) })
  createBufferSource = () => ({ ...node })
  createBiquadFilter = () => ({ ...node })
  createGain = () => ({ ...node })
  createOscillator = () => ({ ...node })
}

/** 화면을 누른 적이 있는지에 따라 새로 켠 휴대폰 */
async function phone(userActivation?: { hasBeenActive: boolean }) {
  vi.resetModules()
  made.mockClear()
  const vibrate = vi.fn()
  vi.stubGlobal('window', { AudioContext: FakeAudio })
  vi.stubGlobal('AudioContext', FakeAudio)
  vi.stubGlobal('navigator', { vibrate, userActivation })
  const { sound } = await import('@/lib/sound')
  return { sound, vibrate }
}

describe('효과음', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('통을 흔들면 소리가 나고 휴대폰이 떨린다', async () => {
    const { sound, vibrate } = await phone({ hasBeenActive: true })
    sound('shake')
    expect(made).toHaveBeenCalledOnce()
    expect(vibrate).toHaveBeenCalledOnce()
  })

  it('두던 판을 다시 열고 아직 화면을 누르지 않았으면 부르지 않는다', async () => {
    const { sound, vibrate } = await phone({ hasBeenActive: false })
    sound('shake')
    expect(made).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('누른 적이 있는지 알려 주지 않는 브라우저에서도 소리가 난다', async () => {
    const { sound, vibrate } = await phone()
    sound('shake')
    expect(made).toHaveBeenCalledOnce()
    expect(vibrate).toHaveBeenCalledOnce()
  })
})
