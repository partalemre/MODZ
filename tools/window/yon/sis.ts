// "Sisli dağlar": range behind range, each paler and nearer the sky's own colour, with mist lying between them. No
// outline and no hard edge anywhere: light is all there is. By night the northern lights hang over it.
import { boxes } from './boxes'
import { calmed, flapCss, flock, foot, mix, n1, Paint, raw, rnd, round, slide, vertical, WIDE } from './kit'
import type { Look, Phase, Spot, Stage } from './kit'

type Ink = { sky: [string, string, string, string]; sun: string; glow: string; wisp: string; far: string; near: string; mist: string; rim: string; ground: [string, string, string]; pine: string; lamp: string }
const INK: Record<Phase, Ink> = calmed<Record<Phase, Ink>>({
  day: { sky: ['#17448a', '#25639a', '#3a7890', '#587c7c'], sun: '#8d7848', glow: '#8a8668', wisp: '#8a9096', far: '#40789a', near: '#0f3a48', mist: '#4f8088', rim: '#6d9084', ground: ['#1f5a4c', '#174a42', '#103a38'], pine: '#0d2f34', lamp: '#8d7a48' },
  dusk: { sky: ['#231a5c', '#5a2670', '#8d3c50', '#8d5c34'], sun: '#8d5632', glow: '#8d4e24', wisp: '#8d5058', far: '#7c3c62', near: '#1e1538', mist: '#84443f', rim: '#8d6040', ground: ['#3a2244', '#2c1a3a', '#20142e'], pine: '#170f28', lamp: '#8d6434' },
  night: { sky: ['#080d2a', '#0d1b44', '#14305a', '#1c4460'], sun: '#8a8b88', glow: '#3c6080', wisp: '#2c4a74', far: '#1e4468', near: '#08162c', mist: '#1c4a66', rim: '#3a6c84', ground: ['#123248', '#0e263a', '#0a1a2c'], pine: '#071222', lamp: '#8d7640' },
  dawn: { sky: ['#243f80', '#5a5490', '#84607c', '#8c7258'], sun: '#8d6c4c', glow: '#8d7a58', wisp: '#8a7078', far: '#6c6088', near: '#1c2c48', mist: '#7c6a74', rim: '#8c7c70', ground: ['#34505a', '#28404e', '#1c303e'], pine: '#15253a', lamp: '#8d7a48' },
})
const LIGHT: Record<Phase, { x: number; up?: number; top?: number; r: number }> = { day: { x: 500, top: 126, r: 30 }, dusk: { x: 590, up: 418, r: 46 }, dawn: { x: 410, up: 430, r: 36 }, night: { x: 420, top: 132, r: 24 } }
const noise = (x: number, seed: number): number => { const i = Math.floor(x); const t = x - i; const s = t * t * (3 - 2 * t); return rnd(i, seed) * (1 - s) + rnd(i + 1, seed) * s }
// A crest: noise folded over at its middle, so it comes to points, finer folds on coarser ones.
const crest = (x: number, seed: number): number => { let sum = 0; let amp = 0.56; let freq = 1; for (let k = 0; k < 5; k++) { sum += amp * (1 - Math.abs(2 * noise(x * freq, seed + k * 7) - 1)); amp *= 0.46; freq *= 2.13 } return sum }

// From the farthest: how high its foot stands, how tall its crests are, how long a mountain is, its pines.
const RANGES = [
  { base: 348, tall: 180, long: 430, seed: 3, pines: 0 }, { base: 318, tall: 150, long: 360, seed: 41, pines: 0 }, { base: 284, tall: 132, long: 300, seed: 82, pines: 0 },
  { base: 248, tall: 108, long: 260, seed: 127, pines: 5 }, { base: 212, tall: 86, long: 240, seed: 163, pines: 10 }, { base: 180, tall: 54, long: 300, seed: 211, pines: 17 },
] as const
const SPAN = 1700
function rangeY(i: number, x: number): number {
  const { base, tall, long, seed } = RANGES[i] ?? RANGES[0]
  // The ranges open a little in the middle, where the light comes through.
  const open = 1 - 0.34 * Math.exp(-(((x - 640) / 330) ** 2))

  return base + tall * (crest(x / long, seed) - 0.42) * open
}
function rangeD(i: number): string {
  const { pines, seed } = RANGES[i] ?? RANGES[0]
  let d = `M0 60L0 ${n1(-rangeY(i, 0))}`
  if (pines === 0) { for (let x = 8; x <= SPAN; x += 8) d += `L${x} ${n1(-rangeY(i, x))}` } else {
    for (let x = 0, k = 0; x < SPAN; k++) {
      const w = pines * (0.45 + rnd(k, seed) * 0.5)
      const h = pines * (rnd(Math.floor(k / 9), seed + 1) < 0.24 ? 0.25 : 0.8 + rnd(k, seed + 2) * 1.5)
      const y = rangeY(i, x + w / 2)
      d += `L${n1(x)} ${n1(-y + 1)}l${n1(w * 0.3)} ${n1(-h * 0.45)}l${n1(-w * 0.1)} 0L${n1(x + w / 2)} ${n1(-y - h)}l${n1(w * 0.3)} ${n1(h * 0.55)}l${n1(-w * 0.1)} 0`
      x += w
    }
  }

  return `${d}L${SPAN} 60z`
}
// A tall pine close by: boughs that droop, longer towards the ground, never quite even.
function pineD(tall: number, seed: number): string {
  const tiers = Math.round(tall / 8)
  const side = (way: number): string[] => Array.from({ length: tiers }, (_, i) => {
    const t = (i + 1) / tiers
    const w = tall * 0.21 * t ** 0.86 * (0.72 + rnd(seed + i * (way > 0 ? 1 : 2), 9) * 0.5)
    const y = -tall + tall * 0.94 * t

    return `${n1(way * w)} ${n1(y + 2)}Q${n1(way * w * 0.6)} ${n1(y - 1)} ${n1(way * tall * 0.03 * t)} ${n1(y - 1.5)}`
  })
  const right = side(1).map(p => `L${p}`).join('')
  const left = side(-1).reverse().map(p => { const [a = '', b = ''] = p.split('Q'); const [c = '', dd = ''] = b.split(/ (?=-?[\d.]+ -?[\d.]+$)/); return `L${dd}Q${c} ${a}` }).join('')

  return `M0 ${-tall - 6}${right}L2 6H-2${left}z`
}

function svg(phase: Phase, seconds: number): string {
  const ink = INK[phase]
  const at = LIGHT[phase]
  const isNight = phase === 'night'
  const isDim = isNight || phase === 'dusk'
  const wash = foot(`<rect y="-1500" width="100%" height="700" fill="${raw(ink.sky[0])}"/><rect y="-820" width="100%" height="821" fill="url(#s-sky)"/>`)
  const star = (kind: number): string => Array.from({ length: 120 }, (_, i) => i).filter(i => i % 4 === kind).map(i => `M${n1(rnd(i, 3) * 1700)} ${n1(rnd(i, 4) ** 1.3 * 470)}h0`).join('')
  const stars = isNight ? `<g fill="none" stroke="#e8f0ff" stroke-linecap="round"><path stroke-width="1.4" opacity=".5" d="${star(0)}"/><path stroke-width="2" opacity=".75" d="${star(1)}"/><path class="s-tw" stroke-width="2.4" d="${star(2)}"/><path class="s-tw" style="animation-delay:-3s" stroke-width="3" d="${star(3)}"/><path class="s-met" stroke-width="2" d="M1020 70l84-30"/></g>` : ''
  // The lights: curtains hung from a wandering line, green below going violet above, each swaying on its own round.
  const curtain = (k: number): string => {
    const y = (x: number): number => 250 - k * 46 + 44 * Math.sin(x / (210 + k * 40) + k * 2) + 18 * Math.sin(x / 74 + k)
    const tall = (x: number): number => 150 + 50 * Math.sin(x / 130 + k * 3) + k * 16
    const rays = Array.from({ length: 88 }, (_, i) => { const x = -60 + i * 21 + rnd(i, 300 + k) * 16; const high = tall(x) * (0.55 + rnd(i, 303 + k) * 0.6); return `<ellipse cx="${n1(x)}" cy="${n1(y(x) - high * 0.42)}" rx="${n1(12 + rnd(i, 306 + k) * 20)}" ry="${n1(high * 0.62)}"/>` }).join('')

    return `<g class="s-au${k}" fill="url(#s-au${k})">${rays}</g>`
  }
  const aurora = isNight ? [0, 1, 2].map(curtain).join('') + [['#22907a', '#2c5490'], ['#2f9474', '#5a4898'], ['#1f7c8c', '#6a4490']].map(([low = '', high = ''], k) => `<radialGradient id="s-au${k}" cx=".5" cy=".5" r=".5" fx=".5" fy=".82"><stop offset="0" stop-color="${raw(low)}" stop-opacity=".62"/><stop offset=".34" stop-color="${raw(mix(low, high, 0.4))}" stop-opacity=".34"/><stop offset=".72" stop-color="${raw(high)}" stop-opacity=".1"/><stop offset="1" stop-color="${raw(high)}" stop-opacity="0"/></radialGradient>`).join('') : ''
  const disc = `<circle class="s-glow" r="${at.r * 11}" fill="url(#s-glow)"/><circle r="${at.r * 2.6}" fill="url(#s-core)"/><circle r="${at.r}" fill="url(#s-disc)"/>`
  const light = at.top === undefined ? foot(`<g transform="translate(${at.x},${-(at.up ?? 0)})">${disc}</g>`) : `<g transform="translate(${at.x},${at.top})">${disc}</g>`
  // High cloud: long soft strokes laid beside and over each other, a little aslant.
  const WISPS = [[130, 120, 420, 20, 0], [620, 84, 560, 26, 1], [1180, 150, 480, 22, 0], [360, 250, 520, 18, 1], [980, 280, 620, 20, 0], [1500, 230, 420, 24, 1], [760, 190, 360, 14, 0]] as const
  const wispsOf = (lot: number): string => WISPS.filter(one => one[4] === lot).map(([x, y, w, h]) => Array.from({ length: 9 }, (_, i) => { const t = (i - 4) / 4.5; return `<ellipse cx="${n1(x + t * w * 0.42 + (rnd(i, x) - 0.5) * 40)}" cy="${n1(y - t * 16 + (rnd(i, y) - 0.5) * h * 1.5)}" rx="${n1(w * (0.16 + rnd(i, x + 1) * 0.2))}" ry="${n1(h * (0.35 + rnd(i, x + 2) * 0.7) * (1 - Math.abs(t) * 0.5))}" fill="url(#s-wisp)"/>`}).join('')).join('')
  const wisps = [0, 1].map(lot => `<g class="s-w${lot}"${isNight ? ' opacity=".55"' : ''}><g id="s-k${lot}">${wispsOf(lot)}</g><use href="#s-k${lot}" x="-1720"/></g>`).join('')

  const count = RANGES.length
  const ranges = RANGES.map(({ base, tall }, i) => {
    const t = i / (count - 1)
    const body = mix(mix(ink.far, ink.sky[2], 0.3 * (1 - t)), ink.near, t ** 1.15)
    const veil = mix(ink.mist, body, 0.12 + t * 0.5)
    const defs = `<linearGradient id="s-r${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${-base - tall * 0.5}" x2="0" y2="${-base + tall * 0.42 + 40}"><stop offset="0" stop-color="${raw(mix(body, ink.rim, 0.16 * (1 - t)))}"/><stop offset=".34" stop-color="${raw(body)}"/><stop offset="1" stop-color="${raw(veil)}"/></linearGradient>`
    // Mist in the valley before the next range: long banks that slide by, the nearer the faster.
    const bank = Array.from({ length: 7 }, (_, k) => `<ellipse cx="${n1((k + rnd(k, 400 + i)) * 246)}" cy="${n1(-base + 26 + rnd(k, 410 + i) * 22)}" rx="${n1(170 + rnd(k, 420 + i) * 190)}" ry="${n1(13 + rnd(k, 430 + i) * 17)}" fill="url(#s-mist)"/>`).join('')
    const mist = i < count - 1 ? `<g class="s-m${i}" opacity="${n1(0.9 - t * 0.5)}"><g id="s-b${i}">${bank}</g><use href="#s-b${i}" x="-1722"/></g>` : ''

    return { svg: `${defs}<path fill="url(#s-r${i})" d="${rangeD(i)}"/>`, mist }
  })
  // A hut on the fourth range, a bridge to it, and by night its window on the mist.
  const hx = 1236
  const hy = rangeY(3, hx) + 2
  const wood = mix(INK[phase].near, ink.far, 0.3)
  const hut = `<g transform="translate(${hx},${n1(-hy)})"><path fill="${raw(wood)}" d="M-15 6V-10H15V6zM-22-10Q-10-13-7-21H7Q10-13 22-10zM-13-21Q-5-23 0-31Q5-23 13-21z"/><path fill="${raw(isDim ? ink.lamp : mix(ink.lamp, wood, 0.4))}" d="M-9-7h6v7h-6zM3-7h6v7h-6z"/>${isDim ? `<circle r="46" cy="-4" fill="url(#s-lamp)"/>` : ''}</g>`
  const rays = phase === 'day' || phase === 'dawn' ? `<g class="s-ray" fill="url(#s-ray)">${[-0.55, -0.2, 0.12, 0.5, 0.86].map((a, i) => `<path d="M0 0L${n1(Math.tan(a) * 760 - 40 - i * 7)} 760h${n1(80 + i * 12)}z"/>`).join('')}</g><linearGradient id="s-ray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="760"><stop offset="0" stop-color="${raw(ink.glow)}" stop-opacity="0"/><stop offset=".4" stop-color="${raw(ink.glow)}" stop-opacity=".15"/><stop offset="1" stop-color="${raw(ink.glow)}" stop-opacity="0"/></linearGradient>` : ''
  const shafts = rays === '' ? '' : at.top === undefined ? foot(`<g transform="translate(${at.x},${-(at.up ?? 0)})">${rays}</g>`) : `<g transform="translate(${at.x},${at.top})">${rays}</g>`
  const meadowY = (x: number): number => 168 + 12 * Math.sin(x / 260 + 1) + 5 * Math.sin(x / 90) + 30 * Math.exp(-((x / 260) ** 2)) + 34 * Math.exp(-(((x - 1540) / 210) ** 2))
  let meadow = 'M0 0'
  for (let x = 0; x <= WIDE; x += 14) meadow += `L${x} ${n1(-meadowY(x))}`
  const blades = Array.from({ length: 300 }, (_, i) => { const x = rnd(i, 500) * 1700; const h = 5 + rnd(i, 501) * 10; return `M${n1(x)} ${n1(-meadowY(x) + 2)}q${n1(1 + rnd(i, 502) * 2)} ${n1(-h * 0.6)} ${n1(3 + rnd(i, 503) * 4)} ${n1(-h)}` }).join('')
  const pines = [[20, 168], [74, 120], [118, 196], [182, 140], [236, 104], [306, 150], [352, 96], [1424, 110], [1462, 176], [1510, 132], [1556, 200], [1620, 150]].map(([x = 0, tall = 0], i) => `<g class="s-sway" style="animation-delay:-${n1(i * 0.8)}s"><path transform="translate(${x},${n1(-meadowY(x) + 6)})" fill="url(#s-pine)" d="${pineD(tall, i * 31)}"/></g>`).join('')
  // Paper lights let go over the valley, and by day down from the pines' seeds.
  const lights = isDim ? `<g fill="url(#s-lamp2)">${Array.from({ length: 9 }, (_, i) => { const x = 430 + rnd(i, 520) * 900; return `<g class="s-up" style="animation-duration:${34 + Math.round(rnd(i, 521) * 26)}s;animation-delay:-${n1(rnd(i, 522) * 60)}s"><g transform="translate(${n1(x)},${n1(-210 - rnd(i, 523) * 40)}) scale(${n1(0.6 + rnd(i, 524) * 0.7)})"><circle r="17" fill="url(#s-lamp)"/><path fill="${raw(mix(ink.lamp, '#8d8a70', 0.3))}" d="M-4-5q4-3 8 0l-1 9h-6z"/></g></g>` }).join('')}</g>` : ''

  const shown = ranges.map((range, i) => range.svg + (i === 3 ? hut : '') + range.mist).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${slide('s-w0', 1720, 860, 2, seconds % 860)}${slide('s-w1', 1720, 560, 3, seconds % 560)}${[0, 1, 2, 3, 4].map(i => slide(`s-m${i}`, 1722, 420 - i * 66, 4 + i, (seconds + i * 37) % (420 - i * 66))).join('')}${flapCss}
.s-tw{animation:s-tw 5s steps(10,end) infinite}@keyframes s-tw{50%{opacity:.2}}.s-met{opacity:0;animation:s-met 43s linear infinite}@keyframes s-met{0%,97.6%{opacity:0;transform:none}98.3%{opacity:.85}100%{opacity:0;transform:translate(-300px,108px)}}
.s-glow{animation:s-glow 10s steps(40,end) infinite}@keyframes s-glow{50%{opacity:.68}}.s-ray{animation:s-rays 14s steps(70,end) infinite}@keyframes s-rays{50%{opacity:.35;transform:skewX(3deg)}}
${[0, 1, 2].map(k => `.s-au${k}{animation:s-au${k} ${13 + k * 4}s steps(${(13 + k * 4) * 7},end) infinite}@keyframes s-au${k}{0%,100%{transform:none;opacity:.9}35%{transform:translateX(${34 - k * 30}px) skewX(${5 - k * 4}deg);opacity:.5}70%{transform:translateX(${-26 + k * 22}px) skewX(${-4 + k * 3}deg);opacity:1}}`).join('')}
.s-sway{animation:s-sway 6s steps(24,end) infinite}@keyframes s-sway{50%{transform:skewX(-.5deg)}}.s-up{opacity:0;animation:s-up 40s steps(320,end) infinite}@keyframes s-up{0%{opacity:0;transform:none}12%,70%{opacity:1}100%{opacity:0;transform:translate(70px,-360px)}}
.s-crane{animation:s-crane 74s linear -${(seconds + 26) % 74}s infinite}@keyframes s-crane{from{transform:translate(-120px,330px)}60%,to{transform:translate(1720px,210px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${vertical('s-sky', [[0, raw(ink.sky[0])], [0.32, raw(ink.sky[1])], [0.5, raw(ink.sky[2])], [0.62, raw(ink.sky[3])], [1, raw(ink.mist)]])}${round('s-glow', [[0, raw(ink.glow), 0.72], [0.3, raw(ink.glow), 0.36], [0.62, raw(ink.glow), 0.1], [1, raw(ink.glow), 0]])}${round('s-core', [[0, raw(ink.sun), 0.9], [0.4, raw(ink.sun), 0.5], [1, raw(ink.sun), 0]])}${round('s-disc', [[0, raw(ink.sun)], [0.9, raw(ink.sun)], [1, raw(ink.sun), 0]])}${round('s-wisp', [[0, raw(ink.wisp), 0.42], [0.5, raw(ink.wisp), 0.2], [1, raw(ink.wisp), 0]])}${round('s-mist', [[0, raw(ink.mist), 0.85], [0.5, raw(ink.mist), 0.42], [1, raw(ink.mist), 0]])}${round('s-lamp', [[0, raw(ink.lamp), 0.62], [0.4, raw(ink.lamp), 0.2], [1, raw(ink.lamp), 0]])}${vertical('s-pine', [[0, raw(mix(ink.pine, ink.near, 0.5))], [1, raw(mix(ink.pine, ink.ground[1], 0.55))]])}${vertical('s-land', [[0, raw(ink.ground[0])], [0.35, raw(ink.ground[1])], [1, raw(ink.ground[2])]])}
${wash}${stars}${aurora}${light}${wisps}${isNight ? '' : flock(raw(mix(ink.near, ink.sky[1], 0.25)), 's-crane')}${foot(shown)}${shafts}${foot(`${pines}<path fill="none" stroke="${raw(ink.ground[0])}" stroke-width="1.4" d="${blades}"/><path fill="url(#s-land)" d="${meadow}L${WIDE} 0z"/>${lights}`)}</svg>`
}

// --- On the message box: a dark slope, pines, stone lanterns and mist lying low. ---
const PICTURES: Record<string, { w: number; h: number; k: number; draw: (p: Paint, ink: Ink, stage: Stage) => void }> = {
  tall: { w: 26, h: 49, k: 2, draw: (p, ink) => void p.fill((x, y) => Math.abs(x - 13) < 1.2 && y > 42, ink.pine).fill((x, y) => { const t = y / 45; return t < 1 && Math.abs(x - 13) < 12 * t ** 0.85 * (0.62 + 0.38 * ((y / 6.5) % 1)) + 0.9 }, (x, y) => (x > 13 + y * 0.03 ? ink.pine : mix(ink.pine, mix(ink.ground[0], ink.rim, 0.25), 0.9))) },
  young: { w: 18, h: 30, k: 2, draw: (p, ink) => void p.fill((x, y) => Math.abs(x - 9) < 1.2 && y > 25, ink.pine).fill((x, y) => { const t = y / 27; return t < 1 && Math.abs(x - 9) < 8 * t ** 0.85 * (0.62 + 0.38 * ((y / 5) % 1)) + 0.9 }, x => (x > 9.6 ? mix(ink.pine, ink.near, 0.3) : mix(ink.pine, mix(ink.ground[0], ink.rim, 0.4), 0.95))) },
  lantern: { w: 15, h: 22, k: 1.5, draw: (p, ink, { isDark }) => void p.fill((x, y) => y > 19 && Math.abs(x - 7.5) < 5, mix(ink.rim, ink.ground[1], 0.6)).fill((x, y) => y > 13 && y <= 19 && Math.abs(x - 7.5) < 1.6, mix(ink.rim, ink.ground[1], 0.5)).fill((x, y) => y > 6 && y <= 13 && Math.abs(x - 7.5) < 4, mix(ink.rim, ink.ground[1], 0.5)).fill((x, y) => y > 7.5 && y < 12 && Math.abs(x - 7.5) < 2.4, isDark ? '#ffd27a' : ink.lamp).fill((x, y) => y <= 6 && y > 1 && Math.abs(x - 7.5) < 1.2 + y * 1.05, mix(ink.rim, ink.ground[1], 0.35)) },
  reeds: { w: 14, h: 18, k: 1.5, draw: (p, ink, { t }) => { for (let i = 0; i < 5; i++) p.line(7, 18, 7 + (i - 2) * 2.4 + Math.sin(t * 1.4 + i) * 0.9, 3 + Math.abs(i - 2) * 3, 0.7, i % 2 === 0 ? mix(ink.ground[0], ink.rim, 0.5) : mix(ink.ground[0], ink.rim, 0.25)) } },
  stones: { w: 13, h: 12, k: 1.5, draw: (p, ink) => void p.oval(6.5, 10, 6, 2.6, mix(ink.rim, ink.ground[1], 0.65)).oval(6, 6.2, 4, 2, mix(ink.rim, ink.ground[1], 0.5)).oval(6.8, 2.8, 2.4, 1.8, mix(ink.rim, ink.ground[1], 0.35)) },
}
const BIG = [['tall', 0.055], ['young', 0.085], ['lantern', 0.225], ['young', 0.3], ['tall', 0.33], ['tall', 0.7], ['young', 0.735], ['lantern', 0.66], ['young', 0.85], ['tall', 0.875]] as const

function ground(stage: Stage): Spot[] {
  const ink = INK[stage.phase]
  const { wide, t } = stage
  const out: Spot[] = []
  const rgba = (hex: string, a: number): string => `rgba(${[1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)).join(',')},${a.toFixed(2)})`
  const range = (c: string, y: (x: number) => number, step: number): void => {
    let last: Spot | undefined
    for (let x = 0; x < wide; x += step) {
      const edge = Math.min(x + step / 2, wide - x - step / 2) / 84
      const h = Math.round(y(x) * 2) / 2
      if (edge >= 1 && last?.h === h && last.c === c) { last.w += step; continue }
      last = { x, lift: 0, w: Math.min(step, wide - x), h, c: edge >= 1 ? c : rgba(c, Math.max(0, edge) ** 2 * (3 - 2 * Math.max(0, edge))) }
      out.push(last)
    }
  }
  range(mix(ink.ground[0], ink.ground[1], 0.6), x => 33 + 5 * Math.sin(x / 130 + 1) + 2 * Math.sin(x / 47), 12)
  range(mix(ink.ground[1], ink.ground[2], 0.4), x => 21 + 4 * Math.sin(x / 90 + 2.6) + 1.5 * Math.sin(x / 33), 12)
  const taken: [number, number][] = []
  const put = (name: string, x: number): boolean => {
    const { w, h, k, draw } = PICTURES[name] ?? PICTURES.stones!
    if (x - w / 2 < 6 || x + w / 2 > wide - 6 || !stage.clear(x, w * 0.4) || taken.some(([a, b]) => x + w * 0.4 > a && x - w * 0.4 < b)) return false
    taken.push([x - w * 0.4, x + w * 0.4])
    const p = new Paint(w, h, k)
    draw(p, ink, stage)
    out.push(...boxes(p, Math.round(x - w / 2), 3))

    return true
  }
  for (const [name, share] of BIG) for (let k = 0; k < 14; k++) if (put(name, share * wide + (k % 2 === 0 ? 1 : -1) * k * 7)) break
  for (let x = 20, i = 0; x < wide - 10; i++, x += 40 + rnd(i, 21) * 60) put(i % 5 === 3 ? 'stones' : 'reeds', x)
  // Mist in three long low strips that slide past each other.
  for (let i = 0; i < 9; i++) { const w = 90 + rnd(i, 31) * 130; const x = ((rnd(i, 32) * wide + t * (3 + (i % 3) * 2)) % (wide - w - 30)) + 15; for (const [inset, lift, h, a] of [[0, 9, 3, 0.1], [14, 7, 7, 0.1], [34, 5, 11, 0.08]] as const) out.push({ x: x + inset, lift: lift + (i % 3) * 6, w: w - inset * 2, h, c: rgba(ink.mist, a * 1.6) }) }

  return out
}

export const look: Look = { name: 'Sisli dağlar', isSmooth: false, svg, foot: ground }
