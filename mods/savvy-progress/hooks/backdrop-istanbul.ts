import { SEA, isLampLit, lampOf } from './backdrop-land'
import { loopIn, n0, n1, rnd, times } from './shore-draw'
import { box, disc, dome, line, oval, sheet, spire } from './shore-shapes'
import type { Sheet } from './shore-shapes'
import { isWhite } from './sun'
import type { Sky } from './sun'

// Istanbul over the water (backdrop-scene.ts), as from the shore at Salacak: the old city with its two great mosques and
// the palace on the point, the Golden Horn's mouth, the Galata Tower over its houses, the little mosque by the bridge, the
// bridge to the near side; the Maiden's Tower on its rock, and a ferry between. One light from the upper left: what it
// falls on is one tone, what it leaves the other. Px: x from the window's left, heights up from the water's line.

// Where things stand. The sun goes down behind the old city (backdrop-light.ts), and the chat's words start at 382.
const OLD = { from: 40, to: 940 }
const GALATA = { from: 1052, to: 1322, tower: 1176 }
const BRIDGE = { from: 1300, near: 1392, far: 1846, to: 1990, deck: 60, tall: 150 }

// Layers from the back.
const AT = { haze: 0, hill: 1, trees: 2, back: 3, body: 4, shade: 5, roof: 6, lit: 7, front: 8, lamps: 9 } as const

// --- The mosques. ---

// A minaret: its shaft, its galleries, its cone of lead and its tip.
type Minaret = { x: number; tall: number; wide?: number; galleries?: number; layer?: number }
function minaret(to: Sheet, { x, tall, wide = 4.2, galleries = 2, layer = AT.front }: Minaret, up: number): void {
  to.add(layer, 'stone0', box(x - wide / 2, up, wide, tall), ...times(galleries, i => box(x - wide / 2 - 1.2, up + tall * (0.58 + 0.2 * i), wide + 2.4, 2.2)))
  to.add(layer + 0.1, 'stone1', box(x + wide * 0.1, up, wide * 0.4, tall))
  to.add(layer + 0.1, 'dome1', spire(x, up + tall, wide + 1, 13), box(x - 0.4, up + tall + 12, 0.8, 4))
}

// A great dome on its drum, lit on the left, with its finial.
function cupola(to: Sheet, x: number, up: number, r: number, tall: number, layer: number = AT.roof): void {
  to.add(layer, 'dome1', dome(x, up, r, tall))
  to.add(layer + 0.1, 'dome0', `M${n1(x - r)} ${n1(-up)}a${n1(r)} ${n1(tall)} 0 0 1 ${n1(r)} ${n1(-tall)}q${n1(-r * 0.12)} ${n1(tall * 0.5)} ${n1(r * 0.1)} ${n1(tall)}z`)
  if (r > 8) to.add(layer, 'lamp', box(x - 0.6, up + tall - 0.5, 1.2, 5), disc(x, up + tall + 5, 1.3))
}

// A wall with its right end in shade and a row of arched windows, which glow when the lamps are lit.
function wall(to: Sheet, at: { x: number; up: number; wide: number; tall: number; windows?: number; isRose?: boolean }, isLit: boolean): void {
  const { x, up, wide, tall, windows = 0, isRose = false } = at
  to.add(AT.body, isRose ? 'rose0' : 'stone0', box(x - wide / 2, up, wide, tall))
  to.add(AT.shade, isRose ? 'rose1' : 'stone1', box(x + wide * 0.3, up, wide * 0.2, tall))
  if (windows > 0) to.add(AT.lit, isLit ? 'lamp' : 'dome1', ...times(windows, i => `M${n1(x - wide / 2 + (wide * (i + 0.5)) / windows - 1)} ${n1(-up - tall * 0.28)}v${n1(-tall * 0.34)}a1 1 0 0 1 2 0v${n1(tall * 0.34)}z`))
}

// Sultanahmet: six minarets, and domes that come down from the great one like steps.
function blueMosque(to: Sheet, x: number, up: number, isLit: boolean): void {
  for (const [dx, tall] of [[-34, 92], [34, 92]] as const) minaret(to, { x: x + dx, tall, layer: AT.back }, up)
  wall(to, { x, up, wide: 132, tall: 20, windows: 17 }, isLit)
  wall(to, { x, up: up + 20, wide: 92, tall: 13, windows: 11 }, isLit)
  wall(to, { x, up: up + 33, wide: 52, tall: 12, windows: 9 }, isLit)
  for (const dx of [-54, -42, 42, 54]) cupola(to, x + dx, up + 20, 6, 6)
  for (const dx of [-32, 32]) cupola(to, x + dx, up + 32, 14, 13)
  for (const dx of [-29, 29]) cupola(to, x + dx, up + 45, 4, 6, AT.lit)
  cupola(to, x, up + 45, 26, 23, AT.lit)
  for (const [dx, tall] of [[-88, 76], [-64, 98], [64, 98], [88, 76]] as const) minaret(to, { x: x + dx, tall, galleries: tall > 80 ? 3 : 2 }, up)
}

// Ayasofya: rose walls, great buttresses, the flatter and wider dome, four stout minarets.
function ayasofya(to: Sheet, x: number, up: number, isLit: boolean): void {
  wall(to, { x, up, wide: 124, tall: 24, windows: 13, isRose: true }, isLit)
  wall(to, { x, up: up + 24, wide: 84, tall: 16, windows: 8, isRose: true }, isLit)
  for (const dx of [-47, 47]) cupola(to, x + dx, up + 24, 11, 9)
  for (const dx of [-36, 36]) {
    to.add(AT.lit, 'rose0', box(x + dx - 7, up, 14, 44))
    to.add(AT.lit + 0.1, 'rose1', box(x + dx + 2, up, 5, 44))
  }
  to.add(AT.body, 'rose0', box(x - 30, up + 40, 60, 9))
  to.add(AT.lit, isLit ? 'lamp' : 'dome1', ...times(13, i => box(x - 27 + i * 4.3, up + 42, 1.8, 5)))
  cupola(to, x, up + 49, 31, 21, AT.lit)
  for (const [dx, tall] of [[-76, 78], [-60, 84], [60, 84], [76, 78]] as const) minaret(to, { x: x + dx, tall, wide: 5.6, galleries: 1 }, up)
}

// Topkapi on the point: trees, long low roofs with their chimneys, and the Tower of Justice over them.
function palace(to: Sheet, x: number, up: number, isLit: boolean): void {
  for (const [dx, wide, tall] of [[-62, 40, 11], [-18, 38, 14], [30, 48, 11]] as const) {
    wall(to, { x: x + dx, up, wide, tall, windows: Math.round(wide / 7) }, isLit)
    to.add(AT.roof, 'dome1', `M${n1(x + dx - wide / 2 - 2)} ${n1(-up - tall)}l5-6h${n1(wide - 6)}l5 6z`)
  }
  to.add(AT.roof, 'stone1', ...times(7, i => box(x - 44 + i * 8, up + 16, 2.4, 9)))
  to.add(AT.lit, 'stone0', box(x + 2, up, 13, 42))
  to.add(AT.lit + 0.1, 'stone1', box(x + 10, up, 5, 42))
  to.add(AT.lit + 0.1, isLit ? 'lamp' : 'dome1', ...[4.5, 8.5, 12].map(dx => box(x + dx, up + 32, 1.8, 7)))
  to.add(AT.lit + 0.1, 'dome1', spire(x + 8.5, up + 42, 16, 24))
}

// A mosque far up the Horn, one tone in the haze.
function farMosque(to: Sheet, x: number, size: number): void {
  const up = 26 * size
  to.add(AT.haze, 'isle0', `M${n1(x - 150 * size)} 0q${n1(70 * size)} ${n1(-up * 1.2)} ${n1(150 * size)} ${n1(-up * 1.1)}t${n1(150 * size)} ${n1(up * 1.1)}z`)
  to.add(AT.haze, 'isle0', box(x - 30 * size, up * 0.9, 60 * size, 16 * size), box(x - 18 * size, up * 0.9, 36 * size, 27 * size), dome(x, up * 0.9 + 26 * size, 18 * size, 17 * size))
  to.add(AT.haze, 'isle0', ...[-44, -32, 32, 44].flatMap(dx => [box(x + dx * size - 1, up * 0.8, 2, 58 * size), spire(x + dx * size, up * 0.8 + 58 * size, 3, 8 * size)]))
}

// --- The old city's ridge: gardens, sea walls and low roofs between the monuments. ---

const ridgeAt = (x: number): number => {
  const t = (x - OLD.from) / (OLD.to - OLD.from)
  const ends = Math.min(1, t / 0.16) * Math.min(1, (1 - t) / 0.09)

  return Math.max(0, ends) ** 0.6 * (24 + 5 * Math.sin(x / 71) + 3 * Math.sin(x / 29))
}
const ridge = (from: number, to: number, high: (x: number) => number): string => {
  const count = Math.round((to - from) / 22)

  return `M${from} 0${times(count + 1, i => `L${n1(from + ((to - from) * i) / count)} ${n1(-high(from + ((to - from) * i) / count))}`).join('')}V0z`
}
// A house seen end on or along, its roof over it; some of its windows lit.
type Light = { isLit: boolean; isSmall: boolean }
function house(to: Sheet, at: { x: number; up: number; wide: number; tall: number; seed: number }, { isLit, isSmall }: Light): void {
  const { x, up, wide, tall, seed } = at
  const isRose = rnd(seed, 51) < 0.45
  const layer = AT.back + 0.3
  to.add(layer, isRose ? 'rose0' : 'stone0', box(x, up, wide, tall))
  to.add(layer, isRose ? 'rose1' : 'stone1', box(x + wide * 0.68, up, wide * 0.32, tall))
  to.add(layer, 'roof', `M${n1(x - 1)} ${n1(-up - tall)}l2-3h${n1(wide - 2)}l2 3z`)
  const [across, down] = [Math.max(1, Math.floor(wide / 5)), Math.max(1, Math.floor(tall / 7))]
  if (isSmall) return
  // A floor's windows are one stroke in pieces; by lamplight a row begins later or ends sooner, so not every one is lit.
  const isOn = (row: number, end: number): number => (isLit ? Math.floor(rnd(seed + row, 52 + end) * 2.2) : 0)
  const rows = times(down, i => ({ y: up + tall - 4.1 - i * 7, from: isOn(i, 0), to: across - isOn(i, 7) })).filter(row => row.to > row.from)
  to.draw(layer + 0.2, isLit ? 'lamp' : 'dome1', { wide: 2.8, dash: '1.7 3.3' }, ...rows.map(row => `M${n1(x + 1.8 + row.from * 5)} ${n1(-row.y)}h${n1((row.to - row.from) * 5 - 3.3)}`))
}

function oldCity(to: Sheet, light: Light): void {
  const { isLit } = light
  to.add(AT.hill, 'isle2', ridge(OLD.from, OLD.to, ridgeAt))
  const gardens = times(74, i => ({ x: OLD.from + 24 + i * 11.2, up: ridgeAt(OLD.from + 24 + i * 11.2) + rnd(i, 53) * 3, r: rnd(i, 54) }))
  to.rounds(AT.trees, 'pine1', ...gardens.map(({ x, up, r }) => ({ x, up: up - 2, r: 5 + r * 4 })))
  to.rounds(AT.trees + 0.1, 'pine0', ...gardens.map(({ x, up, r }) => ({ x: x - 2, up: up + 1, r: 3 + r * 3 })))
  for (const [from, to_] of [[96, 418], [616, 628], [786, 800]] as const)
    for (let x = from, i = from; x < to_; i += 1) {
      const wide = 9 + rnd(i, 55) * 9
      house(to, { x, up: ridgeAt(x) * (0.45 + rnd(i, 56) * 0.4), wide, tall: 8 + rnd(i, 57) * 8, seed: i }, light)
      x += wide + 1 + rnd(i, 58) * 5
    }
  blueMosque(to, 520, 20, isLit)
  ayasofya(to, 706, 21, isLit)
  palace(to, 862, 24, isLit)
  // The sea walls along the water, a tower here and there.
  to.add(AT.front, 'stone1', box(OLD.from + 20, 0, OLD.to - OLD.from - 44, 5.5), ...times(13, i => box(OLD.from + 40 + i * 64, 0, 9, 10)))
}

// --- Galata, and the shore up to the bridge. ---

const hillAt = (x: number): number => {
  const t = (x - GALATA.from) / (GALATA.to - GALATA.from)

  return 44 * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.8
}
function galata(to: Sheet, light: Light): void {
  const { isLit } = light
  to.add(AT.hill, 'isle2', ridge(GALATA.from, GALATA.to, hillAt))
  // Three rows of houses up the hill, the far ones first.
  for (const [row, share] of [0.86, 0.5, 0.06].entries())
    for (let x = GALATA.from + 8 + row * 2, i = row * 40; x < GALATA.to - 14; i += 1) {
      const wide = 10 + rnd(i, 61) * 8
      const tall = 13 + rnd(i, 62) * 11
      if (rnd(i, 63) > 0.1) house(to, { x, up: hillAt(x + wide / 2) * share, wide, tall, seed: 200 + i }, light)
      else to.add(AT.back + 0.3, 'pine0', disc(x + wide / 2, hillAt(x) * share + 6, 7))
      x += wide + 0.5
    }
  const [x, up] = [GALATA.tower, hillAt(GALATA.tower) - 4]
  to.add(AT.body, 'stone0', `M${x - 14} ${n1(-up)}l1.6-62h24.8l1.6 62z`, box(x - 15.5, up + 62, 31, 4), box(x - 11, up + 66, 22, 15), box(x - 13, up + 81, 26, 3))
  to.add(AT.shade, 'stone1', `M${x + 4} ${n1(-up)}v-62h8.4l1.6 62z`, box(x + 4, up + 62, 11.5, 4), box(x + 4, up + 66, 7, 15), box(x + 4, up + 81, 9, 3))
  to.add(AT.roof, 'dome1', spire(x, up + 84, 29, 33), box(x - 0.6, up + 116, 1.2, 8))
  to.add(AT.roof + 0.1, 'dome0', `M${x - 14.5} ${n1(-up - 84)}l14.5-33 1 33z`)
  to.add(AT.lit, isLit ? 'lamp' : 'dome1', ...times(5, i => `M${n1(x - 9.4 + i * 4.3)} ${n1(-up - 68)}v-7a1 1 0 0 1 2.2 0v7z`), ...[16, 30, 44].flatMap(h => [box(x - 7, up + h, 2.2, 4.5), box(x + 1, up + h + 4, 2.2, 4.5)]))
}

function bridge(to: Sheet, light: Light): void {
  const { isLit } = light
  const { from, near, far, to: end, deck, tall } = BRIDGE
  // The near side's hills, as far as the widest window goes.
  const side = (x: number): number => Math.min(1, Math.max(0, (x - 1900) / 260)) ** 0.8 * (64 + 14 * Math.sin(x / 190) + 6 * Math.sin(x / 67))
  to.add(AT.haze, 'isle0', `M1010 0q160-40 330-34t300-10 330 12 420-8 800 6V0z`)
  to.add(AT.hill, 'isle2', ridge(1900, 3200, side))
  to.rounds(AT.trees, 'pine1', ...times(70, i => ({ x: 1960 + i * 18, up: side(1960 + i * 18) * (0.3 + rnd(i, 64) * 0.7), r: 6 + rnd(i, 65) * 6 })))
  times(44, i => house(to, { x: 1980 + i * 27, up: side(1980 + i * 27) * (0.1 + rnd(i, 66) * 0.6), wide: 12 + rnd(i, 67) * 8, tall: 11 + rnd(i, 68) * 8, seed: 400 + i }, light))
  // Deck, towers and cables.
  const mid = (near + far) / 2
  const sag = (x: number): number => deck + 9 + (tall - deck - 12) * ((x - mid) / ((far - near) / 2)) ** 2
  to.add(AT.back, 'stone1', box(from, deck - 4, end - from, 4.5), ...[1322, 1370, 1880, 1912].map(x => box(x, 0, 4, deck - 2)))
  to.draw(AT.back, 'stone1', { wide: 0.8, alpha: 0.7 }, ...times(30, i => near + 14 + i * 14).filter(x => x < far - 6).map(x => line(x, deck, x, sag(x))))
  to.draw(AT.back, 'stone0', { wide: 1.8 }, `M${near} ${-tall + 2}Q${mid} ${-(2 * (deck + 9) - tall + 2)} ${far} ${-tall + 2}M${near} ${-tall + 2}L${from + 6} ${-deck}M${far} ${-tall + 2}L${end - 6} ${-deck}`)
  for (const x of [near, far]) {
    to.add(AT.back + 0.1, 'stone0', box(x - 5, 0, 4, tall), box(x + 3, 0, 4, tall), ...[30, 92, 128].map(up => box(x - 5, up, 12, 3.5)))
    to.add(AT.back + 0.2, 'stone1', box(x + 5, 0, 2, tall))
  }
  if (isLit) to.add(AT.lamps, 'lamp', ...times(Math.floor((end - from) / 21), i => disc(from + 8 + i * 21, deck + 2, 1.5)), ...[near, far].map(x => disc(x + 1, tall + 3, 2)))
}

// The little mosque at the water's edge before the bridge.
function ortakoy(to: Sheet, isLit: boolean): void {
  const x = 1346
  to.add(AT.front, 'stone0', box(x - 30, 0, 60, 4), box(x - 16, 4, 32, 30))
  to.add(AT.front + 0.1, 'stone1', box(x + 7, 4, 9, 30), box(x + 16, 0, 14, 4))
  to.add(AT.front + 0.2, isLit ? 'lamp' : 'dome1', ...[-12, -5, 2].flatMap(dx => [`M${x + dx} -8v-9a2 2 0 0 1 4 0v9z`, `M${x + dx} -22v-6a2 2 0 0 1 4 0v6z`]))
  cupola(to, x, 34, 14, 14, AT.front + 0.3)
  for (const dx of [-22, 22]) minaret(to, { x: x + dx, tall: 56, wide: 3, galleries: 1 }, 4)
}

/** The far shore, its feet in the water's line; lit by its own lamps when it is dark. `isSmall`: seen in the panel's
 *  little picture, where a house's windows are finer than a pixel and are left out. */
export function farShore(sky: Sky, isSmall = false): string {
  const to = sheet()
  const isLit = isLampLit(sky)
  const light = { isLit, isSmall }
  farMosque(to, 1012, 0.9)
  oldCity(to, light)
  galata(to, light)
  bridge(to, light)
  ortakoy(to, isLit)

  return `<g transform="translate(0,${-SEA})">${to.svg()}</g>`
}
/** The town's lamps on the water, in two lots that glimmer by turns; none by day. */
export const shimmer = (sky: Sky): string =>
  !isLampLit(sky) ? '' : [0, 1].map(lot => `<path class="b-road s-lamp" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".5"${lot === 0 ? '' : ' style="animation-delay:-1s"'} d="${times(46, i => (i % 2 === lot ? `M${n0(90 + rnd(i, 71) * 1260)} ${n0(-SEA + 4 + rnd(i, 72) * 15)}h${n0(4 + rnd(i, 73) * 8)}` : '')).join('')}"/>`).join('')

// --- The Maiden's Tower, near, on its rock in the strait. ---

const MAIDEN = { x: 1004, down: 44 }
/** The Maiden's Tower on its rock. */
export function maidenTower(sky: Sky): string {
  const to = sheet()
  const isLit = isLampLit(sky)
  const glass = isLit ? 'lamp' : 'dome1'
  const roof = isWhite(sky) ? 'sand1' : 'roof'
  to.add(0, 'sea2', oval(0, -5, 86, 6))
  to.add(1, 'belly', `M-74 4q10-12 26-11h96q18 0 26 11z`)
  to.add(2, 'house', box(-58, 4, 112, 11), box(-46, 15, 50, 21), box(36, 15, 14, 13))
  to.add(3, 'stone1', box(-58, 4, 112, 3), box(-8, 15, 12, 21), box(45, 15, 5, 13))
  to.add(3, roof, 'M-50-36l9-9h37l9 9z', 'M33-28l10-8 10 8z')
  to.add(4, glass, ...[-41, -31, -21].map(x => `M${x}-20v-8a2 2 0 0 1 4 0v8z`))
  // The tower itself: a square shaft, the gallery, the lantern room under its dome, the flag.
  to.add(5, 'house', box(2, 15, 26, 52), box(-1, 67, 32, 4), box(5, 71, 20, 14), box(3, 85, 24, 2.5))
  to.add(6, 'stone1', box(18, 15, 10, 52), box(20, 67, 11, 4), box(18, 71, 7, 14))
  to.add(7, glass, ...[24, 42].map(up => `M12-${up}v-7a2 2 0 0 1 4 0v7z`), ...[7.5, 13, 18.5].map(x => box(x, 73, 3.6, 9)))
  to.add(7, 'dome1', `M4-87.5q2-12 11-15 9 3 11 15z`)
  to.add(8, 'dome0', `M4-87.5q2-12 11-15-1 8-3 15z`)
  to.add(8, 'iron', box(14.3, 102, 1.4, 21))
  to.add(9, 'roof', 'M15.7-123h14v9h-14z')

  return `<g transform="translate(${MAIDEN.x},${-SEA + MAIDEN.down})">${to.svg()}<path class="s-foam" fill="none" stroke-width="1.6" stroke-linecap="round" opacity=".7" d="M-82 2h26m12 3h40m14-2h34m8-2h20"/></g>`
}

/** The lamp of the Maiden's Tower with its beam, when it is lit. */
export const maidenLamp = (sky: Sky, isWorking: boolean): string => (isLampLit(sky) || isWorking ? lampOf({ x: MAIDEN.x + 15, up: SEA - MAIDEN.down + 78 }, isLampLit(sky)) : '')

// --- The ferry. ---

const FERRY = { seconds: 420, late: 190, down: 15 }
/** A city ferry on its way over, `seconds` placing it, its smoke behind it. */
export function ferry(sky: Sky, seconds: number): string {
  if (sky.weather === 'storm' || (sky.weather === 'fog' && sky.phase === 'night')) return ''
  const to = sheet()
  const isLit = isLampLit(sky)
  const pane = isLit ? 'lamp' : 'sea2'
  to.add(0, 'iron', 'M-60 4h116l6-11h-126z')
  to.add(1, 'house', 'M-64-7h132l4-6h-138z', box(-54, 13, 104, 11), box(-46, 26, 82, 10), box(16, 38, 15, 9))
  to.add(2, 'stone1', box(-56, 24, 108, 2), box(-48, 36, 86, 2), box(14, 47, 19, 1.6))
  to.add(3, pane, ...times(16, i => box(-50 + i * 6.3, 16, 3.8, 5)), ...times(12, i => box(-42 + i * 6.3, 28.5, 3.8, 5)), box(18, 40.5, 11, 4))
  to.add(4, 'lamp', box(-14, 38, 11, 15))
  to.add(5, 'iron', box(-14.5, 51, 12, 5), box(24, 48, 1, 12), box(-40, 38, 1, 12))
  to.add(5, 'roof', 'M-39-50h8v5h-8z')
  const puffs = times(3, i => `<path class="b-smoke s-lit" fill="none" stroke-width="8" stroke-linecap="round" opacity="0" style="animation-delay:-${i * 2}s" d="M-9-60h0"/>`).join('')

  return `<g class="b-ferry" style="animation-delay:-${(seconds + FERRY.late) % FERRY.seconds}s"><g transform="translate(0,${-SEA + FERRY.down}) scale(.82)">${puffs}<g class="b-bob">${to.svg()}</g><path class="s-foam" fill="none" stroke-width="1.8" stroke-linecap="round" opacity=".7" d="M-122 5h44m-28-4h36m150 4h18"/></g></g>`
}
export const ferryCss = `.b-ferry{${loopIn('b-ferry', FERRY.seconds, 1)}}@keyframes b-ferry{from{transform:translateX(-120px)}to{transform:translateX(1760px)}}`
