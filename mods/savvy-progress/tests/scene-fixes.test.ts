import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import type { AgentRun } from '../types'
import { textWidth } from '../hooks/format'
import { setLang } from '../hooks/i18n'
import { wrap } from '../hooks/strip-card'
import { aboutTree } from '../hooks/about'
import { stepsTree } from '../hooks/detail-work'
import { crewSvg } from '../hooks/strip-crew'
import { SCENE_H } from '../hooks/strip-land'
import { ownRoom } from '../hooks/strip-mate'
import { withCrew } from '../hooks/strip-memory'
import { SCENE_CSS } from '../hooks/strip-motion'
import { layoutOf, sceneSvg } from '../hooks/strip-scene'
import { trackSvg } from '../hooks/strip-stones'

// The strip scene's small truths: what a stone, a card and a bubble say must match what is under way.

const step = (subject: string, status: string) => ({ subject, status })
const track = (steps: { subject: string; status: string }[], isLive = true) => trackSvg(steps, layoutOf({ width: 600, steps }), { ticked: [], isLive })

test('no stone pulses as under way while no step is', () => {
  expect(track([step('a', 'completed'), step('b', 'pending'), step('c', 'pending')])).not.toContain(' now"')
  expect(track([step('a', 'completed'), step('b', 'in_progress'), step('c', 'pending')])).toContain('i-run now')
})

// Rule D: idle things are still. A step left under way while no crab works on it is a still ring.
test('the step under way pulses only while the session works', () => {
  const steps = [step('a', 'completed'), step('b', 'in_progress')]
  expect(track(steps, false)).toContain('class="i-run"')
  expect(track(steps, false)).not.toContain(' now"')
})

test('a plan of one step not yet done draws no done path', () => {
  expect(track([step('a', 'pending')])).not.toContain('i-ok')
  expect(track([step('a', 'in_progress')])).not.toContain('i-ok')
  expect(track([step('a', 'completed'), step('b', 'pending')])).toContain('class="i-ok"')
})

test("the owner's bubble has the room right of his crab when the teammate stands to his left", () => {
  expect(ownRoom({ from: 400, mate: 112.5, width: 600 })).toBeGreaterThan(72)
  expect(ownRoom({ from: 100, mate: 400, width: 600 })).toBeLessThan(300)
})

test('a word wider than the card is cut to the card', () => {
  const lines = wrap('see mods/savvy-progress/hooks/strip-card-and-a-very-long-file-name.ts now', 120, 2)
  for (const line of lines) expect(textWidth(line, 12.5)).toBeLessThanOrEqual(120)
})

const run = (patch: Partial<AgentRun>): AgentRun => ({
  id: 'h1', type: 'general-purpose', description: 'Read every file of the strip scene and report what is wrong with each of them', model: 'claude-opus-5-5',
  effort: 'high', status: 'running', startedAt: 0, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0.4, steps: 0, round: 1, toolCount: 1, lastKind: 'read', ...patch,
})

test("a helper's card stays inside the scene with its job, two-line task and cost", () => {
  setLang('en')
  const steps = [step('a', 'in_progress')]
  const lay = layoutOf({ width: 800, steps })
  const { hovers } = crewSvg({ box: { width: 800, height: SCENE_H }, at: lay.at, standIndex: 0, stand: lay.stand, steps, helpers: [{ run: run({ trade: 'read' }), motion: '' }], now: 60_000 })
  const card = /class="cd [^"]*" transform="translate\([\d.-]+,([\d.-]+)\)"><rect class="cbg" width="\d+" height="(\d+)"/.exec(hovers)
  expect(card).not.toBeNull()
  expect(Number(card?.[1])).toBeGreaterThanOrEqual(0)
  expect(Number(card?.[1]) + Number(card?.[2])).toBeLessThanOrEqual(SCENE_H)
})

test('a helper still at work for an earlier step is not counted for the next one', () => {
  const early = run({ id: 'early', planStep: { subject: 'one', at: 1, of: 2 } })
  const seen = withCrew([step('one', 'completed'), step('two', 'in_progress')], [early])
  expect(seen[0]?.crew?.length).toBe(1)
  expect(seen[1]?.crew?.length).toBe(0)
})

test("a step keeps its key when the full history drops its oldest step", () => {
  const ui = { Box: 'Box', Text: 'Text', Svg: 'Svg', Button: 'Button' }
  const ev = (n: number) => ({ id: `call-${n}`, tool: 'Read', target: `f${n}`, at: n })
  const ctx = { isDesktop: false, inner: 80, at: 0, limit: null, onLog: () => undefined } as never
  const keysOf = (from: number) => {
    const tree = stepsTree(ui, run({ history: Array.from({ length: 5 }, (_, i) => ev(from + i)) }), ctx) as unknown as { children: { props: { key: string } }[] }
    return tree.children.map(one => one.props.key)
  }
  // The newest step (call-5) sat at place 4 and, once call-1 was dropped, at place 3: its key must not follow the place.
  expect(keysOf(1)[0]).toBe(keysOf(2)[1])
})

test("a working helper's card does not repeat the plan step the page's head already names", () => {
  setLang('tr')
  const ui = { Box: 'Box', Text: 'Text' }
  const helper = run({ planStep: { subject: 'Formu bağla', at: 2, of: 6 } })
  const text = (planSaid?: string) => JSON.stringify(aboutTree(ui, helper, planSaid === undefined ? {} : { planSaid }))
  expect(text('Formu bağla')).not.toContain('Formu bağla')
  expect(text(undefined)).toContain('Formu bağla')
  expect(JSON.stringify(aboutTree(ui, { ...helper, status: 'done' }, { planSaid: 'Formu bağla' }))).toContain('Formu bağla')
})

// Rule D: no decoration loops. The land, the sky, the flag and the weather stand still; only work and breath move.
test('the scene loops no decoration', () => {
  expect(SCENE_CSS).not.toMatch(/\.(tw|dr|gl|sw|fl|wave|drop|flake|bolt|pf|pn)\{[^}]*animation/)
  for (const loop of SCENE_CSS.matchAll(/animation:\w+ ([\d.]+)s[^;}]*infinite/g)) expect(Number(loop[1])).toBeLessThanOrEqual(4.6)
})

// The owner's Mac must not spend on an idle strip: with no crab at work, the scene's one loop is the slow breath.
test('an idle scene loops nothing but a very slow breath', () => {
  for (const mood of ['sleeping', 'working', 'happy', 'worried'] as const) {
    const steps = [step('a', 'completed'), step('b', 'in_progress')]
    const { source } = sceneSvg({ width: 600, crew: [], mood, steps, sky: { phase: 'day', at: 0 } })
    const body = source.slice(source.lastIndexOf('</style>'))
    expect(body).not.toMatch(/class="[^"]*\b(br|now|d[123]|live|chk|zz|car|ty[123])\b/)
    expect(body).toContain('class="sl"')
  }
})
