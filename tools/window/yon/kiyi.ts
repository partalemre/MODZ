// "Kıyı": the crabs' own shore. Flat shapes, one light: the sun (or moon) lights the clouds' tops, the islands' sides
// and a road on the water; the sea comes and goes on the sand the message box lies on.
import { boxes } from './boxes'
import { calmed, flapCss, flock, foot, mix, n1, Paint, raw, rnd, round, slide, vertical, WIDE } from './kit'
import type { Look, Phase, Spot, Stage } from './kit'

type Ink = {
  sky: [string, string, string, string]; sun: string; halo: string; lit: string; cloud: string; belly: string
  isle: [string, string, string]; isleLit: string; sea: [string, string, string]; wave: string; road: string; foam: string; sand: [string, string, string]; leaf: [string, string, string]; house: string; roof: string
}
const INK: Record<'dawn' | 'day' | 'dusk' | 'night', Ink> = calmed<Record<'dawn' | 'day' | 'dusk' | 'night', Ink>>({
  day: { sky: ['#0d3a86', '#14529a', '#1b6296', '#2a6a84'], sun: '#8d7230', halo: '#7c8478', lit: '#7488b0', cloud: '#627da4', belly: '#3f6296', isle: ['#2f6690', '#215a72', '#1f5a46'], isleLit: '#3b7a4c', sea: ['#135a8c', '#0e6a90', '#178286'], wave: '#3f9aa6', road: '#8d8f78', foam: '#86929a', sand: ['#7d6540', '#8a7048', '#6a5536'], leaf: ['#4f9150', '#2f7048', '#1f5340'], house: '#8b857c', roof: '#8a4636' },
  dusk: { sky: ['#2a1a66', '#5a2470', '#86304e', '#8c4a22'], sun: '#8d5632', halo: '#8d4a20', lit: '#9a5650', cloud: '#793a63', belly: '#4f2a68', isle: ['#64305f', '#48265c', '#2e1f4c'], isleLit: '#7a3a48', sea: ['#7a3448', '#4c2860', '#2c2358'], wave: '#8a4a52', road: '#8c6a3a', foam: '#8a6a78', sand: ['#5e3c48', '#6d4650', '#49303f'], leaf: ['#5a4458', '#3a3050', '#261f40'], house: '#6d5564', roof: '#5a2b40' },
  night: { sky: ['#0b1030', '#101a48', '#182a5e', '#24406c'], sun: '#8a8a82', halo: '#3c5088', lit: '#4a5c8c', cloud: '#2c3c6c', belly: '#1c2850', isle: ['#1c3260', '#142650', '#0e1b3a'], isleLit: '#22406c', sea: ['#1a3564', '#10264f', '#0c2046'], wave: '#33568a', road: '#7c8290', foam: '#6c84a4', sand: ['#2a2f4c', '#343a5a', '#1f2440'], leaf: ['#25506a', '#1a3a54', '#12283f'], house: '#3c4466', roof: '#2c2a4a' },
  dawn: { sky: ['#1f3a7c', '#45488a', '#744e78', '#85584e'], sun: '#8d6c4c', halo: '#8c6a50', lit: '#8c7478', cloud: '#6c5a86', belly: '#48487c', isle: ['#5a5484', '#414a78', '#2a4060'], isleLit: '#6a6470', sea: ['#6c5878', '#3e5680', '#2a5a7c'], wave: '#7c8096', road: '#8c7860', foam: '#8a848c', sand: ['#6c5a58', '#7a6862', '#55484c'], leaf: ['#4c7468', '#335a5c', '#234450'], house: '#7c7078', roof: '#7a4048' },
})
const SEA = 318 // the horizon, px over the window's foot
const LIGHT: Record<Phase, { x: number; up?: number; top?: number; r: number }> = { day: { x: 520, top: 118, r: 30 }, dusk: { x: 600, up: SEA + 34, r: 44 }, dawn: { x: 400, up: SEA + 46, r: 36 }, night: { x: 560, top: 130, r: 26 } }

// A heap of discs on a flat foot; the same heap smaller and shifted to the light lies over it twice, each a tone up.
function cloud(wide: number, seed: number, ink: Ink, side: number): string {
  const count = Math.max(6, Math.round(wide / 24))
  const crown = 0.34 + rnd(seed, 1) * 0.32
  const heap = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const r = wide * (0.07 + 0.09 * Math.exp(-(((t - crown) / 0.24) ** 2))) * (0.82 + rnd(seed + i, 2) * 0.4)

    return { x: (t - 0.5) * wide * 0.86, y: -r * (0.55 + 0.35 * Math.exp(-(((t - crown) / 0.2) ** 2))), r }
  })
  // A disc whose lower part is cut off at the cloud's foot.
  const disc = (x: number, y: number, r: number): string => {
    if (y + r <= 0) return `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`
    const half = Math.sqrt(Math.max(0, r * r - y * y))

    return `M${n1(x - half)} 0A${n1(r)} ${n1(r)} 0 ${y < 0 ? 1 : 0} 1 ${n1(x + half)} 0z`
  }
  const d = (grow: number, dx: number, dy: number): string => heap.map(({ x, y, r }) => disc(x + dx * r, y + dy * r, r * grow)).join('')
  const [first, last] = [heap[0], heap.at(-1)]
  const base = `M${n1((first?.x ?? 0))} 0h${n1((last?.x ?? 0) - (first?.x ?? 0))}v${n1(-wide * 0.05)}h${n1((first?.x ?? 0) - (last?.x ?? 0))}z`

  return `<path fill="${raw(ink.belly)}" d="${d(1, 0, 0)}${base}"/><path fill="${raw(ink.cloud)}" d="${d(0.88, side * 0.1, -0.16)}"/><path fill="${raw(ink.lit)}" d="${d(0.72, side * 0.2, -0.4)}"/>`
}
// Three depths: the far ones small, pale and slow.
const CLOUDS = [[140, 330, 120, 0], [640, 372, 90, 0], [1080, 318, 150, 0], [1400, 360, 100, 0], [250, 250, 210, 1], [1010, 196, 250, 1], [1420, 262, 180, 1], [800, 96, 330, 2], [60, 128, 260, 2]] as const
const PACE = [900, 520, 300]

function clouds(phase: Phase, ink: Ink, seconds: number, side: number): { css: string; svg: string } {
  const isNight = phase === 'night'
  const layers = [0, 1, 2].map(depth => {
    const faded = depth === 0 ? { ...ink, lit: mix(ink.lit, ink.sky[2], 0.45), cloud: mix(ink.cloud, ink.sky[2], 0.45), belly: mix(ink.belly, ink.sky[2], 0.5) } : ink
    const own = CLOUDS.filter(one => one[3] === depth && !(isNight && depth === 2)).map(([x, y, wide], i) => `<g transform="translate(${x},${y})">${cloud(wide, x + i, faded, side)}</g>`).join('')

    return `<g class="k-c${depth}">${own}<g transform="translate(-1700 0)">${own}</g></g>`
  })

  return { css: PACE.map((s, i) => slide(`k-c${i}`, 1700, s, 1700 / s, seconds % s)).join(''), svg: layers.join('') }
}

// How high an island's ridge stands over the sea, `t` of the way along it.
const ridgeAt = (t: number, tall: number, seed: number): number => tall * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.7 * (0.62 + 0.24 * Math.sin(t * 7 + seed) + 0.14 * Math.sin(t * 17 + seed * 2))
// An island: lit all over, and from its summit away from the light a shaded flank with a broken edge.
function isle(x: number, wide: number, tall: number, seed: number, shade: string, lit: string): string {
  const steps = 30
  const points = Array.from({ length: steps + 1 }, (_, i) => ({ x: x + (wide * i) / steps, h: ridgeAt(i / steps, tall, seed) }))
  const flanks = points.flatMap((p, i) => (i > 1 && i < steps - 1 && p.h > (points[i - 1]?.h ?? 0) && p.h >= (points[i + 1]?.h ?? 0) ? [i] : [])).map(top => {
    let end = top
    while (end < steps && (points[end + 1]?.h ?? 0) <= (points[end]?.h ?? 0)) end += 1
    const crest = points.slice(top, end + 1)
    const from = crest[0]
    const fall = crest.map((p, i) => `L${n1(p.x)} ${n1(-SEA - p.h)}`).join('')
    const edge = [0.2, 0.45, 0.7, 1].map((k, i) => `L${n1((from?.x ?? 0) + (i % 2 === 0 ? 1 : -0.3) * wide * 0.022 * (1 + k))} ${n1(-SEA - (from?.h ?? 0) * (1 - k))}`).reverse().join('')

    return `M${n1(from?.x ?? 0)} ${n1(-SEA - (from?.h ?? 0))}${fall}L${n1((crest.at(-1)?.x ?? 0) - (end < steps ? wide * 0.045 : 0))} ${-SEA}${edge}z`
  }).join('')

  return `<path fill="${raw(lit)}" d="M${points.map(p => `${n1(p.x)} ${n1(-SEA - p.h)}`).join('L')}z"/><path fill="${raw(shade)}" d="${flanks}"/>`
}

const sandY = (x: number): number => 196 + 15 * Math.sin(x / 290 + 0.6) + 5 * Math.sin(x / 97)

function palm(x: number, y: number, size: number, lean: number, ink: Ink, i: number): string {
  const tip = [lean * size * 0.34, -size]
  const fronds = [-168, -140, -112, -74, -44, -14, 14].map((deg, k) => {
    const a = (deg * Math.PI) / 180
    const long = size * (0.52 + 0.08 * (k % 2))
    const [ex, ey] = [Math.cos(a) * long, Math.sin(a) * long * 0.62 + long * 0.34]
    const [mx, my] = [Math.cos(a) * long * 0.55, Math.sin(a) * long * 0.9]

    return `<path fill="${raw(ink.leaf[k < 3 ? 2 : k < 5 ? 1 : 0])}" d="M0 0Q${n1(mx)} ${n1(my - size * 0.07)} ${n1(ex)} ${n1(ey)}Q${n1(mx * 0.9)} ${n1(my + size * 0.1)} 0 0z"/>`
  }).join('')

  return `<g transform="translate(${x},${-y})"><path fill="none" stroke="${raw(ink.sand[2])}" stroke-width="${n1(size * 0.07)}" stroke-linecap="round" d="M0 4Q${n1(lean * size * 0.02)} ${n1(-size * 0.6)} ${n1(tip[0] ?? 0)} ${n1(tip[1] ?? 0)}"/><g transform="translate(${n1(tip[0] ?? 0)},${n1(tip[1] ?? 0)})"><g class="k-palm" style="animation-delay:-${i * 1.3}s">${fronds}</g></g></g>`
}

function svg(phase: Phase, seconds: number): string {
  const ink = INK[phase]
  const at = LIGHT[phase]
  const isNight = phase === 'night'
  const isLit = isNight || phase === 'dusk'
  const drift = clouds(phase, ink, seconds, -0.6)
  const sky = `${vertical('k-sky', [[0, raw(ink.sky[0])], [0.42, raw(ink.sky[1])], [0.78, raw(ink.sky[2])], [1, raw(ink.sky[3])]])}<svg width="100%" height="100%" y="-${SEA}"><rect y="${SEA}" width="100%" height="100%" fill="url(#k-sky)"/></svg>`
  // The sky's gradient must end at the horizon, whatever the window's height: a tall box hung from the horizon up.
  const wash = foot(`<rect y="-1400" width="100%" height="${1400 - SEA - 620}" fill="${raw(ink.sky[0])}"/><rect y="${-SEA - 620}" width="100%" height="621" fill="url(#k-sky)"/>`)
  const star = (kind: number): string => Array.from({ length: 70 }, (_, i) => i).filter(i => i % 3 === kind).map(i => `M${n1(rnd(i, 3) * 1700)} ${n1(rnd(i, 4) * 430)}h0`).join('')
  const stars = isNight ? `<g fill="none" stroke="#fff" stroke-linecap="round"><path stroke-width="2" opacity=".55" d="${star(0)}"/><path class="k-tw" stroke-width="2.6" d="${star(1)}"/><path class="k-tw" style="animation-delay:-3s" stroke-width="3.4" d="${star(2)}"/><path class="k-met" stroke-width="2" d="M900 90l70-26"/></g>` : ''
  const halo = raw(ink.halo)
  const disc = `<circle class="k-halo" r="${at.r * 7}" fill="url(#k-halo)"/>${[2.9, 2.05, 1.45].map((k, i) => `<circle r="${n1(at.r * k)}" fill="${halo}" opacity="${0.12 + i * 0.06}"/>`).join('')}<circle r="${at.r}" fill="${raw(ink.sun)}"/>${isNight ? `<circle cx="-9" cy="-6" r="5" fill="${raw('#6c6e72')}"/><circle cx="8" cy="7" r="7" fill="${raw('#6c6e72')}"/><circle cx="9" cy="-11" r="3" fill="${raw('#6c6e72')}"/>` : ''}`
  const light = at.top === undefined ? foot(`<g transform="translate(${at.x},${-(at.up ?? 0)})">${disc}</g>`) : `<g transform="translate(${at.x},${at.top})">${disc}</g>`

  const far = isle(160, 330, 62, 1.2, ink.isle[0], mix(ink.isle[0], ink.sky[3], 0.4)) + isle(720, 260, 40, 4.1, ink.isle[0], mix(ink.isle[0], ink.sky[3], 0.4)) + isle(900, 460, 96, 2.6, ink.isle[1], mix(ink.isle[1], ink.isle[0], 0.6))
  const cape = isle(1130, 620, 128, 0.4, ink.isle[2], ink.isleLit)
  // The lighthouse on the cape, and a few houses under it.
  const onCape = (x: number): number => SEA + ridgeAt((x - 1130) / 620, 128, 0.4)
  const [lx, ly] = [1262, onCape(1262) - 3]
  const warm = raw(isNight ? '#8d7a45' : '#8d6a3c')
  const house = ([x, y, w, h]: readonly number[]): string => `<path fill="${raw(ink.house)}" d="M${x} ${-(y ?? 0)}v${-(h ?? 0)}h${w}v${h}z"/><path fill="${raw(ink.roof)}" d="M${(x ?? 0) - 3} ${-(y ?? 0) - (h ?? 0)}l${(w ?? 0) / 2 + 3} ${-(w ?? 0) * 0.42}l${(w ?? 0) / 2 + 3} ${(w ?? 0) * 0.42}z"/>${isLit ? `<path fill="${warm}" d="M${(x ?? 0) + (w ?? 0) * 0.3} ${-(y ?? 0) - (h ?? 0) + 4}h4v5h-4z"/>` : ''}`
  const village = [[1322, 24, 20, 13], [1346, 34, 16, 11], [1364, 22, 24, 16], [1206, 14, 18, 12], [1184, 12, 15, 10], [1300, 42, 15, 10]].map(([x = 0, down = 0, w = 0, h = 0]) => [x, onCape(x) - down, w, h]).map(house).join('')
  const tower = `<path fill="${raw(ink.house)}" d="M${lx - 9} ${-ly}l3-52h12l3 52z"/><path fill="${raw(ink.roof)}" d="M${lx - 8} ${-ly - 17}h16l-.7-12h-14.6zM${lx - 6.6} ${-ly - 41}h13.2l-.6-11h-12zM${lx - 7} ${-ly - 64}l7-9 7 9z"/><rect x="${lx - 5}" y="${-ly - 64}" width="10" height="12" fill="${isLit ? raw(isNight ? '#8c8660' : '#8d7050') : raw(ink.sky[3])}"/>`
  const beam = isLit ? `<g transform="translate(${lx},${-ly - 58})"><g class="k-beam"><path fill="url(#k-beam)" d="M0-2L-640-54V46L0 2z"/></g><circle r="26" fill="url(#k-lamp)"/></g>` : ''

  const sea = `${vertical('k-sea', [[0, raw(ink.sea[0])], [0.4, raw(ink.sea[1])], [1, raw(ink.sea[2])]])}<rect y="${-SEA}" width="100%" height="${SEA}" fill="url(#k-sea)"/>`
  // Swell: dashes that lengthen and quicken towards the shore.
  const rows = Array.from({ length: 8 }, (_, i) => i)
  const swell = rows.map(i => {
    const y = -SEA + 7 + i * i * 1.9
    const period = 260 + i * 60
    let d = ''
    for (let x = -period; x < 1800; x += period) for (let k = 0; k < 3; k++) { const w = (10 + i * 7) * (0.6 + rnd(i * 9 + k, 7)); const from = x + rnd(i * 5 + k, 8) * period * 0.8; d += `M${n1(from)} ${n1(y + k * (1 + i * 0.7))}q${n1(w / 2)} ${n1(-1 - i * 0.45)} ${n1(w)} 0` }

    return `<path class="k-w${i}" fill="none" stroke="${raw(ink.wave)}" stroke-width="${n1(0.9 + i * 0.22)}" stroke-linecap="round" opacity="${n1(0.45 + i * 0.06)}" d="${d}"/>`
  }).join('')
  const swellCss = rows.map(i => slide(`k-w${i}`, (i % 2 === 0 ? 1 : -1) * (260 + i * 60), 60 - i * 4, 7)).join('')
  // The light's road on the water, in two lots that shimmer by turns.
  const road = [0, 1].map(lot => `<path class="k-road" style="animation-delay:-${lot * 0.9}s" fill="${raw(ink.road)}" d="${Array.from({ length: 30 }, (_, i) => i).filter(i => i % 2 === lot).map(i => { const y = -SEA + 2 + i * 3.7; const w = (phase === 'day' ? 26 : 34) + i * 4.2 * rnd(i, 11); const x = (rnd(i, 12) - 0.5) * (10 + i * 2.6); return `M${n1(at.x + x - w / 2)} ${n1(y)}h${n1(w)}a1.2 1.2 0 0 1 0 ${n1(1.6 + i * 0.05)}h${n1(-w)}z` }).join('')}"/>`).join('')
  const boat = (k: number): string => `<g class="k-boat" style="animation-duration:${k === 0 ? 420 : 640}s;animation-delay:-${(seconds + (k === 0 ? 190 : 250)) % (k === 0 ? 420 : 640)}s"><g transform="translate(0,${-SEA + (k === 0 ? 18 : 5)}) scale(${k === 0 ? 1.15 : 0.6})"><g class="k-bob"><path fill="${raw(ink.roof)}" d="M-17 0h36l-7 9h-23z"/><path fill="${raw(mix(ink.lit, '#8c8a84', 0.5))}" d="M1-44V-4h22z"/><path fill="${raw(ink.cloud)}" d="M-2-38V-4h-15z"/>${isLit ? `<circle cx="14" cy="-3" r="2.6" fill="${warm}"/>` : ''}</g></g></g>`

  const shore = (up: number): string => { let d = 'M0 0'; for (let x = 0; x <= WIDE; x += 20) d += `L${x} ${n1(-sandY(x) - up - 3 * Math.sin(x / 61))}`; return `${d}L${WIDE} 0z` }
  const line = (up: number): string => { let d = ''; for (let x = 0; x <= WIDE; x += 20) d += `${x === 0 ? 'M' : 'L'}${x} ${n1(-sandY(x) - up - 3 * Math.sin(x / 61))}`; return d }
  const beach = `<g class="k-tide"><path fill="${raw(mix(ink.sea[2], ink.foam, 0.28))}" d="${shore(13)}"/><path fill="none" stroke="${raw(ink.foam)}" stroke-width="3.4" stroke-linecap="round" d="${line(13)}"/><path fill="none" stroke="${raw(ink.foam)}" stroke-width="1.6" stroke-dasharray="46 30 14 22" d="${line(21)}"/></g><path fill="${raw(ink.sand[2])}" d="${shore(4)}"/><path fill="url(#k-sand)" d="${shore(0)}"/>${vertical('k-sand', [[0, raw(ink.sand[1])], [0.3, raw(ink.sand[0])], [1, raw(ink.sand[0])]])}`
  const grains = `<path fill="none" stroke="${raw(ink.sand[2])}" stroke-width="2" stroke-linecap="round" d="${Array.from({ length: 120 }, (_, i) => { const x = rnd(i, 13) * 1700; return `M${n1(x)} ${n1(-sandY(x) + 8 + rnd(i, 14) * 150)}h${i % 4 === 0 ? 7 : 0}` }).join('')}"/>`
  const palms = [[92, 120, 0.9], [150, 92, -0.5], [330, 104, 0.7], [1446, 126, -0.8], [1392, 88, 0.6], [1660, 110, 0.7]].map(([x = 0, size = 0, lean = 0], i) => palm(x, sandY(x) - 10, size, lean, ink, i)).join('')
  const glow = isNight ? `<path class="k-road" fill="none" stroke="${raw('#4a8c92')}" stroke-width="2.6" stroke-linecap="round" d="${Array.from({ length: 46 }, (_, i) => { const x = rnd(i, 15) * 1600; return `M${n1(x)} ${n1(-sandY(x) - 12 - rnd(i, 16) * 26)}h0` }).join('')}"/>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${drift.css}${swellCss}${flapCss}
.k-halo{animation:k-halo 9s steps(30,end) infinite}@keyframes k-halo{50%{opacity:.62}}.k-tw{animation:k-tw 6s steps(12,end) infinite}@keyframes k-tw{50%{opacity:.2}}
.k-met{opacity:0;animation:k-met 41s linear infinite}@keyframes k-met{0%,97.4%{opacity:0;transform:none}98.2%{opacity:.8}100%{opacity:0;transform:translate(-260px,96px)}}
.k-beam{animation:k-beam 9s steps(90,end) infinite}@keyframes k-beam{0%{transform:scaleX(1);opacity:.9}25%{transform:scaleX(.02);opacity:.5}50%{transform:scaleX(-1);opacity:.9}75%{transform:scaleX(-.02);opacity:.5}100%{transform:scaleX(1);opacity:.9}}
.k-road{animation:k-road 1.8s steps(6,end) infinite}@keyframes k-road{50%{opacity:.25}}.k-bob{animation:k-bob 4.4s steps(22,end) infinite}@keyframes k-bob{50%{transform:translateY(-1.6px) rotate(2.4deg)}}
.k-boat{animation:k-boat 420s linear infinite}@keyframes k-boat{from{transform:translateX(-60px)}to{transform:translateX(1700px)}}
.k-tide{animation:k-tide 8s steps(48,end) infinite}@keyframes k-tide{0%,100%{transform:translateY(7px)}45%{transform:translateY(-9px)}}
.k-palm{animation:k-palm 5s steps(30,end) infinite}@keyframes k-palm{50%{transform:rotate(3.6deg)}}
.k-gull{animation:k-gull 61s linear -${(seconds + 20) % 61}s infinite}@keyframes k-gull{from{transform:translate(-120px,300px)}60%,to{transform:translate(1720px,170px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${vertical('k-sky', [[0, raw(ink.sky[0])], [0.42, raw(ink.sky[1])], [0.78, raw(ink.sky[2])], [1, raw(ink.sky[3])]])}${round('k-halo', [[0, halo, 0.75], [0.35, halo, 0.34], [1, halo, 0]])}${round('k-lamp', [[0, warm, 0.9], [1, warm, 0]])}<linearGradient id="k-beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${raw(isNight ? '#8c8660' : '#8d7050')}" stop-opacity=".62"/><stop offset="1" stop-color="${raw(isNight ? '#8c8660' : '#8d7050')}" stop-opacity="0"/></linearGradient>
${wash}${stars}${light}${drift.svg}${isNight ? '' : flock(raw(mix(ink.belly, '#14131a', 0.35)), 'k-gull')}${foot(far + sea + swell + road + boat(1) + cape + village + tower + beam + boat(0) + glow + beach + grains + palms)}</svg>`.replace(sky, '')
}

// --- On the message box: sand, with what the tide left and what grows on it. ---
const UP = 53
const PICTURES: Record<string, { w: number; h: number; draw: (p: Paint, ink: Ink, stage: Stage) => void }> = {
  palm: { w: 46, h: 50, draw: (p, ink, { t }) => {
    for (let i = 0; i < 34; i++) p.fill((x, y) => Math.abs(y - (49.5 - i)) < 0.6 && Math.abs(x - (20 + 5 * (i / 34) ** 2)) < 1.7 - i * 0.02, i % 5 === 0 ? ink.sand[2] : mix(ink.sand[2], ink.roof, 0.35))
    const sway = Math.sin(t * 1.2) * 1.2
    for (const [i, [ex, ey]] of ([[3, 24], [8, 10], [18, 3], [33, 4], [42, 12], [45, 26]] as const).entries()) {
      const c = ink.leaf[i < 2 ? 2 : i < 4 ? 1 : 0]
      for (let k = 0; k <= 16; k++) { const s = k / 16; const [qx, qy] = [(25 + ex) / 2 + sway * s, Math.min(15, ey) - 5]; const x = (1 - s) ** 2 * 25 + 2 * s * (1 - s) * qx + s * s * (ex + sway); const y = (1 - s) ** 2 * 16 + 2 * s * (1 - s) * qy + s * s * ey; p.oval(x, y + 1, 1.9 - s * 0.8, 2.9 - s * 1.6, c) }
    }
    p.oval(23.5, 18, 2, 2, ink.roof).oval(27, 18.5, 1.8, 1.8, ink.roof)
  } },
  umbrella: { w: 34, h: 32, draw: (p, ink) => {
    p.line(17, 4, 20, 32, 0.8, ink.house)
    p.fill((x, y) => ((x - 16.5) / 16) ** 2 + ((y - 14) / 12) ** 2 <= 1 && y < 14.5 - Math.abs(Math.sin(x * 0.55)) * 1.6, x => (Math.floor((Math.atan2(14 - 18, x - 16.5) + Math.PI) * 4.2) % 2 === 0 ? mix(ink.roof, '#c9605a', 0.45) : mix(ink.house, '#ffffff', 0.15)))
  } },
  castle: { w: 24, h: 17, draw: (p, ink) => { p.fill((x, y) => (y > 8 && x > 2 && x < 22) || (y > 4 && (x < 7 && x > 1 || x > 17 && x < 23)) || (y > 2 && Math.abs(x - 12) < 3.6), ink.sand[1]).fill((x, y) => y < 6 && y > 4 && Math.floor(x / 2) % 2 === 0 && (x < 7 || x > 17), undefined as unknown as string).fill((x, y) => Math.abs(x - 12) < 2 && y > 12, ink.sand[2]).line(12, 0, 12, 3, 0.5, ink.sand[2]).fill((x, y) => x > 12 && x < 16 && y < 2.5, ink.roof) } },
  star: { w: 9, h: 8, draw: (p, ink) => { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 5; p.line(4.5, 4.4, 4.5 + Math.cos(a) * 3.8, 4.4 + Math.sin(a) * 3.8, 1, mix(ink.roof, '#e07a4a', 0.55)) } } },
  shell: { w: 8, h: 6, draw: (p, ink) => { p.fill((x, y) => ((x - 4) / 4) ** 2 + ((y - 6) / 5.6) ** 2 <= 1, x => (x % 2 === 0 ? mix(ink.foam, '#e8b0b0', 0.35) : mix(ink.foam, '#8a5060', 0.45))) } },
  tuft: { w: 15, h: 15, draw: (p, ink, { t }) => { for (let i = 0; i < 7; i++) { const lean = (i - 3) * 1.9 + Math.sin(t * 1.6 + i) * 0.8; p.line(7.5 + (i - 3) * 0.6, 15, 7.5 + lean, 3 + Math.abs(i - 3) * 2.2, 0.55, ink.leaf[i % 2 === 0 ? 0 : 1]) } } },
  rock: { w: 18, h: 9, draw: (p, ink) => { p.oval(8, 9, 8, 7, mix(ink.belly, ink.sand[2], 0.5)).oval(6.5, 7.5, 5, 4, mix(ink.cloud, ink.sand[2], 0.45)).oval(14, 9.5, 4, 4, mix(ink.belly, ink.sand[2], 0.6)) } },
  lantern: { w: 7, h: 22, draw: (p, ink, { isDark }) => { p.line(3.5, 22, 3.5, 6, 0.6, ink.sand[2]).fill((x, y) => y < 9 && y > 1.5 && Math.abs(x - 3.5) < 2.6, isDark ? '#ffd27a' : ink.house).fill((x, y) => y < 2 && Math.abs(x - 3.5) < 3.4, ink.roof) } },
}
const BIG = [['palm', 0.075], ['umbrella', 0.23], ['castle', 0.38], ['palm', 0.7], ['lantern', 0.66], ['rock', 0.84], ['palm', 0.88]] as const
const SMALL = ['shell', 'tuft', 'star', 'tuft', 'shell', 'rock', 'tuft'] as const

function ground(stage: Stage): Spot[] {
  const ink = INK[stage.phase]
  const { wide, t } = stage
  const out: Spot[] = []
  const shore = 84
  const alpha = (hex: string, a: number): string => `rgba(${[1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)).join(',')},${a.toFixed(3)})`
  const range = (c: string, y: (x: number) => number, step: number): void => {
    let last: Spot | undefined
    for (let x = 0; x < wide; x += step) {
      const edge = Math.min(x + step / 2, wide - x - step / 2) / shore
      const h = Math.round(y(x) / 1.5) * 1.5
      if (edge >= 1 && last?.h === h && last.c === c) { last.w += step; continue }
      last = { x, lift: 0, w: Math.min(step, wide - x), h, c: edge >= 1 ? c : alpha(c, Math.max(0, edge) ** 2 * (3 - 2 * Math.max(0, edge))) }
      out.push(last)
    }
  }
  range(ink.sand[1], x => 33 + 4 * Math.sin(x / 120 + 0.6) + 1.5 * Math.sin(x / 41), 12)
  range(ink.sand[0], x => 27 + 4 * Math.sin(x / 90 + 2), 12)
  // The big things first, each at the first clear place from where it is meant to stand; the small ones between them.
  const taken: [number, number][] = []
  const put = (name: string, x: number, i: number): void => {
    const { w, h, draw } = PICTURES[name] ?? { w: 1, h: 1, draw: () => undefined }
    if (x - w / 2 < 6 || x + w / 2 > wide - 6 || !stage.clear(x, w * 0.34) || taken.some(([a, b]) => x + w * 0.4 > a && x - w * 0.4 < b)) return
    taken.push([x - w * 0.4, x + w * 0.4])
    const p = new Paint(w, h, name === 'palm' || name === 'umbrella' ? 2 : 1.5)
    draw(p, ink, stage)
    out.push(...boxes(p, x - w / 2, BIG.some(([big]) => big === name) ? 3 : 3 + Math.floor(rnd(i, 22) * 8)))
  }
  for (const [name, share] of BIG) for (let k = 0; k < 12; k++) { const count = taken.length; put(name, share * wide + (k % 2 === 0 ? 1 : -1) * k * 7, k); if (taken.length > count) break }
  for (let x = 14, i = 0; x < wide - 10; i++, x += 24 + rnd(i, 21) * 44) put(SMALL[i % SMALL.length] ?? 'tuft', x, i)

  return out
}
export const look: Look = { name: 'Kıyı', isSmooth: false, svg, foot: ground }
