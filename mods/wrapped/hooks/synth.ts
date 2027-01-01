// The film's instruments: a few oscillators, noise and a kick, summed into stereo and written out as a WAV. All of it
// is arithmetic, so the same year always gets the same sound and nothing is downloaded.

export const RATE = 44_100
const TAU = 2 * Math.PI
const ECHO_S = 0.375
const ECHO_BACK = 0.34
const DUCK = { depth: 0.42, fall: 9 } as const
// Under 1 the sum is left almost as it is; the curve only rounds the loudest hits.
const DRIVE = 0.9
const CEILING = 0.89
const FADE_S = 1.6
const BLOCK = 32
/** How long a note takes to die away when it does not say. */
export const RELEASE = 0.06

export type Track = { l: Float32Array; r: Float32Array }
/** One strand of the mix. `heard` keeps the notes already worked out, for every strand made with the same one. */
export type Bus = Track & { heard: Heard }
export type Heard = Map<string, Sound>
/** A sound at full gain; one that sits in the middle has the same samples on both sides. */
type Sound = { l: Float32Array | Float64Array; r: Float32Array | Float64Array }
export type Wave = 'sine' | 'saw' | 'square' | 'tri'
export type Note = { at: number; len: number; midi: number; wave: Wave; gain: number; pan?: number; attack?: number; release?: number; decay?: number; cutoff?: number; sweep?: number; detune?: number }
export type Hiss = { at: number; len: number; gain: number; pan?: number; high?: number; low?: number; decay?: number; isRising?: boolean }

export function bus(seconds: number, heard: Heard = new Map()): Bus {
  const count = Math.ceil(seconds * RATE)

  return { l: new Float32Array(count), r: new Float32Array(count), heard }
}

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

// Rounds a saw's or square's jump so it does not ring where the ear takes it for hiss.
function blep(phase: number, step: number): number {
  if (phase < step) {
    const x = phase / step

    return x + x - x * x - 1
  }
  if (phase > 1 - step) {
    const x = (phase - 1) / step

    return x * x + x + x + 1
  }

  return 0
}

function osc(wave: Wave, phase: number, step: number): number {
  if (wave === 'sine') return Math.sin(TAU * phase)
  if (wave === 'tri') return 1 - 4 * Math.abs(phase - 0.5)
  if (wave === 'saw') return 2 * phase - 1 - blep(phase, step)

  return (phase < 0.5 ? 1 : -1) + blep(phase, step) - blep((phase + 0.5) % 1, step)
}

const sides = (gain: number, pan = 0): { left: number; right: number } => ({ left: gain * Math.cos(((pan + 1) * Math.PI) / 4), right: gain * Math.sin(((pan + 1) * Math.PI) / 4) })

// The engine runs a mod about ten times slower than Bun does (`BUN_JSC_useJIT=0` comes close to it), so the loops here
// call as little as they can, and a sound the song repeats is worked out once.
function once(heard: Heard, key: string, make: () => Sound): Sound {
  const known = heard.get(key)
  if (known !== undefined) return known
  const made = make()
  heard.set(key, made)

  return made
}

function addTo(out: Track, sound: Sound, o: { at: number; left: number; right: number }): void {
  const { l, r } = out
  const { l: fromL, r: fromR } = sound
  const { left, right } = o
  const count = Math.min(l.length - o.at, fromL.length)
  for (let i = 0, to = o.at; i < count; i += 1, to += 1) {
    l[to] = (l[to] as number) + (fromL[i] as number) * left
    r[to] = (r[to] as number) + (fromR[i] as number) * right
  }
}

/** Notes that always sound together, laid in as one: `draw` plays them once, at full gain. */
export function together(out: Bus, o: { at: number; len: number; gain: number; key: string }, draw: (alone: Bus) => void): void {
  const sound = once(out.heard, o.key, () => {
    const alone = bus(o.len, out.heard)
    draw(alone)

    return { l: alone.l, r: alone.r }
  })
  addTo(out, sound, { at: Math.round(o.at * RATE), left: o.gain, right: o.gain })
}

type Shape = { attack: number; release: number }

// A note before its gain and its place between the ears. The filter opens slowly, so its setting is worked out once a
// block; so is whether the block is held, past the attack and before the release, where the note only falls.
function voice(n: Note, { attack, release }: Shape): Sound {
  const sound = new Float64Array(Math.round((n.len + release) * RATE))
  const { wave, len, cutoff } = n
  const isSaw = wave === 'saw'
  const isPair = n.detune !== undefined
  const step = hz(n.midi - (n.detune ?? 0) / 100) / RATE
  const step2 = hz(n.midi + (n.detune ?? 0) / 100) / RATE
  let phase = 0
  let phase2 = 0.37
  let low = 0
  let mix = 1
  const fall = n.decay === undefined ? 1 : Math.exp(-n.decay / RATE)
  let faded = 1
  for (let from = 0; from < sound.length; from += BLOCK) {
    const to = Math.min(sound.length, from + BLOCK)
    const isHeld = from / RATE >= attack && to / RATE <= len
    if (cutoff !== undefined) mix = 1 - Math.exp((-TAU * cutoff * (1 + (n.sweep ?? 0) * Math.exp((-from / RATE) * 14))) / RATE)
    for (let i = from; i < to; i += 1) {
      // A saw between its jumps is a straight line: most samples of most notes.
      let value = isSaw && phase >= step && phase <= 1 - step ? 2 * phase - 1 : osc(wave, phase, step)
      phase += step
      if (phase >= 1) phase -= 1
      if (isPair) {
        value += isSaw && phase2 >= step2 && phase2 <= 1 - step2 ? 2 * phase2 - 1 : osc(wave, phase2, step2)
        phase2 += step2
        if (phase2 >= 1) phase2 -= 1
      }
      low += (value - low) * mix
      sound[i] = isHeld ? low * faded : low * faded * edge(i / RATE, len, { attack, release })
      faded *= fall
    }
  }

  return { l: sound, r: sound }
}

const edge = (t: number, len: number, { attack, release }: Shape): number => Math.min(1, t / attack) * (t > len ? Math.max(0, 1 - (t - len) / release) : 1)

/** One note: an oscillator (two, a little apart, with `detune`) through a low-pass that opens on the attack with `sweep`. */
export function play(out: Bus, n: Note): void {
  const shape: Shape = { attack: n.attack ?? 0.004, release: n.release ?? RELEASE }
  const { left, right } = sides(n.detune === undefined ? n.gain : n.gain / 2, n.pan)
  const key = [n.wave, n.midi, n.len, shape.attack, shape.release, n.detune, n.decay, n.cutoff, n.sweep].join(' ')
  addTo(out, once(out.heard, key, () => voice(n, shape)), { at: Math.round(n.at * RATE), left, right })
}

/** Noise between `high` and `low`: hats, claps, crashes, and with `isRising` the swell before a page turns. */
export function hiss(out: Bus, n: Hiss): void {
  const { l, r } = out
  const isRising = n.isRising === true
  const start = Math.round(n.at * RATE)
  const count = Math.min(out.l.length - start, Math.round(n.len * RATE))
  const { left, right } = sides(n.gain, n.pan)
  const lowMix = 1 - Math.exp((-TAU * (n.low ?? 16_000)) / RATE)
  const highMix = 1 - Math.exp((-TAU * (n.high ?? 20)) / RATE)
  let seed = (start * 2_654_435_761) >>> 0 || 1
  let low = 0
  let under = 0
  const fall = Math.exp(-(n.decay ?? 0) / RATE)
  const closing = count * 0.95
  let faded = 1
  for (let i = 0; i < count; i += 1) {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    seed >>>= 0
    low += (seed / 2_147_483_648 - 1 - low) * lowMix
    under += (low - under) * highMix
    const env = isRising ? (i / count) ** 2 : i > closing ? faded * (1 - i / count) * 20 : faded
    faded *= fall
    const sample = (low - under) * env
    l[start + i] = (l[start + i] as number) + sample * left
    r[start + i] = (r[start + i] as number) + sample * right
  }
}

function thud(count: number): Sound {
  const sound = new Float64Array(count)
  let phase = 0
  for (let i = 0; i < count; i += 1) {
    const t = i / RATE
    phase += (46 + 120 * Math.exp(-t * 36)) / RATE
    sound[i] = Math.sin(TAU * phase) * Math.exp(-t * 9) * Math.min(1, (count - i) / 400)
  }

  return { l: sound, r: sound }
}

/** A kick: a sine that drops from a knock to a thud. One that the end cuts short fades out before it. */
export function kick(out: Bus, at: number, gain: number): void {
  const from = Math.round(at * RATE)
  const count = Math.max(0, Math.min(out.l.length - from, Math.round(0.34 * RATE)))
  addTo(out, once(out.heard, `kick ${count}`, () => thud(count)), { at: from, left: gain, right: gain })
}

// The echo crosses sides each time it comes back.
function echo(wet: Track): void {
  const gap = Math.round(ECHO_S * RATE)
  const { l, r } = wet
  const { length } = l
  for (let i = gap, from = 0; i < length; i += 1, from += 1) {
    l[i] = (l[i] as number) + (r[from] as number) * ECHO_BACK
    r[i] = (r[i] as number) + (l[from] as number) * ECHO_BACK
  }
}

// How far the music steps back for each kick, so the kick is felt and not just heard.
function ducking(length: number, kicks: readonly number[]): Float32Array {
  const gain = new Float32Array(length).fill(1)
  for (const at of kicks) {
    const start = Math.round(at * RATE)
    const count = Math.min(length - start, Math.round(0.4 * RATE))
    for (let i = 0; i < count; i += 1) gain[start + i] = Math.min(gain[start + i] as number, 1 - DUCK.depth * Math.exp((-i / RATE) * DUCK.fall))
  }

  return gain
}

export type Mix = { music: Track; wet: Track; drums: Track; kicks: readonly number[] }

/** The buses as one track: echo on the wet one, the music ducked under the kicks, loud but never clipped, faded at the end. */
export function mixdown(m: Mix): Track {
  echo(m.wet)
  const length = m.music.l.length
  const duck = ducking(length, m.kicks)
  const out: Track = { l: new Float32Array(length), r: new Float32Array(length) }
  let peak = 0
  for (const side of ['l', 'r'] as const) {
    const [music, wet, drums, mixed] = [m.music[side], m.wet[side], m.drums[side], out[side]]
    for (let i = 0; i < length; i += 1) {
      const sample = Math.tanh((((music[i] as number) + (wet[i] as number)) * (duck[i] as number) + (drums[i] as number)) * DRIVE)
      mixed[i] = sample
      if (sample > peak) peak = sample
      else if (-sample > peak) peak = -sample
    }
  }
  const fade = Math.round(FADE_S * RATE)
  const scale = CEILING / Math.max(peak, 1e-6)
  for (const side of ['l', 'r'] as const) {
    const mixed = out[side]
    for (let i = 0; i < length; i += 1) mixed[i] = (mixed[i] as number) * (length - i < fade ? (scale * (length - i)) / fade : scale)
  }

  return out
}

const CHUNK = 24_000

/** A 16-bit stereo WAV in base64: the engine writes text, and `base64 -d` turns it back. */
export function wavBase64(track: Track): string {
  const frames = track.l.length
  const bytes = new Uint8Array(44 + frames * 4)
  const view = new DataView(bytes.buffer)
  const tag = (at: number, text: string): void => [...text].forEach((char, index) => view.setUint8(at + index, char.charCodeAt(0)))
  tag(0, 'RIFF')
  view.setUint32(4, 36 + frames * 4, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, frames * 4, true)
  // A WAV's samples are little-endian, as is every processor Claude Code runs on.
  const samples = new Int16Array(bytes.buffer, 44)
  const { l, r } = track
  for (let i = 0; i < frames; i += 1) {
    samples[i * 2] = Math.round((l[i] as number) * 32_767)
    samples[i * 2 + 1] = Math.round((r[i] as number) * 32_767)
  }
  let text = ''
  for (let at = 0; at < bytes.length; at += CHUNK) text += btoa(String.fromCharCode.apply(null, bytes.subarray(at, at + CHUNK) as unknown as number[]))

  return text
}
