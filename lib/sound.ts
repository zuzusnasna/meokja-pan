/** 소리 파일 없이 그 자리에서 만들어 내는 효과음. */
export type SoundName = 'dice' | 'hop' | 'coin' | 'stamp' | 'card' | 'taxi' | 'party' | 'broke' | 'win' | 'unfold'

type Ctx = BaseAudioContext

function noise(ctx: Ctx, out: AudioNode, at: number, length: number, type: BiquadFilterType, from: number, to: number, gain: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 9301 + Math.round(at * 1000)
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647
    data[i] = (seed / 1073741823.5 - 1) * (1 - i / data.length) ** 2
  }
  const src = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const amp = ctx.createGain()
  src.buffer = buffer
  filter.type = type
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  amp.gain.value = gain
  src.connect(filter).connect(amp).connect(out)
  src.start(at)
}

function tone(ctx: Ctx, out: AudioNode, at: number, length: number, type: OscillatorType, from: number, to: number, gain: number) {
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + length)
  amp.gain.setValueAtTime(gain, at)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(amp).connect(out)
  osc.start(at)
  osc.stop(at + length)
}

/** n은 같은 소리를 이어 낼 때 음을 조금씩 바꾸는 순번이다. */
export function voice(ctx: Ctx, out: AudioNode, name: SoundName, at: number, n = 0) {
  switch (name) {
    case 'dice':
      ;[0, 0.07, 0.15, 0.26, 0.4, 0.55, 0.66].forEach((d, i) => noise(ctx, out, at + d, 0.05, 'bandpass', 2600 - i * 180, 1500, 0.55 - i * 0.05))
      break
    case 'hop':
      tone(ctx, out, at, 0.07, 'triangle', 520 + (n % 8) * 38, 300, 0.22)
      noise(ctx, out, at, 0.03, 'highpass', 1800, 1200, 0.12)
      break
    case 'coin':
      tone(ctx, out, at, 0.16, 'sine', 1320, 1320, 0.14)
      tone(ctx, out, at + 0.07, 0.28, 'sine', 1980, 1980, 0.13)
      break
    case 'stamp':
      tone(ctx, out, at, 0.2, 'sine', 170, 48, 0.75)
      noise(ctx, out, at, 0.09, 'lowpass', 1400, 260, 0.6)
      break
    case 'card':
      noise(ctx, out, at, 0.17, 'bandpass', 900, 5200, 0.3)
      break
    case 'taxi':
      tone(ctx, out, at, 0.12, 'square', 466, 466, 0.06)
      tone(ctx, out, at + 0.17, 0.2, 'square', 466, 466, 0.06)
      break
    case 'party':
      ;[523, 659, 784].forEach((f, i) => tone(ctx, out, at + i * 0.09, 0.26, 'triangle', f, f, 0.16))
      break
    case 'broke':
      ;[392, 330, 262, 196].forEach((f, i) => tone(ctx, out, at + i * 0.16, 0.24, 'triangle', f, f * 0.94, 0.18))
      break
    case 'win':
      ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(ctx, out, at + i * 0.12, 0.34, 'triangle', f, f, 0.17))
      break
    case 'unfold':
      noise(ctx, out, at, 0.32, 'bandpass', 500, 2400, 0.26)
      noise(ctx, out, at + 0.4, 0.08, 'lowpass', 900, 200, 0.5)
      break
  }
}

let ctx: AudioContext | null = null
let muted = false

export const setMuted = (m: boolean) => void (muted = m)

/** 브라우저는 사람이 한 번 누른 뒤에야 소리를 낼 수 있다. 그 전이면 조용히 지나간다. */
export function sound(name: SoundName, n = 0) {
  if (muted || typeof window === 'undefined' || !('AudioContext' in window)) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    voice(ctx, ctx.destination, name, ctx.currentTime + 0.01, n)
    if (name === 'stamp' || name === 'dice') navigator.vibrate?.(name === 'stamp' ? 25 : 12)
  } catch {
    /* 소리는 없어도 게임은 된다 */
  }
}
