import { hexOf, rgbOf } from './sky-palette'

// A colour by how light it is, how much colour it has and its hue (OKLCH), so each can be moved alone.

export const DEGREES = 180 / Math.PI
export const TURN = 360
export type Lch = { l: number; c: number; h: number }

// sRGB to OKLab (Björn Ottosson's matrices) and back.
const M1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]]
const M2 = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]]
const I1 = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]]
const I2 = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]]
const times = (m: number[][], v: readonly number[]): number[] => m.map(row => row.reduce((sum, k, i) => sum + k * (v[i] ?? 0), 0))
const SRGB = { knee: 0.04045, low: 12.92, offset: 0.055, scale: 1.055, power: 2.4, lin: 0.0031308 }
const toLinear = (v: number): number => (v <= SRGB.knee ? v / SRGB.low : ((v + SRGB.offset) / SRGB.scale) ** SRGB.power)
const fromLinear = (v: number): number => (v <= SRGB.lin ? v * SRGB.low : SRGB.scale * v ** (1 / SRGB.power) - SRGB.offset)
const MAX = 255

export function lchOf(hex: string): Lch {
  const [l = 0, a = 0, b = 0] = times(M2, times(M1, rgbOf(hex).map(v => toLinear(v / MAX))).map(Math.cbrt))

  return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * DEGREES + TURN) % TURN }
}

export const hexOfLch = ({ l, c, h }: Lch): string => hexOf(times(I2, times(I1, [l, c * Math.cos(h / DEGREES), c * Math.sin(h / DEGREES)]).map(v => v ** 3)).map(v => fromLinear(v) * MAX))
