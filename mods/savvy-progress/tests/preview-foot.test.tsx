// Pictures of the scene on the message box's edge for tools/preview/foot.py: every layer the hook paints, in its
// order, each a tree in the surface's cells; and a sheet of every creature in every outfit at the sizes the scene
// draws them. Each is printed as `@@FOOT@@<label>@@<json>`; the test checks only that each scene drew.
import { expect } from 'claude-code/testing'

import type { AgentRun, OutsideWorker } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf, merged } from '../hooks/foot'
import { crabRects } from '../hooks/crabs'
import { FOOT_ROWS, crabPlaces } from '../hooks/foot-client'
import { groundSeen } from '../hooks/foot-ground'
import { laidOf, sceneOf } from '../hooks/foot-hook'
import { lookAt } from '../hooks/looks'
import Far from '../hooks/foot-far'
import Life from '../hooks/foot-life'
import Near from '../hooks/foot-near'
import Plan from '../hooks/foot-plan'
import { turf } from '../hooks/foot-turf'
import type { Sky } from '../hooks/sun'
import type { LiveFigure } from '../hooks/outside-join'
import type { SceneSpec } from '../hooks/strip-scene'
import { seated } from './foot-seat'
import { test, SECOND } from './fixtures'

/** The test runner's console: tools/preview/foot.py reads the scenes it prints. */
declare const console: { log: (text: string) => void }

const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND
const COLS = 122
const UI = { Box: 'Box', Text: 'Text' } as never
const MODELS = ['claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5', 'claude-opus-5-5']
const TRADES = ['build', 'search', 'test', 'design', 'read']
const run = (o: Partial<AgentRun> & { id: string }): AgentRun =>
  ({ type: 'general-purpose', description: 'Sahneyi çiz', model: 'claude-opus-5-5', effort: 'high', status: 'running', startedAt: NOW - 10 * MINUTE, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 1.2, steps: 1, round: 1, toolCount: 1, lastKind: 'edit', ...o }) as AgentRun
const scene = (helpers: number, isNight: boolean): SceneSpec => ({
  width: 900,
  crew: [run({ id: 'main', isMain: true, model: 'claude-fable-5-2', trade: 'design' } as Partial<AgentRun> & { id: string })],
  mood: 'working',
  steps: Array.from({ length: 7 }, (_, i) => ({ subject: `Adım ${i + 1}`, status: i < 3 ? 'completed' : i === 3 ? 'in_progress' : 'pending' })),
  sky: { phase: isNight ? 'night' : 'day', at: 0.4 },
  helpers: Array.from({ length: helpers }, (_, i) => ({ run: run({ id: `h${i}`, look: i + 1, model: MODELS[i], trade: TRADES[i] } as Partial<AgentRun> & { id: string }), motion: '' as const })),
  now: NOW,
  lead: { busyMs: 37 * MINUTE, cost: 4.2 },
})
const still = (surface: Record<string, unknown> = {}) => ({ elements: UI, state: undefined, columns: COLS, isWindowFocused: false, isMotionReduced: true, setState: () => undefined, every: () => () => undefined, ...surface })

// Every layer in the hook's order, each with the rows it stands in; the session crab's last, with a card when asked.
type Shown = { isNight: boolean; hover?: string; outside?: SceneSpec['outside']; sky?: Partial<Sky>; steps?: SceneSpec['steps'] }
function layers(helpers: number, opts: Shown) {
  const base = scene(helpers, opts.isNight)
  const sky: Sky = { ...base.sky, season: 'summer', ...opts.sky }
  const foot = footOf({ ...base, ...(opts.steps === undefined ? {} : { steps: opts.steps }), sky, outside: opts.outside }, COLS)
  const inks = groundSeen(sky, 'dark', null)
  const facts = { cols: COLS, laid: laidOf(foot), air: foot.air, inks }
  const life: any = { ...still(), setState: (next: unknown) => (life.state = next) }
  Life({ ...facts, isLively: true } as never, life)
  life.state = { ...life.state, t: 40 }
  const crab = (one: typeof foot.lead) => {
    const seat = seated(sceneOf(foot, one.id))
    seat.draw()
    if (one.id === foot.lead.id && opts.hover !== undefined) seat.surface.state = { ...seat.surface.state, hover: opts.hover }

    return JSON.parse(seat.draw())
  }
  const ground = { type: 'Box', props: { width: COLS, height: FOOT_ROWS.rest, children: [turf(UI, COLS, inks.sand2)] } }
  const plan = { cols: COLS, laid: facts.laid, isAllDone: foot.steps.every(step => step.state === 'done') }

  return [ground, Far(facts as never, still() as never), Near(facts as never, still() as never), Life({ ...facts, isLively: true } as never, life), ...foot.helpers.map(crab), Plan(plan as never, still() as never), crab(foot.lead)].map(tree => JSON.parse(JSON.stringify(tree)))
}

const steps = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ subject: `Adım ${i + 1}`, status: i < at ? 'completed' : i === at ? 'in_progress' : 'pending' }))
const say = (label: string, drawn: unknown[]): void => console.log(`@@FOOT@@${label}@@${JSON.stringify({ cols: COLS, layers: drawn })}`)

// `@<scale>` in a label has tools/preview/foot.py shoot it on a screen of that scale, for which the scene was laid out.
test('preview: the scene on screens of every scale, and in every weather and season', () => {
  setLang('tr')
  const screen = globalThis as { devicePixelRatio?: number }
  const was = screen.devicePixelRatio
  try {
    for (const scale of [1, 1.25, 1.5, 1.75, 2]) {
      screen.devicePixelRatio = scale
      say(`scale@${scale}`, layers(3, { isNight: false }))
    }
  } finally {
    if (was === undefined) delete screen.devicePixelRatio
    else screen.devicePixelRatio = was
  }
  say('air-rain', layers(1, { isNight: false, sky: { weather: 'rain', wind: 1, season: 'spring' } }))
  say('air-snow', layers(1, { isNight: false, sky: { weather: 'snow', season: 'winter' } }))
  say('air-wind', layers(1, { isNight: false, sky: { weather: 'cloudy', wind: 2, season: 'autumn' } }))
  say('air-winter-night', layers(1, { isNight: true, sky: { season: 'winter' } }))
  say('plan-done', layers(0, { isNight: false, steps: steps(5, 5) }))
  say('plan-long', layers(2, { isNight: false, steps: steps(20, 11) }))
  say('plan-twelve', layers(2, { isNight: true, steps: steps(12, 10) }))
  say('plan-none', layers(1, { isNight: false, steps: [] }))
  expect(layers(0, { isNight: false }).length).toBe(6)
})

test('preview: the scene with none to five helpers, by day and night, and with a card open', () => {
  setLang('tr')
  for (const helpers of [0, 1, 3, 5]) {
    for (const isNight of [false, true]) {
      const drawn = layers(helpers, { isNight })
      expect(drawn.length).toBeGreaterThan(3)
      console.log(`@@FOOT@@scene-${helpers}-${isNight ? 'night' : 'day'}@@${JSON.stringify({ cols: COLS, layers: drawn })}`)
    }
  }
  console.log(`@@FOOT@@scene-card@@${JSON.stringify({ cols: COLS, layers: layers(3, { isNight: true, hover: 'c:h0' }) })}`)
  expect(crabPlaces(footOf(scene(3, false), COLS), COLS)).toHaveLength(4)
})

// The workers from outside beside the session's own helper: one of each kind, Dimi's with three sub-agents at work.
const outside = (worker: OutsideWorker, more: Partial<LiveFigure> = {}): LiveFigure => ({
  worker, id: worker, startedBy: 'claude', task: 'Testleri say ve özetle', now: 'Alt ajan 1 · Glob: **/*.test.ts', folder: 'proje', path: '/p', startedAt: NOW - 4 * MINUTE, updatedAt: NOW, state: 'working', model: 'ornek-model', tokens: 9700, steps: 7, origin: 'chat', isThisProject: true, ...more,
})
const DIMI = outside('dimi', {
  source: 'worker', mode: 'plan',
  helpers: ['Explore', 'Explore', 'Plan', 'Explore'].map((type, i) => ({ id: `s${i}`, name: `Alt ajan ${i + 1}`, type, task: 'Test dosyalarını say', steps: 4 + i, state: i === 3 ? 'done' : 'working' })),
})

test('preview: the workers from outside, by day and night, and Dimi\'s card open', () => {
  setLang('tr')
  const figures = [outside('chatgpt'), outside('gemini'), DIMI]
  for (const isNight of [false, true]) {
    const drawn = layers(1, { isNight, outside: { figures, enrich: {}, more: 0, hasLog: true } })
    expect(drawn.length).toBeGreaterThan(6)
    console.log(`@@FOOT@@outside-${isNight ? 'night' : 'day'}@@${JSON.stringify({ cols: COLS, layers: drawn })}`)
  }
  console.log(`@@FOOT@@outside-card@@${JSON.stringify({ cols: COLS, layers: layers(1, { isNight: true, hover: 'c:x-dimi-dimi', outside: { figures, enrich: {}, more: 0, hasLog: true } }) })}`)
})

// Every outfit a crab may wear, on every creature, as the scene draws them (merged boxes on the 30×28 grid).
const COSTUMES = ['other', 'fable', 'heavy', 'careful', 'medium', 'light', 'explore', 'read', 'write', 'test', 'ship', 'radio', 'lead', 'plan', 'review', 'design', 'guard', 'mate']
const KINDS = [undefined, 'fable', 'mythos', 'opus', 'sonnet', 'haiku'] as const

test('preview: a sheet of every creature in every outfit', () => {
  const sheet = KINDS.map((kind, k) =>
    COSTUMES.map(costume => merged(crabRects({ costume, look: { ...lookAt(k), ...(kind === undefined ? {} : { kind }) } }))),
  )
  expect(sheet.flat().every(rects => rects.length > 10)).toBe(true)
  console.log(`@@SHEET@@crabs@@${JSON.stringify({ kinds: KINDS.map(kind => kind ?? 'crab'), costumes: COSTUMES, sheet })}`)
})
