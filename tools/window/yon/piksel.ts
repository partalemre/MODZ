// "Piksel vadi": the sky and the land out of the same pixels the crabs are made of. Bands of colour that run into each
// other dot by dot, mountains with a lit and a shaded side, a lake with a fall behind it, a village and a mill.
import { boxes } from './boxes'
import { calmed, foot, mix, Paint, raw, rnd, WIDE } from './kit'
import type { Look, Phase, Spot, Stage } from './kit'

const PX = 4
type Ink = {
  sky: string[]; sun: string; glow: string; lit: string; cloud: string; belly: string
  peak: [lit: string, mid: string, shade: string, snow: string, snowShade: string]; hill: [string, string, string]; wood: [string, string, string]; near: [string, string, string]
  lake: [string, string, string]; glint: string; house: string; roof: string; grass: [string, string, string, string]
}
const INK: Record<Phase, Ink> = calmed<Record<Phase, Ink>>({
  day: { sky: ['#10408c', '#144f9a', '#1a5f9f', '#236d9c', '#2f7893'], sun: '#8d7230', glow: '#68857c', lit: '#7a8cb0', cloud: '#6a87a8', belly: '#456c9c', peak: ['#5a7096', '#455f8c', '#34507e', '#7c8690', '#587098'], hill: ['#33765a', '#2a6852', '#22594c'], wood: ['#2c7044', '#22603e', '#1a4e38'], near: ['#3c7a3a', '#2e6a36', '#23562f'], lake: ['#1a6a94', '#2680a0', '#155a86'], glint: '#82969a', house: '#8a8272', roof: '#8a4434', grass: ['#56903e', '#3c7a3a', '#2c6434', '#22502c'] },
  dusk: { sky: ['#2a1c68', '#4a2472', '#742c68', '#86344a', '#8a4a2c'], sun: '#8d5632', glow: '#8d5028', lit: '#9a5a50', cloud: '#7c3c60', belly: '#4e2a6a', peak: ['#8a4a54', '#643266', '#46285e', '#8d6e62', '#6c4074'], hill: ['#54305e', '#442856', '#36224c'], wood: ['#4a2c50', '#382446', '#2a1c3c'], near: ['#4c3446', '#3a2a40', '#2a2036'], lake: ['#743458', '#8a4a4a', '#54285c'], glint: '#8d7454', house: '#604a5a', roof: '#54283c', grass: ['#6a5040', '#4c3c42', '#382e3a', '#2a2432'] },
  night: { sky: ['#0a0f30', '#0e1740', '#142250', '#1a2e5e', '#223c68'], sun: '#8a8a84', glow: '#304a80', lit: '#4c5e90', cloud: '#2e3e70', belly: '#1c2852', peak: ['#34487c', '#22356a', '#182754', '#5a6c94', '#34487a'], hill: ['#17324e', '#122a46', '#0e223c'], wood: ['#123442', '#0e2a3a', '#0b2130'], near: ['#163a3c', '#112e34', '#0d242c'], lake: ['#16305e', '#24487a', '#102450'], glint: '#7c889a', house: '#343c5c', roof: '#2a2644', grass: ['#22504a', '#183e40', '#123236', '#0e262c'] },
  dawn: { sky: ['#22407e', '#3e508c', '#62588a', '#845e74', '#8c6c5a'], sun: '#8d6c4c', glow: '#8a6c5c', lit: '#8d7a7a', cloud: '#705e88', belly: '#4a4a80', peak: ['#7c6684', '#5a5682', '#424a78', '#8c8084', '#6c6890'], hill: ['#3c5e62', '#32525c', '#284652'], wood: ['#305a50', '#264c48', '#1e3e40'], near: ['#3e6444', '#30543e', '#264434'], lake: ['#4e5c84', '#7a6878', '#3c4e7c'], glint: '#8c7c70', house: '#74686c', roof: '#743c40', grass: ['#547c4a', '#3e6844', '#2e543c', '#244432'] },
})
const LAKE = { top: 252, foot: 176 }
const LIGHT: Record<Phase, { x: number; up?: number; top?: number; r: number }> = { day: { x: 520, top: 116, r: 9 }, dusk: { x: 560, up: 372, r: 12 }, dawn: { x: 400, up: 380, r: 10 }, night: { x: 548, top: 128, r: 8 } }
const on = (v: number): number => Math.round(v / PX) * PX

// Two colours meet over four rows of tiles, each with more of the lower one (Bayer's order).
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const DITHERS = [3, 7, 11, 14]
function bands(ink: Ink, tall: number, top: number): string {
  const each = on(tall / ink.sky.length)
  const defs = ink.sky.slice(1).flatMap((c, i) => DITHERS.map((most, k) => `<pattern id="p-d${i}${k}" width="${4 * PX}" height="${4 * PX}" patternUnits="userSpaceOnUse"><path fill="${raw(c)}" d="${BAYER.map((n, j) => (n < most ? `M${(j % 4) * PX} ${Math.floor(j / 4) * PX}h${PX}v${PX}h-${PX}z` : '')).join('')}"/></pattern>`)).join('')
  const rows = ink.sky.map((c, i) => `<rect y="${top + i * each}" width="100%" height="${i === ink.sky.length - 1 ? 900 : each}" fill="${raw(c)}"/>`).join('')
  const meets = ink.sky.slice(1).map((_, i) => DITHERS.map((__, k) => `<rect y="${top + (i + 1) * each - (4 - k) * 4 * PX}" width="100%" height="${4 * PX}" fill="url(#p-d${i}${k})"/>`).join('')).join('')

  return `${defs}<rect y="-1500" width="100%" height="${1500 + top}" fill="${raw(ink.sky[0] ?? '')}"/>${rows}${meets}`
}

function cloud(wide: number, tall: number, seed: number, ink: Pick<Ink, 'lit' | 'cloud' | 'belly'>): string {
  const p = new Paint(wide + 4, tall + 4)
  const count = Math.round(wide / 4)
  const crown = 0.34 + rnd(seed, 1) * 0.32
  const swell = (t: number): number => Math.exp(-(((t - crown) / 0.23) ** 2)) + 0.45 * Math.exp(-(((t - crown - 0.34) / 0.13) ** 2)) + 0.3 * Math.exp(-(((t - crown + 0.3) / 0.11) ** 2))
  const heap = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const r = tall * (0.15 + 0.15 * swell(t)) * (0.75 + rnd(seed + i, 2) * 0.6)

    return { x: 2 + r + t * (wide - r * 2), y: tall + 2 - r * 0.7 - tall * 0.42 * swell(t) * (0.7 + 0.3 * rnd(seed + i, 3)), r }
  })
  // Under each disc the cloud goes down to its flat foot.
  const inside = (grow: number, dx: number, dy: number) => (x: number, y: number) => y < tall + 2 && heap.some(h => (y > h.y + dy ? Math.abs(x - h.x - dx) < h.r * grow && y < tall + 2 + dy * 2.2 : Math.hypot(x - h.x - dx, y - h.y - dy) < h.r * grow))
  p.fill(inside(1, 0, 0), raw(ink.belly)).fill(inside(0.9, -0.5, -1), raw(ink.cloud)).fill(inside(0.78, -0.9, -2.2), raw(ink.lit))
  // The lit part breaks up into dots where it turns from the light.
  p.fill((x, y) => inside(0.9, -0.7, -1.5)(x, y) && !inside(0.78, -0.9, -2.2)(x, y) && (Math.floor(x) + Math.floor(y)) % 2 === 0 && y > tall * 0.35, raw(ink.lit))

  return p.paths(PX)
}
const CLOUDS = [[150, 236, 44, 15, 0], [700, 292, 30, 10, 0], [1120, 250, 46, 15, 0], [1470, 304, 30, 10, 0], [300, 172, 62, 22, 1], [1000, 148, 84, 29, 1], [1400, 196, 58, 20, 1]] as const
const PACE = [760, 380]

// A ridge as steps of whole pixels, `d` from the ground up; `h` its height at each column.
const ridge = (h: readonly number[], step = PX): string => `M0 0${h.map((v, i) => (i > 0 && h[i - 1] === v ? `h${step}` : `V${-v}h${step}`)).join('')}V0z`.replace(/(h4)+/g, run => `h${(run.length / 2) * step}`)
const noise = (x: number, seed: number): number => { const i = Math.floor(x); const t = x - i; const s = t * t * (3 - 2 * t); return rnd(i, seed) * (1 - s) + rnd(i + 1, seed) * s }
const rough = (x: number, seed: number): number => noise(x, seed) * 0.55 + noise(x * 2.1, seed + 1) * 0.28 + noise(x * 4.3, seed + 2) * 0.17

// Snowy mountains: each column of a peak is lit left of its ridge line and shaded right of it, the line itself jagged.
const PEAKS = [[-90, 150, 440], [150, 196, 540], [500, 118, 360], [690, 158, 470], [980, 140, 420], [1210, 222, 620], [1560, 170, 470]] as const
function peaks(ink: Ink): string {
  const p = new Paint(WIDE / 1.4 / PX, 70)
  const base = 300
  const [lit, mid, shade, snow, snowShade] = ink.peak.map(raw)
  for (const [k, [x, tall, wide]] of PEAKS.entries()) {
    const at = (X: number): number => (tall / PX) * (1 - Math.abs(X * PX - x - wide / 2) / (wide / 2)) + (rough((X * PX) / 46, 40 + k) - 0.5) * 9
    p.fill((X, Y) => 70 - Y < at(X) - 0, (X, Y) => {
      const up = 70 - Y
      const spine = (x + wide / 2) / PX + (rough(Y / 5, 50 + k) - 0.5) * 13 + (70 - up) * 0.04
      const isLit = X < spine
      const isSnow = up > (tall / PX) * 0.62 + (rough(X / 3.2, 60 + k) - 0.5) * 15
      if (isSnow) return isLit ? snow : snowShade
      const ribs = noise(X / 5.5 + Math.sin(Y / 6) * 0.5, 70 + k) * 0.6 + noise(Y / 9 + X / 14, 75 + k) * 0.4

      return isLit ? (ribs > 0.55 ? lit : mid) : ribs > 0.66 ? mid : shade
    })
  }

  return `<g transform="translate(${Math.floor(p.w / 2) * PX - 80},${-base + 24})">${p.paths(PX)}</g>`
}
const cols = Math.ceil(1900 / PX)
const heights = (y: (x: number) => number): number[] => Array.from({ length: cols }, (_, i) => on(y(i * PX)))
// A wood seen from afar: the ridge with a pine's tip on every few columns.
const woods = (y: (x: number) => number, seed: number, tall: number): number[] => {
  const out = heights(y)
  for (let i = 1, k = 0; i < cols - 4; k++, i += 3 + Math.floor(rnd(k, seed) * 3)) {
    const h = 2 + Math.floor(rnd(k, seed + 1) * tall)
    const half = Math.ceil(h / 2.4)
    for (let dx = -half; dx <= half; dx++) { const at = i + dx; if (at >= 0 && at < cols) out[at] = Math.max(out[at] ?? 0, on(y(i * PX)) + PX * Math.max(0, Math.round(h * (1 - Math.abs(dx) / (half + 0.5))) - (dx % 2 === 0 ? 0 : 1))) }
  }

  return out
}
const pine = (tall: number, c: readonly [string, string, string], trunk: string): string => {
  const p = new Paint(tall, tall + 2)
  const mid = tall / 2
  p.fill((x, y) => Math.abs(x - mid) < 1 && y > tall - 3, raw(trunk))
  p.fill((x, y) => { const tier = y % (tall / 4); return y < tall - 1 && Math.abs(x - mid) < (y / tall) * mid * 0.62 + (tier / (tall / 4)) * 1.7 + 0.35 }, (x, y) => raw(x < mid - 0.8 && (x + y) % 3 !== 0 ? c[0] : x > mid + y * 0.13 ? c[2] : c[1]))

  return p.paths(PX)
}

function svg(phase: Phase, seconds: number): string {
  const ink = INK[phase]
  const at = LIGHT[phase]
  const isNight = phase === 'night'
  const isDim = isNight || phase === 'dusk'
  const warm = raw('#8d7a42')
  const far = { lit: mix(ink.lit, ink.sky[3] ?? '', 0.45), cloud: mix(ink.cloud, ink.sky[3] ?? '', 0.45), belly: mix(ink.belly, ink.sky[3] ?? '', 0.45) }
  const cloudy = [0, 1].map(depth => {
    const own = CLOUDS.filter(one => one[4] === depth).map(([x, y, w, h]) => `<g transform="translate(${on(x)},${on(y)})">${cloud(w, h, x, depth === 0 ? far : ink)}</g>`).join('')

    return `<g class="p-c${depth}"><g id="p-k${depth}">${own}</g><use href="#p-k${depth}" x="-1720"/></g>`
  })
  const disc = (() => {
    const p = new Paint(at.r * 2 + 1, at.r * 2 + 1)
    p.oval(at.r + 0.5, at.r + 0.5, at.r + 0.3, at.r + 0.3, raw(ink.sun))
    if (isNight) p.oval(at.r - 2, at.r - 1.4, 1.8, 1.8, raw('#6c6e78')).oval(at.r + 3.4, at.r + 3, 2.6, 2.6, raw('#6c6e78')).oval(at.r + 2.6, at.r - 4, 1.2, 1.2, raw('#6c6e78')).fill((x, y) => Math.hypot(x - at.r - 0.5, y - at.r - 0.5) < at.r + 0.3 && x + y > at.r * 3.1, raw('#767880'))
    const ring = (r: number, every: number): string => { const q = new Paint(r * 2 + 1, r * 2 + 1); q.fill((x, y) => { const d = Math.hypot(x - r - 0.5, y - r - 0.5); return d < r && d > at.r + 0.6 && BAYER[(Math.floor(x) % 4) + 4 * (Math.floor(y) % 4)]! < every * (1.6 - d / r) }, raw(ink.glow)); return `<g transform="translate(0,${(r - at.r) * PX})">${q.paths(PX)}</g>` }

    return `<g class="p-glow" opacity=".4">${ring(at.r * 4, 6)}</g><g opacity=".45">${ring(Math.round(at.r * 2), 13)}</g>${p.paths(PX)}`
  })()
  const light = at.top === undefined ? foot(`<g transform="translate(${on(at.x)},${-on(at.up ?? 0)})">${disc}</g>`) : `<g transform="translate(${on(at.x)},${on(at.top) + at.r * PX})">${disc}</g>`
  const star = (kind: number): string => Array.from({ length: 84 }, (_, i) => i).filter(i => i % 3 === kind).map(i => `M${on(rnd(i, 3) * 1700)} ${on(rnd(i, 4) * 400)}h${PX}v${PX}h-${PX}z`).join('')
  const plus = [[240, 84], [820, 60], [1204, 108], [1480, 64], [940, 230]].map(([x = 0, y = 0]) => `M${x} ${y}h4v4h-4zM${x - 4} ${y + 4}h12v4h-12zM${x} ${y + 8}h4v4h-4z`).join('')
  const stars = isNight ? `<g fill="#cfd6ff"><path opacity=".5" d="${star(0)}"/><path class="p-tw" opacity=".9" d="${star(1)}"/><path class="p-tw" style="animation-delay:-2.1s" d="${star(2)}"/><path class="p-tw" style="animation-delay:-3.3s" d="${plus}"/><path class="p-met" d="M980 96h4v4h-4zM984 92h4v4h-4zM988 88h8v4h-8zM996 84h12v4h-12z"/></g>` : ''

  const hillY = (x: number): number => 268 + 40 * (rough(x / 260, 80) - 0.4) + 34 * Math.exp(-(((x - 1330) / 210) ** 2)) + 20 * Math.exp(-(((x - 120) / 200) ** 2))
  const hill2Y = (x: number): number => 242 + 46 * (rough(x / 190, 83) - 0.5) + 30 * Math.exp(-(((x - 1540) / 160) ** 2)) + 34 * Math.exp(-(((x - 230) / 170) ** 2)) - 30 * Math.exp(-(((x - 760) / 320) ** 2))
  const hills = `<rect y="-284" width="100%" height="60" fill="${raw(ink.hill[0])}"/><path fill="${raw(ink.hill[0])}" d="${ridge(heights(hillY))}"/><path fill="${raw(ink.hill[1])}" d="${ridge(woods(x => hillY(x) - 18, 90, 4))}"/>`
  const wood = `<path fill="${raw(ink.wood[0])}" d="${ridge(heights(hill2Y))}"/><path fill="${raw(ink.wood[1])}" d="${ridge(woods(x => hill2Y(x) - 22, 94, 6))}"/>`
  // Houses and the mill on the right shoulder of the first hills.
  const house = (x: number, wide: number, tall: number, lit: number): string => {
    const p = new Paint(wide + 4, tall + wide / 2 + 2)
    const roof = Math.ceil(wide / 2)
    p.fill((X, Y) => Y > roof && X > 2 && X < wide + 2, raw(ink.house)).fill((X, Y) => Y > roof && X > wide / 2 + 3 && X < wide + 2, raw(mix(ink.house, ink.hill[2], 0.35))).fill((X, Y) => Y <= roof + 1 && Math.abs(X - wide / 2 - 2) < Y + 0.6, raw(ink.roof))
    for (let k = 0; k < lit; k++) p.fill((X, Y) => X > 3 + k * 3 && X < 5 + k * 3 && Y > roof + 2 && Y < roof + 4, isDim ? warm : raw(mix(ink.house, '#1a2238', 0.6)))

    return `<g transform="translate(${on(x)},${-on(hillY(x)) + PX * 2})">${p.paths(PX)}</g>`
  }
  const village = [[1230, 7, 4, 2], [1268, 9, 5, 2], [1316, 7, 4, 1], [1392, 8, 5, 2], [1428, 6, 4, 1], [92, 7, 4, 2], [126, 6, 4, 1]].map(([x = 0, w = 0, h = 0, l = 0]) => house(x, w, h, l)).join('')
  const smoke = `<g class="p-smoke" fill="${raw(mix(ink.cloud, ink.hill[0], 0.2))}"><path d="M1276 ${-on(hillY(1268)) - 44}h8v8h-8zM1284 ${-on(hillY(1268)) - 60}h8v8h-8zM1288 ${-on(hillY(1268)) - 80}h12v8h-12z"/></g>`
  const mx = 1356
  const my = on(hillY(mx))
  const tower = new Paint(11, 15)
  tower.fill((x, y) => y > 3 && Math.abs(x - 5.5) < 2 + y * 0.13, raw(ink.house)).fill((x, y) => y > 3 && x > 6 && Math.abs(x - 5.5) < 2 + y * 0.13, raw(mix(ink.house, ink.hill[2], 0.4))).fill((x, y) => y <= 4 && Math.abs(x - 5.5) < y * 0.8 + 0.6, raw(ink.roof)).fill((x, y) => x > 5 && x < 6 && y > 7 && y < 9, isDim ? warm : raw(ink.roof))
  const sail = (turn: number): string => { const p = new Paint(23, 23); for (let k = 0; k < 4; k++) { const a = turn + (k * Math.PI) / 2; p.line(11.5, 11.5, 11.5 + Math.cos(a) * 10, 11.5 + Math.sin(a) * 10, 0.5, raw(ink.lit)).line(11.5 + Math.cos(a) * 4 - Math.sin(a) * 1.3, 11.5 + Math.sin(a) * 4 + Math.cos(a) * 1.3, 11.5 + Math.cos(a) * 10 - Math.sin(a) * 1.3, 11.5 + Math.sin(a) * 10 + Math.cos(a) * 1.3, 0.7, raw(ink.cloud)) } return p.paths(PX) }
  const mill = `<g transform="translate(${mx},${-my + 8})">${tower.paths(PX)}<g transform="translate(0,${-10})">${[0, 1, 2, 3].map(k => `<g class="p-sail" style="animation-delay:-${(4 - k) * 0.45}s"><g>${sail((k * Math.PI) / 8 + 0.2)}</g></g>`).join('')}</g></g>`
  // The lake, its far shore's mirror, the fall that feeds it and the light on it.
  const W = '100%'
  const mirror = heights(hill2Y).map(h => on(Math.max(0, (h - LAKE.top) * 0.9 + 22)))
  const lake = `<rect y="${-LAKE.top}" width="${W}" height="${LAKE.top}" fill="${raw(ink.lake[0])}"/><path transform="translate(0,${-LAKE.top}) scale(1,-1)" fill="${raw(mix(ink.wood[1], ink.lake[0], 0.45))}" d="${ridge(mirror)}"/><rect y="${-LAKE.top}" width="${W}" height="${PX}" fill="${raw(ink.lake[2])}"/>`
  const ripple = [0, 1, 2].map(lot => `<path class="p-rip" style="animation-delay:-${lot * 0.8}s" fill="${raw(ink.lake[lot === 2 ? 2 : 1])}" d="${Array.from({ length: 54 }, (_, i) => i).filter(i => i % 3 === lot).map(i => `M${on(rnd(i, 101) * 1700)} ${-on(LAKE.foot + 6 + rnd(i, 102) * (LAKE.top - LAKE.foot - 14))}h${on(12 + rnd(i, 103) * 52)}v${PX}h-${on(12 + rnd(i, 103) * 52)}z`).join('')}"/>`).join('')
  const road = [0, 1].map(lot => `<path class="p-rip" style="animation-delay:-${lot * 1.2}s" fill="${raw(ink.glint)}" d="${Array.from({ length: 17 }, (_, i) => i).filter(i => i % 2 === lot && i % 5 !== 3).map(i => { const w = on((at.r * 3 + i * 3) * (0.3 + rnd(i, 105) * 0.9)); return `M${on(at.x + (rnd(i, 106) - 0.5) * (16 + i * 5) - w / 2)} ${-LAKE.top + 4 + on(i * 4.4)}h${w}v${PX}h-${w}z` }).join('')}"/>`).join('')
  const fx = 812
  const cliff = new Paint(34, 22)
  cliff.fill((x, y) => 22 - y < 21 * Math.exp(-(((x - 17) / 10) ** 4)) * (0.82 + 0.3 * rough(x / 3, 140)), (x, y) => raw(x < 15 ? (rnd(Math.floor(x / 2), Math.floor(y / 4) + 141) > 0.5 ? ink.peak[1] : ink.peak[2]) : mix(ink.peak[2], ink.hill[2], 0.5)))
  cliff.fill((x, y) => y > 1 && 22 - y < 21 * Math.exp(-(((x - 17) / 10) ** 4)) * (0.82 + 0.3 * rough(x / 3, 140)) && 22 - y > 21 * Math.exp(-(((x - 17) / 10) ** 4)) * (0.82 + 0.3 * rough(x / 3, 140)) - 2.2, raw(ink.hill[0]))
  const fall = `<g transform="translate(${fx + 4},${-LAKE.top})">${cliff.paths(PX)}</g><path fill="${raw(mix(ink.lake[1], ink.peak[4], 0.5))}" d="M${fx - 8} ${-LAKE.top}v-76h24v76z"/><g class="p-fall"><path fill="${raw(ink.peak[3])}" d="${Array.from({ length: 12 }, (_, i) => `M${fx - 8 + PX * (i % 6)} ${-LAKE.top - 76 + ((i * 28) % 64)}h${PX}v12h-${PX}z`).join('')}"/></g><path class="p-rip" fill="${raw(ink.peak[3])}" d="M${fx - 20} ${-LAKE.top}h12v-4h32v4h8v4h-52z"/>`
  // The near shore: meadow, reeds and big pines at both sides of the message box.
  const nearY = (x: number): number => 186 + 20 * (rough(x / 150, 110) - 0.5) + 26 * Math.exp(-((x / 230) ** 2)) + 30 * Math.exp(-(((x - 1530) / 190) ** 2))
  const meadow = `<path fill="${raw(ink.grass[1])}" d="${ridge(heights(nearY))}"/><path fill="${raw(ink.grass[0])}" d="${Array.from({ length: cols }, (_, i) => `M${i * PX} ${-on(nearY(i * PX))}h${PX}v${i % 3 === 0 ? 8 : 4}h-${PX}z`).join('')}"/><path fill="${raw(ink.grass[2])}" d="${ridge(heights(x => nearY(x) - 30 + 10 * (rough(x / 60, 113) - 0.5)))}"/>`
  const turf = `<path fill="${raw(ink.grass[1])}" d="${Array.from({ length: 90 }, (_, i) => { const x = on(rnd(i, 115) * 1700); return `M${x} ${-on(nearY(x) - 44 - rnd(i, 116) * 120)}h4v-4h4v4h4v4h-12z` }).join('')}"/>`
  const bright = phase === 'day' || phase === 'dawn' ? ['#8c8478', '#8a7a3c', '#8a5670'] : ['#5c5874', '#6a5c50', '#5c4468']
  const blooms = bright.map((c, k) => `<path fill="${raw(c)}" d="${Array.from({ length: 16 }, (_, i) => { const x = on(rnd(i, 120 + k) * 1700); return `M${x} ${-on(nearY(x) - 14 - rnd(i, 125 + k) * 130)}h4v4h-4z` }).join('')}"/>`).join('')
  const pines = [[36, 26], [96, 20], [150, 30], [214, 22], [300, 27], [350, 18], [1428, 24], [1474, 31], [1516, 21], [1580, 28], [1650, 24]].map(([x = 0, tall = 0], i) => `<g class="p-sway" style="animation-delay:-${i * 0.7}s"><g transform="translate(${on(x)},${-on(nearY(x)) + 12})">${pine(tall, ink.near, ink.roof)}</g></g>`).join('')
  const bird = (up: boolean): string => [[0, 0], [-36, 16], [-44, -12], [-76, 28], [-88, 4]].map(([x = 0, y = 0]) => (up ? `M${x - 8} ${y - 8}h4v4h-4zM${x - 4} ${y - 4}h4v4h-4zM${x} ${y}h4v4h-4zM${x + 4} ${y - 4}h4v4h-4zM${x + 8} ${y - 8}h4v4h-4z` : `M${x - 8} ${y + 4}h4v4h-4zM${x - 4} ${y}h12v4h-12zM${x + 8} ${y + 4}h4v4h-4z`)).join('')
  const birds = isNight ? '' : `<g class="p-birds" fill="${raw(mix(ink.belly, '#14131a', 0.4))}"><path class="p-fa" d="${bird(true)}"/><path class="p-fb" d="${bird(false)}"/></g>`
  const flies = isDim ? `<g fill="${raw('#8d8648')}">${Array.from({ length: 12 }, (_, i) => `<path class="p-fly" style="animation-duration:${5 + (i % 4)}s;animation-delay:-${i * 0.9}s" d="M${on(40 + rnd(i, 130) * 1440)} ${-on(168 + rnd(i, 131) * 90)}h4v4h-4z"/>`).join('')}</g>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" shape-rendering="crispEdges"><style>${PACE.map((s, i) => `.p-c${i}{animation:p-c ${s}s steps(430,end) -${seconds % s}s infinite}`).join('')}@keyframes p-c{to{transform:translateX(1720px)}}
.p-tw{animation:p-tw 5s steps(1,end) infinite}@keyframes p-tw{0%{opacity:.95}45%{opacity:.35}60%{opacity:.1}75%{opacity:.6}}.p-met{opacity:0;animation:p-met 37s steps(740,end) infinite}@keyframes p-met{0%,97.6%{opacity:0;transform:none}98%{opacity:1}100%{opacity:0;transform:translate(-320px,160px)}}
.p-glow{animation:p-glow 8s steps(1,end) infinite}@keyframes p-glow{0%{opacity:.5}50%{opacity:.28}}
.p-rip{animation:p-rip 2.4s steps(1,end) infinite}@keyframes p-rip{0%{transform:none;opacity:1}33%{transform:translateX(4px)}66%{transform:translateX(8px);opacity:.45}}
.p-fall{animation:p-fall .6s steps(3,end) infinite}@keyframes p-fall{to{transform:translateY(12px)}}
.p-sail{opacity:0;animation:p-sail 1.8s steps(1,end) infinite}@keyframes p-sail{0%{opacity:1}25%{opacity:0}}
.p-smoke{animation:p-smoke 3.2s steps(4,end) infinite}@keyframes p-smoke{from{opacity:.9;transform:none}to{opacity:.15;transform:translate(12px,-16px)}}
.p-sway{animation:p-sway 4s steps(1,end) infinite}@keyframes p-sway{0%{transform:none}50%{transform:skewX(-.35deg)}}
.p-birds{animation:p-birds 64s steps(460,end) -${(seconds + 22) % 64}s infinite}@keyframes p-birds{from{transform:translate(-120px,300px)}60%,to{transform:translate(1720px,180px)}}
.p-fa{animation:p-flap .8s steps(1,end) infinite}.p-fb{opacity:0;animation:p-flap .8s steps(1,end) -.4s infinite}@keyframes p-flap{0%{opacity:1}50%{opacity:0}}
.p-fly{animation:p-fly 6s steps(1,end) infinite}@keyframes p-fly{0%{opacity:1;transform:none}20%{transform:translate(8px,-8px)}35%{opacity:.1}55%{opacity:.9;transform:translate(16px,4px)}75%{opacity:.2;transform:translate(4px,12px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${foot(bands(ink, 620, -900))}${stars}${light}${cloudy.join('')}${birds}${foot(peaks(ink) + hills + village + smoke + mill + wood + fall + lake + ripple + road + meadow + turf + blooms + pines + flies)}</svg>`
}

// --- On the message box: the meadow goes on, in the crabs' own pixels. ---
type Sprite = { rows: readonly string[]; dot: number }
const SPRITES = {
  oak: { dot: 2, rows: ['......lll.......', '....lllllmm.....', '...llllmmmmm....', '..lllmmmmmmmd...', '.llmmmmlmmmmmd..', '.lmmmmllmmmmmdd.', 'lmmmmmmmmmmmmdd.', 'lmmlmmmmmmlmmddd', 'mmmmmmdmmmmmmddd', '.mmmmddmmmmmddd.', '.dmmmmmmmdmmddd.', '..ddmmdddddddd..', '....ddd.tddd....', '......tts.......', '......tts.......', '......tts.......', '......tts.......', '.....ttts.......', '....tt.tss......'] },
  pine: { dot: 2, rows: ['.....l.....', '....lm.....', '....lmd....', '...lmmd....', '..llmmdd...', '....lmd....', '...lmmmd...', '..lmmmmdd..', '.llmmmmmdd.', '...lmmmd...', '..lmmmmmd..', '.lmmmmmmdd.', 'llmmmmmmmdd', '.dd.mtmd.d.', '.....ts....', '.....ts....'] },
  bush: { dot: 2, rows: ['...llmm.....', '.llmmmlmmd..', 'lmmrmmmmmrdd', 'mmmmmrmmmmdd', '.mmrmmmmmdd.', '..dddddddd..'] },
  cabin: { dot: 2, rows: ['............qq..', '......rr....qq..', '....rrrrrr..qq..', '..rrrrrrrrrrqq..', 'rrrrrrrrrrrrrrrr', '.wwwwwwwwwwwwvv.', '.wyywwddwwyywvv.', '.wyywwddwwyywvv.', '.wwwwwddwwwwwvv.', '.wwwwwddwwwwwvv.'] },
  tuft: { dot: 1.5, rows: ['..b....', 'b.b..b.', 'bab.ba.', '.aabaa.'] }, fern: { dot: 1.5, rows: ['...b...', '.b.b.b.', 'b.bbb.b', '.babab.', '..aaa..'] },
  rose: { dot: 1.5, rows: ['.p.', 'pyp', '.p.', '.a.', '.a.'] }, daisy: { dot: 1.5, rows: ['.o.', 'oyo', '.o.', '.a.'] }, stone: { dot: 1.5, rows: ['..uu..', '.uuuv.', 'uuuvvv'] }, shroom: { dot: 1.5, rows: ['.rrr.', 'rorrr', '..o..', '..o..'] },
  lamp: { dot: 1.5, rows: ['.iii.', '.iyi.', '.yyy.', '.iyi.', '..i..', '..i..', '..i..', '..i..', '..i..', '.iii.'] },
} satisfies Record<string, Sprite>
const BIG = [['oak', 0.07], ['cabin', 0.235], ['pine', 0.3], ['oak', 0.7], ['lamp', 0.66], ['pine', 0.845], ['bush', 0.88]] as const
const SMALL = ['tuft', 'daisy', 'fern', 'stone', 'tuft', 'rose', 'tuft', 'shroom'] as const

function ground(stage: Stage): Spot[] {
  const ink = INK[stage.phase]
  const { wide, t, isDark } = stage
  const out: Spot[] = []
  const rgba = (hex: string, a: number): string => `rgba(${[1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)).join(',')},${a.toFixed(2)})`
  const shore = 80
  const range = (c: string, y: (x: number) => number, step: number): void => {
    let last: Spot | undefined
    for (let x = 0; x < wide; x += step) {
      const edge = Math.min(x + step / 2, wide - x - step / 2) / shore
      const h = Math.round(y(x) / 2) * 2
      if (edge >= 1 && last?.h === h && last.c === c) { last.w += step; continue }
      last = { x, lift: 0, w: Math.min(step, wide - x), h, c: edge >= 1 ? c : rgba(c, Math.max(0, edge) ** 2 * (3 - 2 * Math.max(0, edge))) }
      out.push(last)
    }
  }
  range(ink.grass[1], x => 31 + 6 * Math.sin(x / 110 + 0.4) + 2 * Math.sin(x / 31), 14)
  range(ink.grass[2], x => 22 + 5 * Math.sin(x / 80 + 2) + 2 * Math.sin(x / 27), 14)
  const map: Record<string, string> = { l: ink.grass[0], m: mix(ink.near[0], ink.grass[1], 0.3), d: ink.near[2], t: mix(ink.roof, ink.near[2], 0.35), s: mix(ink.roof, ink.near[2], 0.65), r: mix(ink.roof, '#d86a54', 0.3), q: mix(ink.roof, ink.near[2], 0.5), w: mix(ink.house, '#ffffff', 0.12), v: mix(ink.house, ink.near[2], 0.35), y: isDark ? '#ffd27a' : '#c9a858', b: mix(ink.grass[0], '#a8d070', isDark ? 0.08 : 0.22), a: mix(ink.grass[1], ink.grass[0], 0.4), p: isDark ? '#8a6490' : '#c98bb4', o: isDark ? '#9a94ac' : '#e8e2d4', u: mix(ink.peak[0], ink.house, 0.5), v2: ink.peak[2], i: mix(ink.roof, '#14131a', 0.5) }
  const taken: [number, number][] = []
  const put = (name: keyof typeof SPRITES, x: number, lift: number): boolean => {
    const { rows, dot } = SPRITES[name]
    const w = (rows[0]?.length ?? 0) * dot
    if (x - w / 2 < 6 || x + w / 2 > wide - 6 || !stage.clear(x, w * 0.4) || taken.some(([a, b]) => x + w * 0.45 > a && x - w * 0.45 < b)) return false
    taken.push([x - w * 0.45, x + w * 0.45])
    const p = new Paint(w, rows.length * dot, dot)
    rows.forEach((row, Y) => [...row].forEach((ch, X) => { const c = name === 'cabin' && ch === 'd' ? map.s : map[ch]; if (ch !== '.' && c !== undefined) p.cells[Y]![X] = c }))
    out.push(...boxes(p, Math.round(x - w / 2), lift))

    return true
  }
  for (const [name, share] of BIG) for (let k = 0; k < 14; k++) if (put(name, share * wide + (k % 2 === 0 ? 1 : -1) * k * 7, 3)) break
  for (let x = 12, i = 0; x < wide - 10; i++, x += 26 + rnd(i, 21) * 46) put(SMALL[i % SMALL.length] ?? 'tuft', x, 3 + Math.floor(rnd(i, 22) * 5) * 2)
  if (isDark) for (let i = 0; i < 7; i++) if (Math.sin(t * 2 + i * 1.7) > -0.2) out.push({ x: 20 + rnd(i, 5) * (wide - 40) + Math.sin(t * 0.5 + i) * 12, lift: 14 + rnd(i, 6) * 26, w: 2, h: 2, c: '#ffe9a0' })

  return out
}

export const look: Look = { name: 'Piksel vadi', isSmooth: false, svg, foot: ground }
