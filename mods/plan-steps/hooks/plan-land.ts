import { crab } from './creatures/crabs'
import type { Dress } from './plan-crew'

// The Plan page's small world, in the strip's visual language: rolling ground, faint hills and pines behind it, and
// the session's pixel crab. Cut down from savvy-progress hooks/strip-land.ts (groundY, curve, pines). No sky, sun or
// weather: the page sits on the app's own panel colour. Everything is placed by its x alone, so one width always
// draws one land.

export const LAND = { h: 92, base: 66, fadeEnd: 4 } as const
const STEP = 8

/** The ground's height at `x`: two slow waves, a few pixels up and down (strip-land.ts). */
export const groundY = (x: number): number => LAND.base + 3.4 * Math.sin(x / 61 + 1.3) + 1.8 * Math.sin(x / 23 + 0.4)
const hillY = (x: number): number => LAND.base - 13 + 6 * Math.sin(x / 97 + 0.2) + 3 * Math.sin(x / 41 + 2)
const farY = (x: number): number => LAND.base - 25 + 8 * Math.sin(x / 151 + 2.4) + 3 * Math.sin(x / 67 + 0.9)

const curve = (y: (x: number) => number, from: number, to: number, lift = 0): string => {
  const xs = Array.from({ length: Math.max(1, Math.ceil((to - from) / STEP)) + 1 }, (_, i) => Math.min(to, from + i * STEP))

  return xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(y(x) + lift).toFixed(1)}`).join('')
}

/** The ground's line from `from` to `to`, `lift` px under the surface: the plan's path runs along it. */
export const groundLine = (from: number, to: number, lift: number): string => curve(groundY, from, to, lift)

// A steady number in [0, 1) for a place: the same land at every draw.
const rnd = (i: number, salt: number): number => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453

  return v - Math.floor(v)
}

const px = (cls: string, box: readonly [number, number, number, number]): string => `<rect class="${cls}" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/>`

const PINE = [[-1, -2, 2, 2], [-4, -5, 8, 3], [-3, -8, 6, 3], [-2, -11, 4, 3], [-1, -13, 2, 2]] as const
const PINE_STEP = 52

const pines = (width: number): string => {
  let out = ''
  for (let i = 0; 24 + i * PINE_STEP < width - 12; i += 1) {
    if (rnd(i, 7) < 0.45) continue
    const x = 24 + i * PINE_STEP + rnd(i, 8) * 24
    const size = 0.7 + rnd(i, 9) * 0.45
    out += `<g transform="translate(${x.toFixed(1)},${(hillY(x) + 1).toFixed(1)}) scale(${size.toFixed(2)})" shape-rendering="crispEdges">${PINE.map(box => px('pine', box)).join('')}</g>`
  }

  return out
}

// Light and dark come from the panel the page sits on, as the rest of plan-steps' drawings (ui/theme.ts).
export const LAND_CSS = '.hill{fill:var(--lo);opacity:.07}.hill2{fill:var(--lo);opacity:.11}.pine{fill:var(--lo);opacity:.22}'
  + '.sg{stop-color:var(--track)}.turf{stroke:var(--line2)}'

/** The world behind the path at `width`: hills, pines and the ground fading into the panel. */
export function landSvg(width: number): string {
  const under = (y: (x: number) => number): string => `${curve(y, 0, width)}L${width} ${LAND.h}L0 ${LAND.h}Z`
  const fade = `<linearGradient id="sof" gradientUnits="userSpaceOnUse" x1="0" y1="${LAND.base - 4}" x2="0" y2="${LAND.h - LAND.fadeEnd}"><stop class="sg" offset="0"/><stop class="sg" offset="1" stop-opacity="0"/></linearGradient>`
  // The hills fade out towards both ends, so the land has no hard edge against the panel.
  const sides = `<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="edges"><rect width="${width}" height="${LAND.h}" fill="url(#edge)"/></mask>`
  const back = `<g mask="url(#edges)"><path class="hill" d="${under(farY)}"/><path class="hill2" d="${under(hillY)}"/>${pines(width)}<path d="${under(groundY)}" fill="url(#sof)"/><path class="turf" d="${curve(groundY, 0, width)}" fill="none" stroke-width="1.2" stroke-linecap="round"/></g>`

  return `<defs>${fade}${sides}</defs>${back}`
}

// The crab is savvy-progress' own drawing (creatures/crabs.ts, a copy kept by bin/creature-sync): the same creature
// in the same outfit as in the scene above the prompt. Its legs are their own groups (`la`, `lb`), so the page steps
// them itself.
export const CRAB_GRID = { w: 30, feet: 26 } as const
export type CrabFace = 'awake' | 'happy'

/** A crab with its feet at (0, 0), facing right, dressed as `dress` says. */
export const crabSvg = (dress: Dress, face: CrabFace = 'awake'): string =>
  crab(0, -CRAB_GRID.feet, { ...dress, scale: 1, ...(face === 'happy' ? { mood: 'happy' as const } : {}) })
