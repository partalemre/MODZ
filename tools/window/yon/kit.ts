// Shared by the three looks drawn for the owner to choose from: colours written as the eye sees them, a seeded number,
// a small grid to paint sprites on, and paths made of it.
export type Phase = 'day' | 'dusk' | 'night' | 'dawn'
export type Spot = { x: number; lift: number; w: number; h: number; c: string }
export type Stage = { wide: number; clear: (x: number, half: number) => boolean; t: number; phase: Phase; isDark: boolean }
export type Look = {
  name: string
  /** Smooths the crabs' pixels, for a look that is not made of pixels. */
  isSmooth: boolean
  svg: (phase: Phase, seconds: number) => string
  foot: (stage: Stage) => Spot[]
}

export const PAGE = '#14131a'
export const GLASS = 0.5
const rgb = (hex: string): number[] => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16))
const hex = (v: readonly number[]): string => `#${v.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('')}`
/** The colour to draw under the glass for `seen` to reach the eye. */
export const raw = (seen: string): string => hex(rgb(seen).map((v, i) => (v - (rgb(PAGE)[i] ?? 0) * GLASS) / (1 - GLASS)))
export const mix = (a: string, b: string, share: number): string => hex(rgb(a).map((v, i) => v + ((rgb(b)[i] ?? 0) - v) * share))
// How bright a colour may reach the eye, so that words stay easy to read over it: full words keep 4.5:1 over the
// brightest spot, dim ones 3:1 over all that is wide. Past a dark knee the light is laid on thinner, its hue kept.
const KNEE = { at: 0.04, over: 0.3 }
const lin = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
const gam = (v: number): number => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
export const luma = (colour: string): number => { const [r = 0, g = 0, b = 0] = rgb(colour).map(lin); return r * 0.2126 + g * 0.7152 + b * 0.0722 }
export function calm(colour: string): string {
  const light = luma(colour)
  if (light <= KNEE.at) return colour
  const share = (KNEE.at + (light - KNEE.at) * KNEE.over) / light

  return hex(rgb(colour).map(v => gam(lin(v) * share)))
}
// Small lights are left as bright as they were drawn.
const LIGHTS = new Set(['sun', 'lamp'])
/** Every colour of a palette made calm. */
export const calmed = <T>(inks: T): T => (typeof inks === 'string' ? calm(inks) : Array.isArray(inks) ? inks.map(calmed) : Object.fromEntries(Object.entries(inks as object).map(([key, value]) => [key, LIGHTS.has(key) ? value : calmed(value)]))) as T
export const rnd = (i: number, salt: number): number => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453

  return v - Math.floor(v)
}
export const n1 = (v: number): string => String(Math.round(v * 10) / 10)
/** A layer whose origin is the window's bottom left corner; y goes down, so the land is at negative y. */
export const foot = (inner: string): string => `<svg x="0" y="100%" width="100%" height="1" overflow="visible">${inner}</svg>`
export const WIDE = 2600
export const under = (y: (x: number) => number, step = 20, floor = 0): string => {
  let d = `M0 ${-floor}`
  for (let x = 0; x <= WIDE; x += step) d += `L${x} ${n1(-y(x))}`

  return `${d}L${WIDE} ${-floor}Z`
}
export const stops = (list: readonly (readonly [number, string, number?])[]): string => list.map(([at, c, a]) => `<stop offset="${at}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
export const vertical = (id: string, list: readonly (readonly [number, string, number?])[]): string => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`
export const round = (id: string, list: readonly (readonly [number, string, number?])[]): string => `<radialGradient id="${id}">${stops(list)}</radialGradient>`

/** A grid of colours to paint on, for sprites of either scale. */
export class Paint {
  cells: (string | undefined)[][]
  readonly w: number
  readonly h: number
  /** `k`: the units of the drawing one pixel of the grid takes. */
  constructor(wide: number, tall: number, readonly k = 1) {
    this.w = Math.ceil(wide / k)
    this.h = Math.ceil(tall / k)
    this.cells = Array.from({ length: this.h }, () => Array.from({ length: this.w }, () => undefined))
  }
  dot(x: number, y: number, c: string | undefined): this {
    const row = this.cells[Math.floor(y)]
    if (row !== undefined && x >= 0 && x < this.w) row[Math.floor(x)] = c

    return this
  }
  fill(is: (x: number, y: number) => boolean, c: string | undefined | ((x: number, y: number) => string | undefined)): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (is((x + 0.5) * this.k, (y + 0.5) * this.k)) this.dot(x, y, typeof c === "function" ? (c(x * this.k, y * this.k) ?? this.cells[y]?.[x]) : c)

    return this
  }
  oval(cx: number, cy: number, rx: number, ry: number, c: string | ((x: number, y: number) => string | undefined)): this {
    return this.fill((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c)
  }
  poly(points: readonly (readonly [number, number])[], c: string): this {
    return this.fill((x, y) => {
      let isIn = false
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length] ?? [0, 0]
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) isIn = !isIn
      })

      return isIn
    }, c)
  }
  line(ax: number, ay: number, bx: number, by: number, half: number, c: string): this {
    const long = (bx - ax) ** 2 + (by - ay) ** 2

    return this.fill((x, y) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (long || 1)))

      return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= half
    }, c)
  }
  /** One path per colour, each pixel `px` wide, the grid's foot middle at (0, 0). */
  paths(px: number): string {
    const by = new Map<string, { d: string; x: number; y: number }>()
    this.cells.forEach((row, y) => {
      for (let x = 0; x < this.w; ) {
        const c = row[x]
        let to = x + 1
        while (to < this.w && row[to] === c) to += 1
        if (c !== undefined) {
          // One thick stroke a run: a third of what a closed box takes to write.
          const [X, Y] = [x - Math.floor(this.w / 2), y - this.h]
          const last = by.get(c) ?? { d: 'M0 0', x: 0, y: 0 }
          by.set(c, { d: `${last.d}m${X - last.x}${Y - last.y < 0 ? '' : ' '}${Y - last.y}h${to - x}`, x: X + to - x, y: Y })
        }
        x = to
      }
    })

    return `<g transform="scale(${px}) translate(0 .5)" fill="none">${[...by].map(([c, { d }]) => `<path stroke="${c}" d="${d}"/>`).join('')}</g>`
  }
}
/** Birds: a loose flock of strokes, wings up in one drawing and down in the other. */
const FLOCK = [[0, 0, 1], [-24, 11, 0.9], [-30, -9, 0.85], [-52, 20, 0.8], [-60, -2, 0.75], [-84, 9, 0.7]] as const
const wings = (up: number): string => FLOCK.map(([x, y, s]) => `M${n1(x - 8 * s)} ${n1(y - up * s)}Q${n1(x - 3 * s)} ${n1(y - 1.5 - up * 0.4)} ${x} ${y}Q${n1(x + 3 * s)} ${n1(y - 1.5 - up * 0.4)} ${n1(x + 8 * s)} ${n1(y - up * s)}`).join('')
export const flock = (c: string, name: string): string => `<g class="${name}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"><path class="flapa" d="${wings(6)}"/><path class="flapb" d="${wings(-2)}"/></g>`
export const flapCss = `.flapa{animation:flap .7s steps(1,end) infinite}.flapb{opacity:0;animation:flap .7s steps(1,end) -.35s infinite}@keyframes flap{0%{opacity:1}50%{opacity:0}}`
/** A slide of `by` px in `seconds`, moved about `rate` times a second and no oftener. */
export const slide = (name: string, by: number, seconds: number, rate: number, late = 0): string => `.${name}{animation:${name} ${seconds}s steps(${Math.max(1, Math.round(seconds * rate))},end) ${-late}s infinite}@keyframes ${name}{to{transform:translateX(${by}px)}}`
