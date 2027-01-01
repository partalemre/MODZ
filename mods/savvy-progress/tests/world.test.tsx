// The world look (`/skin world on`): the window's backdrop is the sky with the land at its foot
// (hooks/backdrop-scene.ts `backdropSvg`); nothing of this mod stands over the message box as a band, and the session's
// scene stands on the box's top edge, drawn in cells by a client module, under everything the conversation shows.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { backdropKey, WORLD_SCENE, backdropSvg } from '../hooks/backdrop-scene'
import type { BackdropSpec } from '../hooks/backdrop-scene'
import { setLang } from '../hooks/i18n'
import { crabRects } from '../hooks/crabs'
import { footOf } from '../hooks/foot'
import { FOOT_CEIL, FOOT_CELL, FOOT_ROWS, crabPlaces } from '../hooks/foot-client'
import Plan from '../hooks/foot-plan'
import { seated } from './foot-seat'
import { laidOf, sceneOf } from '../hooks/foot-hook'
import { crabGround, layout } from '../hooks/foot-lay'
import Arrive, { ARRIVE_MS, arriveClock } from '../hooks/foot-arrive'
import { groundSeen } from '../hooks/foot-ground'
import { bodyOf } from '../hooks/foot-gait'
import Far from '../hooks/foot-far'
import type { Comer } from '../hooks/foot-arrive'
import Life from '../hooks/foot-life'
import type { LifeProps } from '../hooks/foot-life'
import type { FootProps } from '../hooks/foot-client'
import type { SceneSpec } from '../hooks/strip-scene'
import { luminance } from '../hooks/sky-palette'
import { test, BAND, SECOND, drawnByKey, pageText, setup, spawn } from './fixtures'

// What the desktop takes is 131072 characters (docs/ENGINE-FACTS.md).
const DESKTOP_ROOM = 80_000
const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND
const REDUCED = /@media \(prefers-reduced-motion: reduce\)\{\*\{animation:none!important/

const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Run the tests on both engines', model: 'claude-opus-5-5', status: 'running', startedAt: NOW - 12 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0.42, steps: 1, round: 1, toolCount: 1, lastKind: 'read', ...o }) as AgentRun

const steps = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ subject: `Step ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))

// Three steps, one helper at work and one that has just started, on a stormy night.
const scene = (more: Partial<SceneSpec> = {}): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true })],
  mood: 'working',
  steps: steps(3, 1),
  sky: { phase: 'night', at: 0.4, weather: 'storm' },
  helpers: [
    { run: run({ id: 'h1', look: 1 }), motion: '' },
    { run: run({ id: 'h2', look: 2 }), motion: 'arrive' },
  ],
  now: NOW,
  ...more,
})

const CELL = { cols: 89 }
const said = (lines: readonly { label?: string; text: string }[]): string => lines.map(line => `${line.label ?? ''} ${line.text}`).join('\n')

test('the foot scene is plain data: the steps, the session crab at its step, the helpers with their cards and costs', () => {
  setLang('tr')
  const foot = footOf(scene({ lead: { busyMs: 37 * MINUTE, cost: 4.2 } }), CELL.cols)

  expect(foot.steps.map(step => step.state)).toEqual(['done', 'now', 'next'])
  expect(foot.stand).toBe(0.5)
  expect(said(foot.lead.lines)).toContain('Maliyet $4,2')
  expect(said(foot.lead.lines)).toContain('Adım 2/3: Step 2')
  expect(foot.helpers.map(helper => helper.isNew)).toEqual([false, true])
  for (const helper of foot.helpers) expect(said(helper.lines)).toContain('Maliyet')
  expect(said(foot.steps[0]?.lines ?? [])).toContain('Step 1')
  // It crosses to the client as JSON, well inside what a Client's props may hold.
  expect(JSON.parse(JSON.stringify(foot))).toEqual(foot)
  expect(JSON.stringify(foot).length).toBeLessThan(40_000)
})

test('a plan with no steps leaves the edge bare and stands the crab in the middle; a very long one draws no dots', () => {
  expect(footOf(scene({ steps: [] }), CELL.cols).stand).toBe(-1)
  expect(footOf(scene({ steps: steps(40, 3) }), CELL.cols).steps).toHaveLength(0)
})

test('a crab as boxes of colour stays on its grid, in every outfit a helper may wear', () => {
  for (const costume of ['other', 'fable', 'heavy', 'explore', 'no-such-outfit']) {
    const rects = crabRects({ costume })
    expect(rects.length).toBeGreaterThan(20)
    for (const [x, y, wide, tall, color] of rects) {
      expect(x >= 0 && y >= 0 && x + wide <= 30 && y + tall <= 28).toBe(true)
      expect(color).toMatch(/^(#|rgba\()/)
    }
  }
})

// The arrival module run by hand, on the same kind of clock.
const LAID = laidOf(footOf(scene(), CELL.cols))
function arriving(crabs: Comer[], cols = CELL.cols, laid = LAID) {
  const clock = { now: 1_000_000 }
  const kept: { tick?: (() => void) | undefined } = {}
  const surface: any = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, columns: cols, beneath: [], isWindowFocused: true, isMotionReduced: false, setState: (next: unknown) => void (surface.state = next), every: (_: number, fn: () => void) => ((kept.tick = fn), () => void (kept.tick = undefined)) }
  const timed = <T,>(act: () => T): T => {
    const real = arriveClock.now
    arriveClock.now = () => clock.now
    try {
      return act()
    } finally {
      arriveClock.now = real
    }
  }

  return { surface, clock, draw: () => timed(() => JSON.stringify(Arrive({ cols, laid, crabs } as never, surface))), tick: () => timed(() => kept.tick?.()) }
}
const comer = (more: Partial<Comer> = {}): Comer => ({ id: 'h9', size: 1, rects: footOf(scene(), CELL.cols).lead.rects as Comer['rects'], seat: 0, way: 0, age: 0, ...more })
const WAYS = 8
// How far a helper's first box is over the box's edge, in rows: the region's height changes, its foot does not.
const upOf = (drawn: string, id: string): number => JSON.parse(drawn).props.height - Number(new RegExp(`"key":"${id}-0"[^}]*?"top":(-?[\\d.]+)`).exec(drawn)?.[1])

// Where a helper's first box is, in cells.
const leftOf = (drawn: string, id: string): number => Number(new RegExp(`"key":"${id}-0"[^}]*?"left":(-?[\\d.]+)`).exec(drawn)?.[1])
const awayFrom = (a: string, b: string, id: string): number => Math.abs(upOf(a, id) - upOf(b, id)) + Math.abs(leftOf(a, id) - leftOf(b, id))

test('client: a helper still on its way in is not drawn until it lands, then it stands; one already there just stands', () => {
  setLang('tr')
  const foot = footOf(scene(), CELL.cols)
  const late = { ...foot, helpers: foot.helpers.map(helper => (helper.id === 'h2' ? { ...helper, landsIn: ARRIVE_MS } : helper)) }
  const { surface, draw, clock, tick } = seated(late)
  const first = draw()

  expect(first).toContain('"key":"h1-0"')
  expect(first).not.toContain('"key":"h2-0"')
  // The landing draws the scene again, once.
  clock.now += ARRIVE_MS + 1
  const before = surface.state
  tick()
  expect(surface.state).not.toBe(before)
  const landed = draw()
  expect(landed).toContain('"key":"h2-0"')
  expect(awayFrom(first, landed, 'h1')).toBeLessThan(0.5)
  expect(JSON.parse(landed).props.height).toBe(FOOT_ROWS.rest)
  // With less motion asked for it simply stands there.
  const still = seated(late)
  still.surface.isMotionReduced = true
  expect(still.draw()).toContain('"key":"h2-0"')
})

test('client: the scene stays over words', () => {
  const foot = footOf(scene({ helpers: [] }), CELL.cols)
  const { surface, draw } = seated(foot)
  const full = JSON.parse(draw()).children.flat(9).length
  // The person scrolled up: a line of text lies across the land. The scene is drawn all the same.
  surface.beneath = [{ x: 10, y: FOOT_ROWS.rest - 1, columns: 40, rows: 1, kind: 'conversation' }]
  expect(JSON.parse(draw()).children.flat(9).length).toBe(full)
})

test('arrive: a helper comes in from away, each way its own, and ends standing at its place; then it is the scene`s to draw', () => {
  const middles = new Set<string>()
  for (let way = 0; way < WAYS; way++) {
    const { clock, draw } = arriving([comer({ way })])
    const start = draw()
    clock.now += ARRIVE_MS / 2
    middles.add(draw())
    clock.now += ARRIVE_MS / 2 + 1
    const landed = draw()

    expect(awayFrom(start, landed, 'h9')).toBeGreaterThan(1)
    // Standing: its first box where the scene's own module puts it, nothing carried with it.
    expect(landed).not.toMatch(/"key":"h9(c\d|bb|cl\d|sp\d|so-?\d|pf)/)
    clock.now += 1000
    expect(draw()).not.toContain('"key":"h9-0"')
  }
  expect(middles.size).toBe(WAYS)
})

test('arrive: one that starts while the person has scrolled up climbs in from under the box; at the foot it comes from above', () => {
  const up = arriving([comer()])
  up.surface.beneath = [{ x: 10, y: 13, columns: 40, rows: 1, kind: 'conversation' }]
  const start = up.draw()
  up.clock.now += ARRIVE_MS + 1
  const landed = up.draw()
  // It starts lower than it ends, straight under its place.
  expect(upOf(start, 'h9')).toBeLessThan(upOf(landed, 'h9') - 1)
  expect(Math.abs(leftOf(start, 'h9') - leftOf(landed, 'h9'))).toBeLessThan(0.01)
  // At the conversation's very foot the app's own empty band, as wide as the scene, is no sign of scrolling.
  const foot = arriving([comer()])
  foot.surface.beneath = [{ x: 0, y: 12, columns: CELL.cols, rows: 2, kind: 'conversation' }]
  const from = foot.draw()
  foot.clock.now += ARRIVE_MS + 1
  expect(upOf(from, 'h9')).toBeGreaterThanOrEqual(upOf(foot.draw(), 'h9') - 0.01)
})

test('arrive: a helper that comes from the side starts at the scene`s end, never outside it', () => {
  for (let way = 0; way < WAYS; way++) {
    const { clock, draw } = arriving([comer({ way })])
    for (let i = 0; i <= 40; i++) {
      const at = leftOf(draw(), 'h9')
      expect(at).toBeGreaterThanOrEqual(0)
      expect(at).toBeLessThan(CELL.cols)
      clock.now += ARRIVE_MS / 40
    }
  }
})

test('arrive: a frame is the comers alone, small; it asks for frames only while one comes, and draws nothing with less motion', () => {
  const { surface, clock, draw, tick } = arriving([comer({ way: 2 }), comer({ id: 'h8', way: 4, seat: 1 })])
  clock.now += ARRIVE_MS / 3
  // Two at once, each a creature in its outfit: a frame of one is half of this, thirty times a second and no more.
  expect(draw().length).toBeLessThan(38_000)
  const before = surface.state
  tick()
  expect(surface.state).not.toBe(before)
  clock.now += ARRIVE_MS * 2
  // One last frame takes the comers away, and then none is asked for.
  tick()
  const after = surface.state
  tick()
  expect(surface.state).toBe(after)
  const calm = arriving([comer()])
  calm.surface.isMotionReduced = true
  expect(calm.draw()).not.toContain('"key":"h9-0"')
})

test('client: the card opens for the crab under the pointer and for a step, and closes when the pointer leaves', () => {
  setLang('tr')
  const foot = footOf(scene({ helpers: [], lead: { busyMs: 37 * MINUTE, cost: 4.2 } }), CELL.cols)
  const { point, draw, clock, tick } = seated(foot)
  draw()
  // The session crab stands at the middle step: the middle column, on the edge.
  // At rest the region is the crabs' rows alone; with a card open it is tall, and the pointer counts from its new top.
  point({ type: 'move', x: 43, y: 2, fine: { x: 43.4, y: FOOT_ROWS.rest - 1.8 } })
  expect(draw()).toContain('Claude, bu sohbetin kendisi')
  expect(draw()).toContain('$4,2')
  point({ type: 'move', x: 3, y: 10, fine: { x: 3.1, y: FOOT_ROWS.tall - 0.5 } })
  expect(draw()).toContain('Step 1')
  expect(draw()).not.toContain('Claude, bu sohbetin kendisi')
  // Off it, the card waits a moment before it shuts: a pointer found beside the crab for an instant, as the crab
  // rises under it, does not shut the card and open it again.
  point({ type: 'leave', x: 2, y: 0 })
  tick()
  expect(draw()).toContain('"key":"card"')
  point({ type: 'move', x: 3, y: 10, fine: { x: 3.1, y: FOOT_ROWS.tall - 0.5 } })
  clock.now += 1000
  tick()
  expect(draw()).toContain('"key":"card"')
  point({ type: 'leave', x: 2, y: 0 })
  clock.now += 1000
  tick()
  expect(draw()).not.toContain('"key":"card"')
  // Under the crab a box no eye sees, so the pointer between its legs is still on it.
  expect(draw()).toContain('"key":"hit-lead"')
})

// The open card, the last thing drawn: its place in cells and the rows its lines may take.
function cardOf(drawn: string) {
  const card = drawn.slice(drawn.indexOf('"key":"card"'))
  const at = (name: string): number => Number(new RegExp(`"${name}":(-?[\\d.]+)`).exec(card)?.[1])

  return { left: at('left'), bottom: at('bottom'), width: at('width'), rows: [...card.matchAll(/"maxLines":(\d+)/g)].reduce((sum, found) => sum + Number(found[1]), 0) }
}
const LONG = 'Paneldeki sohbet şeridinin açılmama ve yavaşlık sorununun kök nedenini iki motorda ölçerek bul, sonra düzelt ve testlerini yaz'

test('client: a card with the longest lines stays whole in the narrowest and the widest scene: its top, left and right inside', () => {
  setLang('tr')
  const long = scene({ steps: steps(7, 3).map(step => ({ ...step, subject: LONG })), helpers: [{ run: run({ id: 'h1', description: LONG, costUsd: 0.4 }), motion: '' }], lead: { busyMs: 37 * MINUTE, cost: 4.2 } })
  for (const cols of [30, 89, 122]) {
    const { surface, draw } = seated(footOf(long, cols))
    draw()
    for (const hover of ['c:lead', 'c:h1', 's:0', 's:6']) {
      surface.state = { ...surface.state, hover }
      const drawn = draw()
      const card = cardOf(drawn)

      expect(card.rows).toBeGreaterThan(0)
      expect(card.left).toBeGreaterThanOrEqual(0)
      expect(card.left + card.width).toBeLessThanOrEqual(cols)
      // The frame takes a row over and a row under the lines.
      expect(card.bottom + card.rows + 2).toBeLessThanOrEqual(JSON.parse(drawn).props.height)
    }
  }
})

// A Client's drawn tree may be 100000 characters at most: past it the app draws an error line in the scene's place
// (seen 2026-12-07 with three crabs and the land in one tree). The app's own count ran up to a fifth over this one.
const TREE_MAX = 80_000

test('client: the fullest scene, every helper standing and a card open, stays well under the size a Client may draw', () => {
  const crowd = Array.from({ length: 9 }, (_, i) => ({ run: run({ id: `helper-with-a-long-id-${i}`, look: i, description: LONG }), motion: 'arrive' as const }))
  const foot = footOf(scene({ steps: steps(24, 9), helpers: crowd }), 122)
  // A crab to an instance: the session crab's draws the plan's marks and its card, a helper's its own crab and card.
  const { surface, draw } = seated({ ...foot, only: 'lead' })
  draw()
  surface.state = { ...surface.state, hover: 'c:lead' }
  const drawn = draw()

  expect(drawn).toContain('"key":"card"')
  expect(drawn.length).toBeLessThan(TREE_MAX / 2)
  // The land and the marks on it are not the module's to draw (they lie under the crabs); an unseen pad over each
  // mark is, so the pointer there is the module's to hear.
  expect(drawn).not.toContain('"key":"p0"')
  expect(drawn).not.toContain('"key":"m0"')
  expect(drawn).toContain('"key":"hit-s0"')
  expect(drawn).toContain('"key":"hit-s23"')
  expect(drawn).not.toContain('"key":"helper-with-a-long-id-8-0"')
  // The session crab's instance draws the card of whichever crab the pointer is on; a helper's draws its crab alone.
  for (const helper of foot.helpers) {
    surface.state = { ...surface.state, hover: `c:${helper.id}` }
    expect(draw()).toContain('"key":"card"')
    const one = seated(sceneOf(foot, helper.id))
    const own = one.draw()
    expect(own).not.toContain('"key":"card"')
    expect(own).not.toContain('"key":"hit-')
    expect(own).toContain(`"key":"${helper.id}-0"`)
    expect(own).not.toContain('"key":"lead-0"')
    expect(own).not.toContain('"key":"hit-s0"')
    expect(own.length).toBeLessThan(TREE_MAX / 3)
  }
})

// How far over the message box the highest thing drawn stands, in points; a crab's unseen pointer pad is not drawn.
const topOf = (drawn: string): number => {
  const tops = [...drawn.matchAll(/"key":"(?!hit-)[^"]*"[^}]*?"top":(-?[\d.]+)/g)].map(found => Number(found[1]))

  return (FOOT_ROWS.rest - Math.min(...tops)) * FOOT_CELL.h
}

// A place is rounded to a thousandth of a cell.
const HAIR = FOOT_CELL.h / 1000

// Every helper class beside the session crab, none to three of a class: the crab at 2 points a pixel, Fable-class 2,
// Opus and Sonnet 1.5, Haiku 1 (species.ts).
const CLASSES = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5']
const crowds = CLASSES.flatMap(model => [0, 1, 2, 3].map(n => Array.from({ length: n }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, model, effort: 'max' }), motion: '' as const }))))
// The tallest costume there could be: a held thing (class `it`, which bobs with the stride) in the grid's top row.
const topRow = <T extends { rects: unknown[] }>(crab: T): T => ({ ...crab, rects: [...crab.rects, [14, 0, 2, 1, '#fff', 'it']] })
// Every crab at work, its legs and what it holds moving with the stride.
const walking = <T extends { rects: unknown[] }>(crab: T): T => ({ ...topRow(crab), isMoving: true })
// How far over the box the unseen pads reach, in points.
const padTopOf = (drawn: string): number => (FOOT_ROWS.rest - Math.min(...[...drawn.matchAll(/"key":"hit-[^"]*"[^}]*?"top":(-?[\d.]+)/g)].map(found => Number(found[1])))) * FOOT_CELL.h
// The session's sign as foot-sign.tsx draws it: its width and its tail past its side.
const PILL_ROOM = 23.5 + 1

// Second review (2026-12-07): walking crabs at both strides too, the pads at rest, and the pill inside the scene.
for (const cols of [30, 60, 97, 122, 144]) {
  test(`client: at rest nothing stands higher than the room the app leaves over the message box, walking or not, the thought inside the scene and away from the helpers (${cols} columns)`, () => {
    for (const at of [0, 4, 8]) {
      for (const helpers of crowds) {
        const made = footOf(scene({ steps: steps(9, at), helpers }), cols)
        const foot = { ...made, lead: walking(made.lead), helpers: made.helpers.map(walking) }
        const lead = seated({ ...foot, only: 'lead' })
        lead.draw()
        for (const stride of [0, 1]) {
          lead.surface.state = { ...lead.surface.state, stride }
          const drawn = lead.draw()
          expect(drawn).toContain('"key":"th1"')
          expect(topOf(drawn)).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
          expect(padTopOf(drawn)).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
          const end = (layout(foot, cols).flag + HAIR) / FOOT_CELL.w
          for (const key of ['th1', 'th2', 'th3', 'tht', 'thp0']) {
            const [left, , wide] = boxOf(drawn, key) as [number, number, number]
            // Inside the scene, and off the flag that carries the plan's count.
            expect([key, left >= 0, left + wide <= Math.max(end, wide) + HAIR]).toEqual([key, true, true])
          }
          for (const helper of foot.helpers) {
            const one = seated({ ...foot, only: helper.id })
            one.draw()
            one.surface.state = { ...one.surface.state, stride }
            expect(topOf(one.draw())).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
          }
        }
        expect(topOf(living(lifeOf({ cols, laid: laidOf(foot) })).draw())).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
        // The pill clears the crab it belongs to, and stands away from the helper beside it wherever that side has room.
        const [pillLeft, , pillWide] = boxOf(lead.draw(), 'th2') as [number, number, number]
        const [leadAt, helper] = crabPlaces(foot, cols) as { x: number }[]
        const { x } = leadAt as { x: number }
        const mid = (pillLeft + pillWide / 2) * FOOT_CELL.w
        expect(Math.abs(mid - x)).toBeGreaterThan(20)
        if (helper === undefined) continue
        const away = -Math.sign(helper.x - x)
        const room = away > 0 ? layout(foot, cols).flag - x - 15 * foot.lead.size : x - 15 * foot.lead.size
        if (room >= PILL_ROOM) expect(Math.sign(mid - x)).toBe(away)
      }
    }
  })
}

test('arrive: a helper of every class lands under the room over the message box', () => {
  for (const cols of [30, 97, 144]) {
    for (const model of CLASSES) {
      const made = footOf(scene({ helpers: [{ run: run({ id: 'h9', look: 1, model }), motion: '' }] }), cols)
      const crab = topRow(made.helpers[0] as (typeof made.helpers)[number])
      const one = arriving([{ id: 'h9', size: crab.size, rects: crab.rects as Comer['rects'], seat: 0, way: 0, age: ARRIVE_MS - 1 }], cols, laidOf(made))
      expect(topOf(one.draw())).toBeLessThanOrEqual(FOOT_CEIL + HAIR)
    }
  }
})

// Each filled box's edges, in points: on the window's 2x screen an edge between two device pixels blurs.
const edgesOf = (drawn: string): number[] => [...drawn.matchAll(/"left":(-?[\d.]+),"top":(-?[\d.]+),"width":([\d.]+),"height":([\d.]+),"backgroundColor"/g)]
  .flatMap(found => [Number(found[1]) * FOOT_CELL.w, Number(found[2]) * FOOT_CELL.h, (Number(found[1]) + Number(found[3])) * FOOT_CELL.w, (Number(found[2]) + Number(found[4])) * FOOT_CELL.h])
// Every edge is set an eighth of a pixel aside, the same way (foot-ink.tsx), and kept to a thousandth of a cell: a screen rounds it
// right until it strays by a quarter.
const isHalf = (pt: number): boolean => Math.abs(pt * 2 - Math.round(pt * 2)) < 0.17

test('crisp: every edge of the crabs, the land and what lives on it falls on a half point', () => {
  const mixed = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-haiku-5'].map((model, i) => ({ run: run({ id: `h${i}`, look: i + 1, model }), motion: '' as const }))
  const made = footOf(scene({ helpers: mixed }), 97)
  const ui = { Box: 'Box', Text: 'Text' } as never
  const trees = [seated(sceneOf(made, 'lead')).draw(), ...made.helpers.map(helper => seated(sceneOf(made, helper.id)).draw()), JSON.stringify(Plan({ cols: 97, laid: laidOf(made), isAllDone: false } as never, { elements: ui } as never)), living(lifeOf({ cols: 97, laid: laidOf(made) })).draw()]
  const top = FOOT_ROWS.rest * FOOT_CELL.h
  for (const drawn of trees) for (const edge of edgesOf(drawn)) expect(isHalf(top - edge) && isHalf(edge)).toBe(true)
})

// A box's place and size by its key, in cells.
const boxOf = (drawn: string, key: string): number[] => {
  const found = new RegExp(`"key":"${key}"[^}]*?"left":(-?[\\d.]+),"top":(-?[\\d.]+),"width":([\\d.]+),"height":([\\d.]+)`).exec(drawn)

  return (found ?? []).slice(1).map(Number)
}

test('client: a helper stands smaller than the session crab, by its model and effort, feet on the same ground; one coming in lands as it will stand', () => {
  const light = { run: run({ id: 'h1', look: 1, model: 'claude-haiku-5-5', effort: 'low' }), motion: '' as const }
  const foot = footOf(scene({ helpers: [light] }), CELL.cols)
  const still = { ...foot, lead: { ...foot.lead, isMoving: false, rects: bodyOf(foot.lead.rects) }, helpers: foot.helpers.map(helper => ({ ...helper, isMoving: false, rects: bodyOf(helper.rects) })) }
  const drawn = seated(still).draw()
  const helper = still.helpers[0] as (typeof still.helpers)[number]
  const edges = (id: string, crab: { rects: unknown[] }): number[][] => crab.rects.map((_, i) => boxOf(drawn, `${id}-${i}`)).map(([left = 0, , across = 0]) => [left, left + across])
  const wide = (id: string, crab: { rects: unknown[] }): number => Math.max(...edges(id, crab).map(([, right = 0]) => right)) - Math.min(...edges(id, crab).map(([left = 0]) => left))

  expect(still.lead.size).toBeGreaterThan(helper.size)
  expect(wide('h1', helper) / wide('lead', still.lead)).toBeLessThan(0.75)
  // Each box of the one coming in ends where the scene draws it standing: nothing jumps as the scene takes it over.
  const { clock, draw } = arriving([{ id: 'h1', size: helper.size, rects: helper.rects as Comer['rects'], seat: 0, way: 1, age: 0 }], CELL.cols, laidOf(still))
  draw()
  clock.now += ARRIVE_MS + 10
  const landed = draw()
  // The two regions differ in height, and a box's top is counted from its region's: the foot is the same.
  const taller = JSON.parse(landed).props.height - JSON.parse(drawn).props.height
  helper.rects.forEach((_, i) => boxOf(landed, `h1-${i}`).forEach((n, k) => expect(Math.abs(n - (k === 1 ? taller : 0) - (boxOf(drawn, `h1-${i}`)[k] ?? NaN))).toBeLessThan(0.002)))
  expect(boxOf(landed, 'h1-0')).toHaveLength(4)
})

test('far: what stands up the sand is in the shore`s own inks, still, small', () => {
  const surface: any = { elements: { Box: 'Box', Text: 'Text' } }
  const ground = lifeOf()
  const drawn = JSON.stringify(Far(ground as never, surface))
  const inks = new Set<string>(Object.values(ground.inks))

  for (const [, c = ''] of drawn.matchAll(/"backgroundColor":"([^"]+)"/g)) expect(inks.has(c), c).toBe(true)
  // Sent once, and again only when the scene is laid out anew.
  expect(drawn.length).toBeLessThan(TREE_MAX)
  expect(JSON.stringify(Far(ground as never, surface))).toBe(drawn)
})

const lifeOf = (more: Partial<LifeProps> = {}): LifeProps => {
  const sky = { phase: 'day', at: 0.4 } as const
  const foot = footOf(scene({ sky }), 122)

  return { cols: 122, laid: laidOf(foot), air: foot.air, inks: groundSeen(sky, 'dark', null), isLively: true, ...more }
}

function living(props: LifeProps) {
  const kept: { tick?: () => void } = {}
  const surface: any = { elements: { Box: 'Box', Text: 'Text' }, state: undefined, columns: props.cols, rows: FOOT_ROWS.rest, isWindowFocused: true, isMotionReduced: false, setState: (next: unknown) => void (surface.state = next), every: (_: number, fn: () => void) => ((kept.tick = fn), () => undefined) }

  return { surface, kept, draw: () => JSON.stringify(Life(props as never, surface)) }
}

test('life: it moves while the session works, breathes slowly at rest and stands still under reduced motion', () => {
  const astir = living(lifeOf())
  const first = astir.draw()
  astir.kept.tick?.()
  expect(astir.draw()).not.toBe(first)
  expect(first.length).toBeLessThan(TREE_MAX)
  const resting = living(lifeOf({ isLively: false }))
  const calm = resting.draw()
  for (let i = 0; i < 5; i++) resting.kept.tick?.()
  expect(resting.draw()).toBe(calm)
  for (let i = 0; i < 5; i++) resting.kept.tick?.()
  expect(resting.draw()).not.toBe(calm)
  const still = living(lifeOf())
  const held = still.draw()
  still.surface.isMotionReduced = true
  for (let i = 0; i < 12; i++) still.kept.tick?.()
  expect(still.draw()).toBe(held)
})

test('client: the region is the crabs alone at rest and tall only for a card', () => {
  const calm = seated(footOf(scene({ helpers: [] }), CELL.cols))
  expect(JSON.parse(calm.draw()).props.height).toBe(FOOT_ROWS.rest)
  calm.kept.point?.({ type: 'move', x: 43, y: 2, fine: { x: 43.4, y: FOOT_ROWS.rest - 1.8 } })
  expect(JSON.parse(calm.draw()).props.height).toBe(FOOT_ROWS.tall)
})

test('the foot scene stands on a flat path, so the crabs can be big under the room it has; what lives on it goes by the hour and the work', () => {
  const foot = footOf(scene(), CELL.cols)

  expect(new Set(crabGround(foot, CELL.cols).map(at => at.lift)).size).toBe(1)
  // What lives on it goes by the hour and by whether the session works.
  expect(foot.air.isNight).toBe(true)
  expect(foot.isLively).toBe(true)
  expect(footOf(scene({ mood: 'sleeping', sky: { phase: 'day', at: 0.5 } }), CELL.cols)).toMatchObject({ air: { isNight: false }, isLively: false })
})

test('client: an idle scene asks for no redraw, and reduced motion stills a working one', () => {
  const idle = footOf(scene({ crew: [], helpers: [], mood: 'sleeping' }), CELL.cols)
  const still = seated(idle)
  still.draw()
  const before = still.surface.state
  still.kept.tick?.()
  expect(still.surface.state).toBe(before)

  const busy = seated(footOf(scene(), CELL.cols))
  busy.draw()
  busy.surface.isMotionReduced = true
  const held = busy.surface.state
  busy.kept.tick?.()
  expect(busy.surface.state).toBe(held)
})

const HEAVIEST: BackdropSpec = { sky: { phase: 'night', at: 0.3, weather: 'storm' }, mood: 'working', at: NOW }

test('the world is the whole shore down to the beach, no crab in it, the same each time, short enough', () => {
  const svg = backdropSvg(HEAVIEST)
  const root = /^<svg[^>]*>/.exec(svg)?.[0] ?? ''

  expect(root).not.toContain('viewBox')
  for (const piece of ['b-sky', 'b-sea', 'b-sand']) expect(svg).toContain(`url(#${piece})`)
  expect(svg).not.toContain('class="turf"')
  expect(svg).not.toContain('<g class="bd">')
  expect(svg.length).toBeLessThan(DESKTOP_ROOM)
  expect(svg).toMatch(REDUCED)
  expect(backdropSvg(HEAVIEST)).toBe(svg)
  expect(backdropKey({ ...HEAVIEST, at: NOW + MINUTE })).toBe(backdropKey(HEAVIEST))
})

const BACKDROP = { plugin: 'savvy-progress', component: 'Backdrop', viewport: { columns: 140, rows: 40 } } as const
const DESK = { ...BAND, surface: 'desktop' } as const

// Stands for the skins mod: it owns `prefs`, with `world` on or off. A stand runs away from this file: all inline.
const SKINS = {
  plugins: [
    {
      name: 'skins',
      register(on: any) {
        on('command.run', { command: 'world' }, async ($: any, e: any) => {
          await $.state.set({ plugin: 'skins', key: 'prefs' }, { world: e.args === 'on' })
          return {}
        })
        on('command.run', { command: 'light' }, async ($: any, e: any) => {
          await $.state.set({ plugin: 'skins', key: 'isLight' }, e.args === 'on')
          return {}
        })
      },
    },
  ],
}
const askWorld = ($: any, isOn: boolean) => $.command.run({ command: 'world', args: isOn ? 'on' : 'off' } as never)
const askLight = ($: any, isOn: boolean) => $.command.run({ command: 'light', args: isOn ? 'on' : 'off' } as never)
const LAST_WORDS = 'Sonuçlar gelince bakacağım.'
const wordsRow = (text: string) => ({ plugin: 'savvy-progress', surface: 'desktop' as const, component: 'AssistantMessage' as const, requestId: `w-${text.length}`, props: { text } })
// One model request of the main loop that wrote `words`.
async function mainWrote($: any, world: { stepAnswer?: string }, words: string): Promise<void> {
  world.stepAnswer = words
  const stream = $.turn.step({ turnId: 'main-1', index: 0, model: 'claude-opus-5-5', messageCount: 1 })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

test('desktop: the world a look names is the shore alone, kept while nothing it shows changes', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: { scene: WORLD_SCENE, plugin: 'skins', glass: false } })
  const before = (await ui.find({ type: 'Svg' }))?.props?.source as string

  expect(before).toContain('url(#b-sand)')
  expect(before).not.toContain('class="turf"')
  await clock.advance(MINUTE)
  expect((await ui.find({ type: 'Svg' }))?.props?.source).toBe(before)
})

test('band: with the world on or off the area over the message box holds nothing of this mod; the terminal keeps its words', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  for (const isOn of [true, false]) {
    await askWorld($, isOn)
    const empty = await $.ui.mount({ ...DESK, requestId: `band-${isOn}` })
    expect((await empty.drawn())?.type).toBe('engine')
    await empty.unmount()
  }
  expect(await pageText(await $.ui.mount({ ...BAND, surface: 'terminal' }))).toContain('maliyet')
})

const FOOT = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'BesidePrompt' as const, requestId: 'beside', props: { maxColumns: 2, floatColumns: 97, floatRows: 14, isWorking: true, view: {} } }

// The layers of the scene as laid, in their order, and its Clients by their modules.
const layersOf = async (ui: any): Promise<string[]> => (floated(await ui.drawn())?.children ?? []).flat().map((box: any) => String(box?.props?.key ?? '')).filter((key: string) => key !== '')
const layer = async (ui: any, key: string): Promise<string> => JSON.stringify((floated(await ui.drawn())?.children ?? []).flat().find((box: any) => box?.props?.key === key) ?? '')
const clientsOf = async (ui: any): Promise<string[]> => ((await ui.findAll({ type: 'Client' })) as any[]).map(one => String(one.props.module).replace(/^.*foot-|\.tsx$/g, ''))
// The scout's word that it runs, as it posts it.
const comeAlive = (ui: any) => ui.post({ screen: { cell: 8.4, scale: 2 } }, { in: 'savvy-foot-probe' })

test('world: the scene stands on the message box whole before any Client has run, the scout the only one sent for', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const foot = await $.ui.mount(FOOT as never)
  expect((await layersOf(foot)).filter(key => !key.endsWith('-live') && key !== 'cards')).toEqual(['turf', 'land', 'a1', 'plan', 'lead', 'probe'])
  for (const [key, least] of [['land', 60], ['lead', 20]] as const) expect([key, ((await layer(foot, key)).match(/backgroundColor/g) ?? []).length > least]).toEqual([key, true])
  // What fails to load says so in words where it stands: the scout's place is one cell, and cuts them.
  expect(await layer(foot, 'probe')).toContain('"overflow":"hidden"')
  await foot.unmount()
  const narrow = await $.ui.mount({ ...FOOT, requestId: 'beside-n', props: { ...FOOT.props, floatColumns: 20 } } as never)
  expect(floated(await narrow.drawn()).props.width).toBe(30)
  await narrow.unmount()
  const terminal = await $.ui.mount({ ...FOOT, surface: 'terminal' } as never)
  expect((await terminal.drawn())?.type).toBe('engine')
  await askWorld($, false)
  const off = await $.ui.mount(FOOT as never)
  expect((await off.drawn())?.type).toBe('engine')
})

// That a Client that falls takes them all out, and that they are sent for again: tests/foot-fall.ts.
test('world: once the scout runs one Client opens the cards; on a Mac others move the scene over what stands, on Windows none', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const foot = await $.ui.mount(FOOT as never)
  await comeAlive(foot)
  await foot.unmount()
  const alive = await $.ui.mount({ ...FOOT, requestId: 'beside-2' } as never)
  const layers = (await layersOf(alive)).filter(key => !key.includes('arrive'))
  const isWindows = !layers.includes('life-live')
  expect(layers).toEqual(isWindows ? ['turf', 'land', 'a1', 'plan', 'lead', 'cards', 'probe'] : ['turf', 'land', 'life-live', 'a1', 'a1-live', 'plan', 'lead', 'cards', 'probe'])
  const clients = (await alive.findAll({ type: 'Client' })) as any[]
  const cards = clients.find(one => one.props.props?.only === 'lead').props
  expect(cards.props.maxRows).toBe(14)
  expect(said(cards.props.lead.lines)).toContain('Maliyet')
  expect(cards.props.helpers[0].lines.length).toBeGreaterThan(2)
  // The cards' Client is told no pixels of a crab, and on Windows nothing that would have it step.
  if (isWindows) expect([cards.props.lead.rects, cards.props.lead.isMoving, cards.props.helpers[0].isMoving]).toEqual([[], false, false])
  // Nothing is said in the scene unasked: its only words are the plan's count.
  expect(JSON.stringify(await layer(alive, 'land'))).not.toContain('"Text"')
  expect(JSON.stringify(await alive.drawn()).length).toBeLessThan(100_000)
  // Over the crab its card opens, off it the card shuts.
  const inside = async () => JSON.stringify(await alive.drawn({ in: 'savvy-foot' }))
  expect(await inside()).toContain('"key":"hit-lead"')
  expect(await inside()).not.toContain('"key":"card"')
})

// Stands for plan-steps: only an owner writes its value.
const PLANNED = {
  plugins: [
    ...SKINS.plugins,
    {
      name: 'plan-steps',
      register(on: any) {
        on('command.run', { command: 'plan' }, async ($: any, e: any) => {
          await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, JSON.parse(e.args))
          return {}
        })
      },
    },
  ],
}
const STEPS = [{ subject: 'Read the code', status: 'completed' }, { subject: 'Fix the scene', status: 'in_progress' }, { subject: 'Ship it', status: 'pending' }]

// The owner's own words (2026-12-24): what an agent does and the plan's step are to show under the pointer, and only there.
test('world: on Windows nothing is said until the pointer is on a crab or a step; then its card opens, and shuts as it leaves', PLANNED, async ($: any, on: any) => {
  on('session.info', () => ({ value: { platform: 'windows' } }))
  const { clock } = await setup($, on)
  await $.command.run({ command: 'plan', args: JSON.stringify(STEPS) } as never)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const first = await $.ui.mount(FOOT as never)
  await first.post({ screen: { cell: 7.15, scale: 1.5 } }, { in: 'savvy-foot-probe' })
  await first.unmount()
  const foot = await $.ui.mount({ ...FOOT, requestId: 'beside-2' } as never)
  expect(await clientsOf(foot)).toEqual(['client', 'probe'])
  const inside = async () => JSON.stringify(await foot.drawn({ in: 'savvy-foot' }))
  const pads = async (): Promise<Record<string, { x: number; y: number }>> =>
    Object.fromEntries([...(await inside()).matchAll(/"key":"hit-([^"]+)"[^}]*?"left":([\d.]+),"top":([\d.]+),"width":([\d.]+),"height":([\d.]+)/g)].map(([, key, left, top, width, height]) => [key, { x: Number(left) + Number(width) / 2, y: Number(top) + Number(height) / 2 }]))
  const point = (type: 'move' | 'leave', at: { x: number; y: number }) => foot.pointer({ type, x: Math.floor(at.x), y: Math.floor(at.y), fine: at, in: 'savvy-foot' })
  const spots = await pads()
  expect(Object.keys(spots)).toEqual(expect.arrayContaining(['lead', 'a1', 's0', 's1', 's2']))
  // Beats pass, nothing is under the pointer: no card, and no words but the count on the flag.
  for (let i = 0; i < 12; i++) await clock.advance(600)
  expect(await inside()).not.toContain('"Text"')
  expect((await pageText(foot)).trim()).toBe('2/3')
  for (const [key, words] of [['a1', 'Run the tests'], ['lead', 'Maliyet'], ['s2', 'Ship it']] as const) {
    await point('move', spots[key] ?? { x: 0, y: 0 })
    const card = await inside()
    expect([key, card.includes('"key":"card"'), card.includes(words)]).toEqual([key, true, true])
    await point('leave', { x: 0, y: 0 })
    // The card waits a moment by the time of day before it shuts (foot-client.tsx, AWAY_MS).
    for (const from = Date.now(); Date.now() - from < 200; );
    await foot.advance(100)
    expect([key, (await inside()).includes('"key":"card"')]).toEqual([key, false])
  }
})

test('world: the fullest scene is taken by the surface, at rest and with its Clients', SKINS, async ($: any, on: any) => {
  await setup($, on)
  for (let i = 0; i < 5; i++) await spawn($, `Job ${i}`)
  await askWorld($, true)
  const wide = { ...FOOT, props: { ...FOOT.props, floatColumns: 160 } }
  const rest = await $.ui.mount(wide as never)
  expect((await layersOf(rest)).filter(key => ['turf', 'land', 'a1', 'a5', 'plan', 'lead'].includes(key))).toEqual(['turf', 'land', 'a1', 'a5', 'plan', 'lead'])
  await comeAlive(rest)
  await rest.unmount()
  const alive = await $.ui.mount({ ...wide, requestId: 'beside-2' } as never)
  expect((await clientsOf(alive)).filter(name => name === 'client').length).toBe((await layersOf(alive)).includes('life-live') ? 6 : 1)
  expect(JSON.stringify(await alive.drawn()).length).toBeLessThan(100_000)
})

test('world: a minimised window, which reports no width, leaves the scene as wide as it was', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await askWorld($, true)
  const foot = await $.ui.mount(FOOT as never)
  const { width } = floated(await foot.drawn()).props
  await foot.unmount()
  const minimised = await $.ui.mount({ ...FOOT, requestId: 'beside-3', props: { ...FOOT.props, floatColumns: 0, floatRows: 0 } } as never)
  expect(floated(await minimised.drawn()).props.width).toBe(width)
})

// Every Client of the scene is loaded by the engine with its own imports (foot-ink, foot-lay, foot-card): each draws,
// not only when called by hand as foot-seat.ts does (second review, item 6, 2026-12-07).
test('world: the engine loads each Client of the scene with the files it imports, and each draws', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const first = await $.ui.mount(FOOT as never)
  await comeAlive(first)
  await first.unmount()
  const foot = await $.ui.mount({ ...FOOT, requestId: 'beside-2' } as never)
  const isMoved = (await layersOf(foot)).includes('life-live')
  for (const key of ['savvy-foot', 'savvy-foot-probe', ...(isMoved ? ['savvy-foot-life', 'savvy-foot-a1'] : [])]) expect([key, JSON.stringify(await foot.drawn({ in: key })).startsWith('{"type":"Box"')]).toEqual([key, true])
  expect(JSON.stringify(await foot.drawn({ in: 'savvy-foot' }))).toContain('"key":"hit-')
})

test('world: a helper at work is a crab on the box, not a card under the newest words; the closed look keeps its card', SKINS, async ($: any, on: any) => {
  const { world } = await setup($, on)
  await askWorld($, true)
  await spawn($, 'Run the tests')
  await mainWrote($, world, LAST_WORDS)
  const open = await $.ui.mount(wordsRow(LAST_WORDS))
  expect(drawnByKey(await open.drawn(), 'agent-a1')).toBeUndefined()
  await open.unmount()
  await askWorld($, false)
  const closed = await $.ui.mount(wordsRow(LAST_WORDS))
  expect(drawnByKey(await closed.drawn(), 'agent-a1')).toBeDefined()
})

// Ledger R140: a draw that throws or runs out of time while the worker is busy left the box's edge bare, the scene gone.
// Once `/break-agents` is run, the helpers' list is written as what the scene cannot walk, so its draw throws.
const BREAKER = {
  plugins: [
    ...SKINS.plugins,
    {
      name: 'agents-breaker',
      register(on: any) {
        let isBroken = false
        on('command.run', { command: 'break-agents' }, () => {
          isBroken = true
          return { text: '' }
        })
        on('state.set', { plugin: 'savvy-progress', key: 'agents' }, ($: any, e: any, next: any) => next(isBroken ? { ...e, value: 5 } : e))
      },
    },
  ],
}
const breakAgents = async ($: any): Promise<void> => {
  await $.command.run({ command: 'break-agents', args: '' } as never)
  await spawn($, 'Write the notes')
}

test('world: a scene draw that throws after a whole one draws the last facts again, its helper still on the box', BREAKER, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const whole = await $.ui.mount(FOOT as never)
  expect((await layersOf(whole)).filter(key => ['a1', 'lead'].includes(key))).toEqual(['a1', 'lead'])
  await whole.unmount()

  await breakAgents($)
  const broken = await $.ui.mount({ ...FOOT, requestId: 'beside-2' } as never)
  expect((await layersOf(broken)).filter(key => ['a1', 'lead'].includes(key))).toEqual(['a1', 'lead'])
})

test('world: a scene whose first draw throws is left to the engine, as before', BREAKER, async ($: any, on: any) => {
  await setup($, on)
  await askWorld($, true)
  await breakAgents($)
  const first = await $.ui.mount(FOOT as never)
  expect((await first.drawn())?.type).toBe('engine')
})

test('world: once the world is turned off, a draw that throws with it back on is left to the engine', BREAKER, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  await (await $.ui.mount(FOOT as never)).unmount()
  await askWorld($, false)
  await (await $.ui.mount({ ...FOOT, requestId: 'beside-2' } as never)).unmount()
  await askWorld($, true)
  await breakAgents($)
  const after = await $.ui.mount({ ...FOOT, requestId: 'beside-3' } as never)
  expect((await after.drawn())?.type).toBe('engine')
})

// The scene as it floats from the cell beside the prompt: the box anchored over the message box.
const floated = (node: any): any => (node?.props?.anchor === 'above' ? node : (node?.children ?? []).map(floated).find(Boolean))
// The colour of the scene's land, where it is solid.
const landInk = async (ui: any): Promise<string> => /"key":"land-run0"[^}]*"(#[0-9a-f]{6})"/i.exec(await layer(ui, 'land'))?.[1] ?? ''

test('world: the ground follows the window: a light one gets the light backdrop\'s colour, and with the world off nothing is painted', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await askWorld($, true)
  const dark = await $.ui.mount(FOOT as never)
  const darkInk = await landInk(dark)
  await dark.unmount()
  await askLight($, true)
  const light = await $.ui.mount(FOOT as never)
  const lightInk = await landInk(light)
  await light.unmount()

  expect(luminance(lightInk)).toBeGreaterThan(0.4)
  expect(luminance(darkInk)).toBeLessThan(0.1)
  await askWorld($, false)
  const off = await $.ui.mount(FOOT as never)
  expect(JSON.stringify(await off.drawn())).not.toContain('"land-')
  await off.unmount()
})
