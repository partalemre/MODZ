// Pictures of the scene on the message box's edge for tools/preview/foot.py: every layer the hook paints, in its
// order, each a tree in the surface's cells; and a sheet of every creature in every outfit at the sizes the scene
// draws them. Each is printed as `@@FOOT@@<label>@@<json>`; the test checks only that each scene drew.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { setLang } from '../hooks/i18n'
import { footOf, merged } from '../hooks/foot'
import { crabRects } from '../hooks/crabs'
import { FOOT_ROWS, crabPlaces } from '../hooks/foot-client'
import { sceneOf } from '../hooks/foot-hook'
import { land, lifeFacts } from '../hooks/foot-land'
import { lookAt } from '../hooks/looks'
import Far from '../hooks/foot-far'
import Grove from '../hooks/foot-grove'
import Life from '../hooks/foot-life'
import type { LifeProps } from '../hooks/foot-life'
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
function layers(helpers: number, opts: { isNight: boolean; hover?: string }) {
  const foot = footOf(scene(helpers, opts.isNight), COLS)
  const life: LifeProps = { cols: COLS, rise: foot.rise, isNight: opts.isNight, isLively: true, ...lifeFacts(foot, COLS) }
  const crabs = [...foot.helpers, foot.lead].map(crab => {
    const one = seated(sceneOf(foot, crab.id))
    one.draw()
    if (crab.id === foot.lead.id && opts.hover !== undefined) one.surface.state = { ...one.surface.state, hover: opts.hover }

    return JSON.parse(one.draw())
  })
  const ground = { type: 'Box', props: { width: COLS, height: FOOT_ROWS.rest, children: land(UI, foot, COLS) } }

  const groves = (['m', 'n'] as const).map(depth => Grove({ cols: COLS, clear: life.clear ?? [], depth } as never, still() as never))

  return [Far({ cols: COLS } as never, still() as never), ...groves, Life(life as never, still() as never), ground, ...crabs].map(tree => JSON.parse(JSON.stringify(tree)))
}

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
