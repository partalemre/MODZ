// The foot scene in the surface's own boxes (hooks/foot-hook.tsx lays it): the land, what grows on it, the plan and
// every crab. It is drawn by the hook and needs nothing loaded, so it is there whatever becomes of the scene's Clients.
// Where they run, they move it and open its cards; where they do not (the owner's laptop, a whole evening, 2026-12-24),
// the hook draws it a beat on now and then. The parts are drawn by the Clients' own
// modules, called here by hand.
import { signOver } from './foot-client'
import type { FootCrab, FootProps, FootRect } from './foot-client'
import Far from './foot-far'
import type { GroundProps } from './foot-far'
import { BEATS, crabFrame } from './foot-gait'
import { FOOT_CELL, cellWidth, screenScale } from './foot-grain'
import { cells, ink } from './foot-ink'
import type { InkBox } from './foot-ink'
import { FOOT_ROWS, GRID, crabGround, dotFor } from './foot-lay'
import Life from './foot-life'
import type { LifeProps } from './foot-life'
import { shadows } from './foot-light'
import Near from './foot-near'
import Plan from './foot-plan'
import type { PlanProps } from './foot-plan'
import { covering } from './foot-sprite'
import type { SpriteBox } from './foot-sprite'
import { walkedTo } from './foot-walk'
import type { Inks } from './shore-ink'
import { rgbOf } from './sky-palette'

type Ui = Record<string, any>
type Node = { type?: unknown; props?: Record<string, any>; children?: unknown }
/** A box of the scene as the surface is told it: its key says what it is part of; `size`: the characters it takes. */
type Part = { key: string; node: unknown; size: number }

const ROWS = FOOT_ROWS.rest

const childrenOf = (node: Node): unknown[] => [node.children, node.props?.children].flat(9).filter(child => typeof child === 'object' && child !== null)

const sizeOf = (nodes: unknown): number => JSON.stringify(nodes)?.length ?? 0
const part = (key: string, node: unknown): Part => ({ key, node, size: sizeOf(node) + 1 })

// Each layer as last worked out, by its place, and what it was worked out by: a beat of the scene changes the crabs at
// work and what lives on the land, and nothing else of it is laid out again.
const kept = new Map<string, { by: string; parts: Part[] }>()
function once(place: string, facts: unknown, draw: () => Part[]): Part[] {
  const by = JSON.stringify([cellWidth(), screenScale(), facts])
  const last = kept.get(place)
  if (last?.by === by) return last.parts
  const parts = draw()
  kept.set(place, { by, parts })

  return parts
}

// What a Client's module draws, without its surface: its boxes, each with its key. `state`: the module's own, if any.
function partsOf(ui: Ui, module: unknown, props: unknown, state?: unknown): Part[] {
  const surface = { elements: ui, state, columns: 0, rows: ROWS, beneath: [], isWindowFocused: true, isMotionReduced: true, setState: (state: unknown) => void (surface.state = state), every: () => () => undefined, onPointer: () => () => undefined, post: () => undefined }
  const tree = (module as (props: unknown, surface: unknown) => unknown)(props, surface) as Node

  return childrenOf(tree).map(node => part(String((node as Node).props?.key ?? (node as { key?: unknown }).key ?? ''), node))
}

// --- The land. ------------------------------------------------------------------------------------------------

// The sand the crabs stand on is the backdrop's beach going on (foot-ground.ts), solid, so the conversation's words pass
// out of sight behind it. Its back is a low dune, which shows only where the message box has grown up over the beach.
const DUNE = { base: 31, waves: [[7, 140, 2.4], [3, 60, 0.9]] } as const
const duneAt = (x: number): number => DUNE.waves.reduce<number>((sum, [tall, long, at]) => sum + tall * Math.sin(x / long + at), DUNE.base)
// It thins out over this much at both ends, in points, in so many strips; its line is laid in steps this high.
const SHORE = { wide: 72, strips: 6 }
const STEP = { x: 6, y: 3 }

function land(ui: Ui, cols: number, sand: string): Part[] {
  const wide = cols * cellWidth()
  const shore = Math.min(SHORE.wide, wide / 4)
  const high = (x: number): number => Math.round(duneAt(x) / STEP.y) * STEP.y
  const strip = shore / SHORE.strips
  const ends = Array.from({ length: SHORE.strips }, (_, i) => {
    const share = (i + 1) / (SHORE.strips + 1)
    const c = `rgba(${rgbOf(sand).join(',')},${cells(share * share * (3 - 2 * share))})`

    return [i * strip, wide - (i + 1) * strip].map((x, end) => ({ key: `end${end}${i}`, x, lift: 0, w: strip, h: high(x), c }))
  }).flat()
  const runs: InkBox[] = []
  for (let x = shore; x < wide - shore; x += STEP.x) {
    const w = Math.min(STEP.x, wide - shore - x)
    const last = runs.at(-1)
    if (last !== undefined && last.h === high(x)) last.w += w
    else runs.push({ key: `run${runs.length}`, x, lift: 0, w, h: high(x), c: sand })
  }

  return [...ends, ...runs].map(box => part('land', ink(ui, ROWS, { ...box, key: `land-${box.key}` })))
}

// --- The crabs. -----------------------------------------------------------------------------------------------

const isOnWay = (crab: FootCrab): boolean => walkedTo(crab.walk) !== 0

type Pixels = (string | undefined)[][]
// The grid grows to what the crab has about it: its work, its lantern's light.
const edgesOf = (rects: readonly FootRect[]): { x: number; y: number; w: number; h: number } => {
  const [x, y] = [Math.min(...rects.map(rect => rect[0])), Math.min(...rects.map(rect => rect[1]))]

  return { x, y, w: Math.max(...rects.map(rect => rect[0] + rect[2])) - x, h: Math.max(...rects.map(rect => rect[1] + rect[3])) - y }
}
function pixelsOf(rects: readonly FootRect[], edge: ReturnType<typeof edgesOf>): Pixels {
  const grid: Pixels = Array.from({ length: edge.h }, () => Array.from({ length: edge.w }, () => undefined))
  for (const [x, y, wide, tall, c] of rects) {
    for (const row of grid.slice(Math.max(0, y - edge.y), Math.max(0, y - edge.y + tall))) row.fill(c, Math.max(0, x - edge.x), Math.max(0, x - edge.x + wide))
  }

  return grid
}

const isSolid = (c: string | undefined): boolean => c !== undefined && !c.startsWith('rgba')

// The poses already worked out: a crowd goes through the same few over and over, a helper at every change of its work.
const POSES_MOST = 300
const posesKept = new Map<string, SpriteBox[]>()

// The first of these poses as few boxes, less every pixel that is not painted in all of them.
function posed(poses: readonly FootRect[][]): SpriteBox[] {
  const [first = [], ...others] = poses
  const key = JSON.stringify(poses.map(rects => rects.map(rect => rect.slice(0, 5))))
  const known = posesKept.get(key)
  if (known !== undefined) return known
  const edge = edgesOf(first)
  const grids = others.map(rects => pixelsOf(rects, edge))
  const boxes = covering(pixelsOf(first, edge).map((row, y) => row.map((c, x) => (grids.every(grid => isSolid(grid[y]?.[x])) ? c : undefined)))).map(([x, y, w, h, c]): SpriteBox => [x + edge.x, y + edge.y, w, h, c])
  if (posesKept.size >= POSES_MOST) posesKept.clear()
  posesKept.set(key, boxes)

  return boxes
}

/** One crab where it stands. `isMoved`: a Client steps it on top of this, so of one at work only the pixels its Client
 *  paints over at every beat of its round are drawn: whole to look at while the Client is slow to come, and never seen past it. */
export function stillCrab(ui: Ui, props: FootProps, seat: number, isMoved: boolean, beat = 0): unknown[] {
  const crab = seat === 0 ? props.lead : props.helpers[seat - 1]
  const at = crabGround(props, props.cols)[seat]
  if (crab === undefined || at === undefined) return []
  const poses = isMoved && crab.isMoving ? [...BEATS].map(Number) : [isMoved ? 0 : beat]
  const x0 = at.x + Math.round(walkedTo(crab.walk))
  const dot = dotFor(crab)

  return posed(poses.map(one => crabFrame(crab, one, isOnWay(crab)))).map(([x, y, w, h, c], i) =>
    ink(ui, ROWS, { key: `b${i}`, x: x0 + (x - GRID.w / 2) * dot, lift: at.lift + (GRID.feet - y - h) * dot, w: w * dot, h: h * dot, c }),
  )
}

// One crab's sign, as its own module draws it (foot-sign.tsx).
const signOf = (ui: Ui, props: FootProps, seat: number, isUp: boolean): Part[] => signOver(ui, props, { seat, rows: ROWS, isUp, dx: Math.round(walkedTo((seat === 0 ? props.lead : props.helpers[seat - 1])?.walk)) }).map(node => part('sign', node))

// --- The whole scene. -----------------------------------------------------------------------------------------

// A drawing may be 100000 characters at most, with all the Clients are told in it; what lies around the layers takes
// some 1500 more.
export const TREE_MOST = 95_000

// About what a crab's boxes take in characters, one by one, and its sign.
const TAKES = { box: 128, sign: 2600 }

// The least room the crabs left the growth since these same ones came (ids, width). Strides and signs change their size
// at every beat: a tree or the castle that had to go stays away until somebody comes or leaves, and never flickers.
const tightest = { by: '', left: Infinity }
function roomFor(by: string, left: number): number {
  tightest.left = tightest.by === by ? Math.min(tightest.left, left) : left
  tightest.by = by

  return tightest.left
}

// What stands on the land for its own sake, by the first letters of its key: left out, one by one, where a full scene
// has no room for it. The sand, the plan and the crabs always stand.
const GROWTH = /^(far|mid|near|rf|rt)(\d+)/
// The landmarks in the order they are kept, each with all that belongs to it.
const MARKS = [['fire', /^(fire|glow|flame|spark|smoke)/], ['shade', /^shade/], ['castle', /^(castle|gull)/]] as const
const thingOf = (key: string): string | undefined => {
  const [, kind, place] = GROWTH.exec(key) ?? []

  return kind === undefined ? MARKS.find(([, own]) => own.test(key))?.[0] : `${kind.replace(/^r[ft]$/, 'r')}${place}`
}

/** Where the scene is in its motion: `beat` turns the strides, `t` is the clock of what lives on the land (foot-life.tsx). */
export type Beat = { beat: number; t: number }
export type StillScene = { back: unknown[]; helpers: unknown[][]; plan: unknown[]; lead: unknown[] }
export type StillFacts = { props: FootProps; ground: GroundProps; plan: PlanProps; life: LifeProps; inks: Inks | null; isMoved: boolean; spent: number; beat: Beat }

const nodesOf = (parts: readonly Part[]): unknown[] => parts.map(one => one.node)
const total = (parts: readonly Part[]): number => parts.reduce((sum, one) => sum + one.size, 0)

// One crab at the stride whose turn it is, its sign with it where no Client draws that; helpers one after another step
// at other times.
function crabOf(ui: Ui, { props, ground, isMoved, beat }: StillFacts, seat: number): Part[] {
  const crab = seat === 0 ? props.lead : props.helpers[seat - 1]
  if (crab === undefined || crab.landsIn > 0) return []
  // Its Client draws it along its way, with all it has.
  const dx = walkedTo(crab.walk)
  if (isMoved && crab.walk !== undefined) return []
  const turn = beat.beat + seat * 3
  const isTurn = turn % 2 === 0
  const now = crab.isMoving || dx !== 0 ? turn % BEATS.length : 0
  const body = once(`crab-${seat}-${isMoved ? 0 : now}`, [ground.cols, ground.laid, crab.id, crab.size, crab.isMoving, crab.sign, crab.rects, isMoved, dx], () => stillCrab(ui, props, seat, isMoved, now).map(node => part(crab.id, node)))

  return isMoved || crab.sign === undefined ? body : [...body, ...once(`sign-${seat}-${isTurn}`, [ground.cols, ground.laid, crab.sign, dx], () => signOf(ui, props, seat, isTurn))]
}

/** The scene in the order it is laid: the land with all that stands and lives on it, each helper, the plan's road, the
 *  session crab. `isMoved`: Clients move it, draw what moves and open the cards; `spent`: the
 *  characters they take. */
export function stillScene(ui: Ui, facts: StillFacts): StillScene {
  const { props, ground, inks, isMoved, beat } = facts
  const helpers = props.helpers.map((_, i) => crabOf(ui, facts, i + 1))
  const plan = once('plan', facts.plan, () => partsOf(ui, Plan, facts.plan))
  const lead = crabOf(ui, facts, 0)
  const offs = [props.lead, ...props.helpers].map(crab => (isMoved && crab.walk !== undefined ? null : Math.round(walkedTo(crab.walk))))
  const back = [
    ...once('land', [props.cols, inks?.sand0], () => (inks === null ? [] : land(ui, props.cols, inks.sand0))),
    ...once('far', ground, () => partsOf(ui, Far, ground)),
    ...once('cast', [ground, offs], () => shadows(ui, ground, offs).map(node => part('cast', node))),
    ...once('near', ground, () => partsOf(ui, Near, ground)),
    ...(isMoved ? [] : partsOf(ui, Life, facts.life, { t: beat.t, ref: { props: facts.life, beat: 0 } })),
  ]
  // A crab counts for all it has at any beat, so that the room is the same the whole round through.
  const most = (crab: FootCrab, parts: readonly Part[]): number => Math.max(total(parts), parts.length === 0 ? 0 : crab.rects.length * TAKES.box + TAKES.sign)
  const room = TREE_MOST - facts.spent - helpers.reduce((sum, parts, i) => sum + most(props.helpers[i] ?? props.lead, parts), 0) - total(plan) - most(props.lead, lead) - total(back.filter(one => thingOf(one.key) === undefined))
  let left = roomFor(JSON.stringify([props.cols, isMoved, props.lead.id, props.helpers.map(crab => crab.id)]), room)
  const things = new Map<string, number>()
  for (const { key, size } of back) {
    const name = thingOf(key)
    if (name !== undefined) things.set(name, (things.get(name) ?? 0) + size)
  }
  // The landmarks first, then every other one, so a scene that is short of room thins out all along and not at one end.
  const marks: string[] = MARKS.map(([name]) => name)
  const names = [...things.keys()].filter(name => !marks.includes(name))
  const stays = new Set<string>()
  for (const name of [...marks, ...names.filter((_, i) => i % 2 === 0), ...names.filter((_, i) => i % 2 === 1)]) {
    const size = things.get(name) ?? 0
    // What is too big for the room that is left makes way for something smaller, not for a bare beach.
    if (size > left) continue
    left -= size
    stays.add(name)
  }

  return { back: nodesOf(back.filter(one => thingOf(one.key) === undefined || stays.has(thingOf(one.key) ?? ''))), helpers: helpers.map(nodesOf), plan: nodesOf(plan), lead: nodesOf(lead) }
}
