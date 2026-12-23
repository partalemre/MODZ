import type { Sky } from './sun'

// The light of the backdrop (backdrop-sky.ts): the sun as it stands, deep orange and wide in its glow near the hills
// and small and pale at noon, and the moon in the phase it has tonight, with its seas and the faint rest of its disc.
// Each is one still picture; only its glow breathes.

export const SUN = { day: '#F5C542', high: '#FFE39A', low: '#FF8A4B', moon: '#E8E6DA' }
/** The light's radius: the moon's, the sun's up in the sky, the sun's low over the hills. */
const R = { moon: 23, high: 21, low: 30 }
// The glow close round a light and its light in the air far about it, in its own radii.
const REACH = { glow: 4.2, air: 15, moonGlow: 3.4, moonAir: 11 }

const stop = (offset: number, color: string, alpha: number): string => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`
// A soft round glow of one colour, easing out so it has no rim. A gradient reads `currentColor` from itself, not from
// the shape it fills, so each glow names its own.
export const glowDef = (id: string, color: string, alpha = 0.4): string =>
  `<radialGradient id="${id}">${stop(0, color, alpha)}${stop(0.35, color, Number((alpha * 0.45).toFixed(3)))}${stop(0.7, color, Number((alpha * 0.12).toFixed(3)))}${stop(1, color, 0)}</radialGradient>`

/** The light's size and colour: the moon at night; the sun by how high it stands, pale at noon, orange at the hills. */
export const lookOf = (sky: Sky): readonly [r: number, color: string] => {
  if (sky.phase === 'night') return [R.moon, SUN.moon]
  if (sky.phase !== 'day') return [R.low, SUN.low]

  return Math.sin(Math.PI * sky.at) > 0.75 ? [R.high, SUN.high] : [R.high + 2, SUN.day]
}

const EIGHTHS = 8
/** The part of a disc of radius `r` about (0, 0) the sun lights at a phase of the moon in eighths, as path data: its
 *  right side while it grows (as from the northern half of the earth), its left as it wanes; '' at new moon. */
export function litPart(phase: number, r: number): string {
  if (phase === 0) return ''
  if (phase === EIGHTHS / 2) return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
  const isGrowing = phase < EIGHTHS / 2
  const turn = Math.cos((2 * Math.PI * phase) / EIGHTHS)
  // The edge between light and dark is half an ellipse: it bows into the lit side before the half moon, out of it after.
  const edge = Math.abs(turn * r).toFixed(1)
  const isCrescent = turn > 0

  return `M0 ${-r}A${r} ${r} 0 0 ${isGrowing ? 1 : 0} 0 ${r}A${edge} ${r} 0 0 ${isGrowing === isCrescent ? 0 : 1} 0 ${-r}z`
}

// The moon's seas, as [x, y, r] in shares of its radius.
const SEAS = [[-0.35, -0.32, 0.3], [0.1, -0.42, 0.2], [0.38, -0.12, 0.23], [-0.45, 0.16, 0.26], [0.05, 0.12, 0.13], [0.22, 0.52, 0.12]] as const
const FULL = 4

function moonSvg(phase: number, id: string): string {
  const lit = litPart(phase, R.moon)
  const seas = SEAS.map(([x, y, r]) => `<circle cx="${(x * R.moon).toFixed(1)}" cy="${(y * R.moon).toFixed(1)}" r="${(r * R.moon).toFixed(1)}"/>`).join('')
  // The moon's own dark side, lit by the earth, just stands off the sky.
  const dark = `<circle class="b-moon" r="${R.moon}" opacity=".13"/>`

  return lit === '' ? dark : `${dark}<clipPath id="${id}-lit"><path d="${lit}"/></clipPath><path class="b-sun b-moon" d="${lit}"/><g class="b-seas" clip-path="url(#${id}-lit)">${seas}</g>`
}

// How bright the moon's glow is: next to nothing when new, whole when full.
const shareOf = (phase: number): number => (1 - Math.cos((2 * Math.PI * phase) / EIGHTHS)) / 2

/** The sun or the moon in its glow with its middle at (0, 0); `id` leads its glows' names, the near one breathes. */
export function lightAt(sky: Sky, id: string): string {
  const [r, color] = lookOf(sky)
  const isNight = sky.phase === 'night'
  const phase = sky.moon ?? FULL
  const share = isNight ? 0.25 + 0.75 * shareOf(phase) : 1
  const glow = (part: 'air' | 'near', reach: number, alpha: number): string =>
    `${glowDef(`${id}-${part}`, color, Number((alpha * share).toFixed(3)))}<circle${part === 'near' ? ' class="b-glow"' : ''} r="${Math.round(reach * r)}" fill="url(#${id}-${part})"/>`
  if (isNight) return `${glow('air', REACH.moonAir, 0.22)}${glow('near', REACH.moonGlow, 0.4)}${moonSvg(phase, id)}`
  // The disc is brightest in its middle, paler the higher it stands, and soft at its rim.
  const hot = sky.phase === 'day' ? '#FFF3CF' : '#FFC27A'
  const disc = `<radialGradient id="${id}-disc">${stop(0, hot, 1)}${stop(0.4, hot, 1)}${stop(0.9, color, 1)}${stop(1, color, 0)}</radialGradient><circle class="b-sun" r="${r}" fill="url(#${id}-disc)"/>`

  return `${glow('air', REACH.air, sky.phase === 'day' ? 0.3 : 0.5)}${glow('near', REACH.glow, 0.55)}${disc}`
}

export const lightCss = '.b-seas{fill:#5C6285;opacity:.38}'
