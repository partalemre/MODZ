import type { ClientModule, ClientSurface } from 'claude-code'

// The helpers on their way in to the foot scene (hooks/foot-hook.tsx): each comes to its place in a way of its own
// (down under a canopy or a balloon, on a little cloud, falling with a bounce, in hops, flying in on an arc, skidding
// in along the ground, up out of the soil), then stands. A client module of its own so that a frame of the coming is
// one crab's boxes and not the whole scene's: the surface sends each frame's tree whole, and a small one is drawn
// smoothly. The motion goes by the clock, not by frames, so a frame that is late moves further, not later.

type Rect = [x: number, y: number, wide: number, tall: number, color: string, part: string]
/** One helper coming in: its boxes and its size (1 being the grid at DOT points a pixel), its place and the way to the scene's nearer end (points, negative to the left),
 *  which way it comes (`way`, taken in turn) and for how long it has been coming (`age`, milliseconds). */
export type Comer = { id: string; size: number; rects: Rect[]; x: number; lift: number; edge: number; way: number; age: number }
export type ArriveProps = { cols: number; crabs: Comer[] }

/** How long a helper takes to come in, in milliseconds. */
export const ARRIVE_MS = 2600
// It is drawn standing for this long after it lands, while the scene's own module takes it over: the same boxes at
// the same place, so nothing blinks.
const OVERLAP_MS = 500
// As foot-client.tsx's cell, crab and rows: a client module imports nothing of the mod's.
const CELL = { w: 8.4, h: 17 }
const ROWS = 14
const GRID = { w: 30, feet: 26 }
// As foot-client.tsx's: a crab's `size` is the points one pixel of its grid takes.
const DOT = 1
const FRAME_MS = 16
const WAYS = ['glide', 'fall', 'balloon', 'hop', 'fly', 'slide', 'cloud', 'pop'] as const
type Way = (typeof WAYS)[number] | 'rise'
const FROM = { above: 150, side: 240, under: 52 }
const INK = { run: '#B19CF3' }
const DISC = { ch: '⬤', cx: 8.75, cy: 7 }
// The land's own band over the box's edge, in points: the path, the ground at its highest and what grows on it.
const LAND_PT = 30

// `came`: for each helper, the moment it set out by this instance's clock and how it comes.
type Local = { frame: number; ref: { props: ArriveProps; came: Record<string, { at: number; way: Way }> } }
type Covered = { x: number; y: number; columns: number; rows: number; kind: string }
type Surface = ClientSurface<Local> & { isWindowFocused?: boolean; isMotionReduced?: boolean; beneath?: readonly Covered[] }
type Ui = Record<string, any>
type Place = { x: number; lift: number }
// A crab's place with how tall it stands, for what hangs over it.
type Stood = Place & { tall: number }

const cells = (n: number): number => Math.round(n * 1000) / 1000

// Frames counted by the timer: the time, should the surface's realm give none.
let frames = 0
/** The clock the coming goes by, in milliseconds: its own object so that a test can set the time. Where the realm
 *  the surface runs this in keeps the time of day back, the frames counted stand in for it. */
export const arriveClock = {
  now: (): number => {
    const at = Date.now()

    return Number.isFinite(at) && at > 0 ? at : frames * FRAME_MS
  },
}

const half = (n: number): number => Math.round(n * 2) / 2

function ink(ui: Ui, rows: number, box: { key: string; x: number; lift: number; w: number; h: number; c: string }) {
  const { Box } = ui

  // Each edge on a half point, as foot-client.tsx's: a comer moves in half-point steps.
  const [x, lift, wide, high] = [half(box.x), half(box.lift), Math.max(0.5, half(box.w)), Math.max(0.5, half(box.h))]

  return <Box key={box.key} position="absolute" left={cells(x / CELL.w)} top={cells(rows - (lift + high) / CELL.h)} width={cells(wide / CELL.w)} height={cells(high / CELL.h)} backgroundColor={box.c} />
}

// A disc set in type, placed by where its middle lies in its cell (measured in the app).
function glyph(ui: Ui, rows: number, at: Place & { key: string; of: 'disc'; c: string }) {
  const { Box, Text } = ui

  return (
    <Box key={at.key} position="absolute" left={cells((at.x - DISC.cx) / CELL.w)} top={cells(rows - (at.lift - DISC.cy) / CELL.h - 1)} width={2} height={1}>
      <Text color={at.c}>{DISC.ch}</Text>
    </Box>
  )
}

const easeOut = (t: number): number => 1 - (1 - t) ** 3
const easeIn = (t: number): number => t ** 2
// Slow at both ends: something that floats, or is carried.
const ease = (t: number): number => t * t * (3 - 2 * t)
const clamp = (t: number): number => Math.max(0, Math.min(1, t))
// One arc over `t` from 0 to 1: up to `high` and down again.
const arc = (t: number, high: number): number => 4 * high * t * (1 - t)
// How flat a body is pressed at a landing `at`, for a moment `long` either side of it: 1 at the landing, 0 away.
const press = (t: number, at: number, long = 0.035): number => Math.exp(-(((t - at) / long) ** 2))

// Where a crab is on its way in: `dx` along the scene and `dy` over its place, in points, and `tall`, how its body is
// stretched (over 1) or pressed (under 1): it stretches as it falls and gives at each landing. `t` from 0 to 1.
type Motion = { dx: number; dy: number; tall: number }
const STILL: Motion = { dx: 0, dy: 0, tall: 1 }
// A fall's and a hop's landings: when each bounce starts, and how high it goes.
const FALL = { land: 0.4, bounces: [[0.4, 0.68, 15], [0.68, 0.86, 5]] } as const
const HOPS = [[0, 0.24, 30], [0.24, 0.46, 24], [0.46, 0.66, 16], [0.66, 0.82, 9], [0.82, 0.93, 3]] as const
const LANDED = { glide: 0.86, balloon: 0.8, fly: 0.84, cloud: 0.78, slide: 0.74 }

const bounced = (t: number, list: readonly (readonly [number, number, number])[]): number =>
  list.reduce((dy, [from, to, high]) => (t >= from && t < to ? arc((t - from) / (to - from), high) : dy), 0)
const pressed = (t: number, at: readonly number[]): number => 1 - 0.2 * Math.max(0, ...at.map(when => press(t, when)))

function falling(t: number): Motion {
  if (t < FALL.land) return { dx: 0, dy: FROM.above * (1 - easeIn(t / FALL.land)), tall: 1 + 0.1 * (t / FALL.land) }

  return { dx: 0, dy: bounced(t, FALL.bounces), tall: pressed(t, [FALL.land, ...FALL.bounces.map(([, to]) => to)]) }
}

function hopping(t: number, edge: number): Motion {
  const last = HOPS.at(-1)?.[1] ?? 1

  return { dx: edge * (1 - ease(clamp(t / last))), dy: bounced(t, HOPS), tall: pressed(t, HOPS.map(([, to]) => to)) }
}

// Carried down from above: slow at both ends, swaying `sway` points, `drift` points off to the side at first.
function floating(t: number, of: { landed: number; sway: number; drift: number }): Motion {
  const u = clamp(t / of.landed)

  return { dx: of.drift * (1 - ease(u)) + of.sway * Math.sin(Math.PI * 2.5 * u) * (1 - u), dy: FROM.above * (1 - ease(u)), tall: pressed(t, [of.landed]) }
}

// `edge`: the way to the scene's nearer end, in points, negative to the left: nothing is drawn outside the scene.
function arriving(way: Way, t: number, edge: number): Motion {
  const side = Math.sign(edge) * Math.min(FROM.side, Math.abs(edge))
  if (way === 'glide') return floating(t, { landed: LANDED.glide, sway: 14, drift: 0 })
  if (way === 'balloon') return floating(t, { landed: LANDED.balloon, sway: 7, drift: side * 0.25 })
  if (way === 'cloud') return floating(t, { landed: LANDED.cloud, sway: 0, drift: side * 0.4 })
  if (way === 'fall') return falling(t)
  if (way === 'hop') return hopping(t, edge)
  if (way === 'fly') {
    const u = ease(clamp(t / LANDED.fly))

    // A swoop: down past its place's height and up onto it.
    return { dx: side * (1 - u), dy: FROM.above * (1 - u) ** 2 + 18 * Math.sin(Math.PI * u) * (1 - u), tall: pressed(t, [LANDED.fly]) }
  }
  if (way === 'slide') {
    const u = clamp(t / LANDED.slide)

    // It skids a little past its place and steps back.
    return { dx: edge * (1 - easeOut(u)) - Math.sign(edge) * 5 * Math.sin(Math.PI * clamp((t - LANDED.slide) / (1 - LANDED.slide))), dy: 0, tall: 1 - 0.08 * (1 - u) }
  }
  if (way === 'rise') return t < 0.6 ? { ...STILL, dy: -FROM.under + (FROM.under + 14) * easeOut(t / 0.6) } : { ...STILL, dy: 14 * (1 - easeIn((t - 0.6) / 0.4)) }

  // Up out of the ground: past its height, then back onto it.
  return t < 0.5 ? { ...STILL, dy: -FROM.under * 0.7 + (FROM.under * 0.7 + 16) * easeOut(t / 0.5), tall: 1.06 } : { dx: 0, dy: arc(0.5 + 0.5 * clamp((t - 0.5) / 0.4), 16), tall: pressed(t, [0.9]) }
}

// The canopy a gliding helper hangs from: three rows of cloth and two cords, gone as it lands.
function canopy(ui: Ui, rows: number, at: Stood & { key: string }) {
  const top = at.lift + at.tall + 16

  return [
    // The cloth in the scene's own violet, so it shows on a light ground as on a dark one.
    ink(ui, rows, { key: `${at.key}c1`, x: at.x - 13, lift: top + 6, w: 26, h: 4, c: INK.run }),
    ink(ui, rows, { key: `${at.key}c2`, x: at.x - 19, lift: top + 2, w: 38, h: 4, c: INK.run }),
    ink(ui, rows, { key: `${at.key}c3`, x: at.x - 19, lift: top, w: 38, h: 2, c: '#F4F3EE' }),
    ink(ui, rows, { key: `${at.key}c4`, x: at.x - 17, lift: top - 14, w: 1, h: 14, c: 'inactive' }),
    ink(ui, rows, { key: `${at.key}c5`, x: at.x + 16, lift: top - 14, w: 1, h: 14, c: 'inactive' }),
  ]
}

// What comes with a crab on its way in, by its way: the puffs its landings raise, the balloon or cloud that carries
// it, the sparks behind a flight, the soil a rising one throws. Faint things fade by their ink's alpha.
const PUFF = { long: 0.16, c: '214,214,226' }
const puffsAt: Record<string, readonly number[]> = {
  fall: [FALL.land, FALL.bounces[0][1]],
  hop: HOPS.slice(0, 4).map(([, to]) => to),
  glide: [LANDED.glide],
  fly: [LANDED.fly],
  balloon: [LANDED.balloon],
  cloud: [LANDED.cloud],
}

// A landing's dust: two small puffs that spread from the feet, rise a little and fade.
function puffs(ui: Ui, rows: number, at: Place & { key: string; t: number; when: readonly number[] }) {
  return at.when.flatMap((when, n) => {
    const age = (at.t - when) / PUFF.long
    if (age < 0 || age >= 1) return []
    const size = 2.5 + 3 * age

    return [-1, 1].map(side =>
      ink(ui, rows, { key: `${at.key}pf${n}${side}`, x: at.x + side * (7 + 9 * age) - size / 2, lift: at.lift + 1 + 3 * age, w: size, h: size * 0.7, c: `rgba(${PUFF.c},${cells(0.5 * (1 - age))})` }),
    )
  })
}

// The balloon a helper comes down under: it lets go at the landing and the balloon goes up and away.
function balloon(ui: Ui, rows: number, at: Stood & { key: string; t: number }) {
  const gone = clamp((at.t - LANDED.balloon) / (1 - LANDED.balloon))
  const top = at.lift + at.tall + 20 + 90 * easeIn(gone)
  const x = at.x + 14 * gone

  return [
    ...(gone > 0 ? [] : [ink(ui, rows, { key: `${at.key}bs`, x: x - 0.4, lift: at.lift + at.tall - 4, w: 0.8, h: 22, c: 'inactive' })]),
    glyph(ui, rows, { key: `${at.key}bb`, x, lift: top, of: 'disc', c: '#E07BC0' }),
    ink(ui, rows, { key: `${at.key}bh`, x: x - 3.4, lift: top + 1.5, w: 1.6, h: 2.4, c: 'rgba(255,255,255,0.7)' }),
  ]
}

// The little cloud a helper rides down on: it slides out from under it at the landing and thins away.
function cloud(ui: Ui, rows: number, at: Place & { key: string; t: number; side: number }) {
  const gone = clamp((at.t - LANDED.cloud) / (1 - LANDED.cloud))
  const x = at.x - at.side * 46 * ease(gone)
  const puff = (n: number, dx: number, up: number, wide: number) =>
    ink(ui, rows, { key: `${at.key}cl${n}`, x: x + dx - wide / 2, lift: at.lift - 3 + up, w: wide, h: 5, c: `rgba(236,236,244,${cells(0.85 * (1 - gone))})` })

  return [puff(0, 0, 0, 34), puff(1, -6, 4, 16), puff(2, 7, 3.5, 13)]
}

// The sparks a flying helper leaves behind it: where it was a few moments ago, each fainter.
function sparks(ui: Ui, rows: number, at: { key: string; t: number; edge: number; x: number; lift: number }) {
  if (at.t >= LANDED.fly) return []

  return [1, 2, 3, 4].map(n => {
    const was = arriving('fly', Math.max(0, at.t - n * 0.035), at.edge)

    return ink(ui, rows, { key: `${at.key}sp${n}`, x: at.x + was.dx - 1, lift: at.lift + was.dy + 16, w: 2, h: 2, c: `rgba(242,222,122,${cells(0.8 - n * 0.17)})` })
  })
}

// The soil a helper throws as it comes up out of the ground: four specks, each on an arc of its own.
function soil(ui: Ui, rows: number, at: Place & { key: string; t: number }) {
  const age = at.t / 0.55
  if (age >= 1) return []

  return [-2, -1, 1, 2].map(n => ink(ui, rows, { key: `${at.key}so${n}`, x: at.x + n * 9 * age, lift: at.lift + arc(age, 10 + 4 * Math.abs(n)), w: 2, h: 2, c: `rgba(150,120,96,${cells(1 - age)})` }))
}

function extras(ui: Ui, rows: number, at: Stood & { key: string; way: Way; t: number; edge: number; off: Motion }) {
  const feet = { key: at.key, x: at.x, lift: at.lift, tall: at.tall, t: at.t }
  const body = { ...feet, x: at.x + at.off.dx, lift: at.lift + at.off.dy }
  const dust = at.way === 'slide' && at.t < LANDED.slide ? [ink(ui, rows, { key: `${at.key}sk`, x: body.x + Math.sign(at.edge) * 14 - 3, lift: at.lift + 1, w: 6, h: 3, c: `rgba(${PUFF.c},${cells(0.45 * (1 - at.t / LANDED.slide))})` })] : []
  if (at.way === 'glide' && at.t < 0.94) return [...canopy(ui, rows, body), ...puffs(ui, rows, { ...feet, when: puffsAt.glide ?? [] })]
  if (at.way === 'balloon') return [...balloon(ui, rows, body), ...puffs(ui, rows, { ...feet, when: puffsAt.balloon ?? [] })]
  if (at.way === 'cloud') return [...cloud(ui, rows, { ...body, side: Math.sign(at.edge) }), ...puffs(ui, rows, { ...feet, when: puffsAt.cloud ?? [] })]
  if (at.way === 'fly') return [...sparks(ui, rows, { ...feet, edge: at.edge }), ...puffs(ui, rows, { ...feet, when: puffsAt.fly ?? [] })]
  if (at.way === 'pop') return soil(ui, rows, feet)

  // A hop's dust is raised where it lands, not at its place.
  return [...dust, ...puffs(ui, rows, { ...feet, x: at.way === 'hop' ? body.x : at.x, when: puffsAt[at.way] ?? [] })]
}


// One helper as it comes: its boxes stretched or pressed about its feet, and what comes with it.
function coming(ui: Ui, crab: Comer, at: { way: Way; t: number }) {
  const off = at.t < 1 ? arriving(at.way, at.t, crab.edge) : STILL
  const wide = 1 / Math.sqrt(off.tall)
  const dot = DOT * crab.size
  const body = crab.rects.map(([x, y, w, tall, c], i) =>
    ink(ui, ROWS, { key: `${crab.id}-${i}`, x: crab.x + off.dx + (x - GRID.w / 2) * dot * wide, lift: crab.lift + off.dy + (GRID.feet - y - tall) * dot * off.tall, w: w * dot * wide, h: tall * dot * off.tall, c }),
  )

  return at.t < 1 ? [...extras(ui, ROWS, { key: crab.id, x: crab.x, lift: crab.lift, tall: GRID.feet * dot, way: at.way, t: at.t, edge: crab.edge, off }), ...body] : body
}

// Whether the person has scrolled up: lines of the conversation lie across the land's band. At the conversation's
// very foot the app reports only its own empty band, as wide as the scene (seen in the app, 2026-12-07): no words.
const isScrolledUp = (surface: Surface, cols: number): boolean =>
  (surface.beneath ?? []).some(shape => shape.kind === 'conversation' && shape.columns < cols - 1 && (ROWS - shape.y - shape.rows) * CELL.h < LAND_PT)

const isComing = (ref: Local['ref'], now: number): boolean => ref.props.crabs.some(crab => now - (ref.came[crab.id]?.at ?? now) < ARRIVE_MS + OVERLAP_MS)

function seat(props: ArriveProps, surface: Surface): Local {
  const state: Local = { frame: 0, ref: { props, came: {} } }
  surface.setState(state)
  surface.every(FRAME_MS, () => {
    const cur = surface.state
    frames += 1
    if (cur === undefined || surface.isWindowFocused === false) return
    if (isComing(cur.ref, arriveClock.now())) surface.setState({ ...cur, frame: cur.frame + 1 })
  })

  return state
}

const Arrive: ClientModule<ArriveProps, Local> = (props, surface: Surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const cols = surface.columns || props.cols
  const { ref } = surface.state ?? seat(props, surface)
  const now = arriveClock.now()
  ref.props = props
  // A helper first seen sets out now, less the time it has been coming: up from under the box when the person has
  // scrolled up, else in the way its turn gives it.
  for (const crab of props.crabs) ref.came[crab.id] ??= { at: now - crab.age, way: isScrolledUp(surface, cols) ? 'rise' : (WAYS[crab.way % WAYS.length] ?? 'fall') }

  return (
    <Box width={cols} height={ROWS}>
      {surface.isMotionReduced === true
        ? null
        : props.crabs.map(crab => {
            const came = ref.came[crab.id]
            const age = now - (came?.at ?? now)

            return came === undefined || age >= ARRIVE_MS + OVERLAP_MS ? null : coming(ui, crab, { way: came.way, t: age / ARRIVE_MS })
          })}
    </Box>
  )
}

export default Arrive
