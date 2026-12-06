// The world look (`/skin world on`): the window's backdrop is the sky with the land at its foot
// (hooks/backdrop-scene.ts `worldSvg`); nothing of this mod stands over the message box, and the session's scene is
// drawn open, its hover cards kept, under the conversation's newest row, where new helpers drop in.
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { backdropKey, WORLD_SCENE, worldSvg } from '../hooks/backdrop-scene'
import type { BackdropSpec } from '../hooks/backdrop-scene'
import { setLang } from '../hooks/i18n'
import { sceneSvg } from '../hooks/strip-scene'
import type { SceneSpec } from '../hooks/strip-scene'
import { test, BAND, SECOND, drawnByKey, pageText, setup, spawn } from './fixtures'

// What the desktop draws of a scene of many short tags (look.md, Length): above this it can leave the scene out.
const DESKTOP_ROOM = 55_000
const NOW = 10 * 3_600_000
const MINUTE = 60 * SECOND
const COST_LABEL = '>Maliyet</tspan>'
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

test('the open scene keeps its cards, with time and cost, and has no frame', () => {
  setLang('tr')
  const open = sceneSvg(scene({ isOpen: true, lead: { busyMs: 37 * MINUTE, cost: 4.2 } })).source
  const closed = sceneSvg(scene({ lead: { busyMs: 37 * MINUTE, cost: 4.2 } })).source

  expect(open).toContain('class="cd')
  expect(open).toContain('class="turf"')
  expect(open).toContain('<g class="bd">')
  expect(open).not.toContain('clip-path="url(#win)"')
  // The session crab's card and both helpers' cards say what they cost.
  expect(open.split(COST_LABEL).length - 1).toBe(3)
  expect(closed).toContain('id="win"')
})

test('a helper just started drops into the open scene from its top edge, once; the closed scene keeps its rise', () => {
  setLang('tr')
  const open = sceneSvg(scene({ isOpen: true })).source
  const closed = sceneSvg(scene()).source

  expect(open).toContain('<g class="fallin">')
  expect(open).toMatch(/\.fallin\{animation:fallin [\d.]+s both\}/)
  expect(open).toMatch(REDUCED)
  expect(sceneSvg(scene({ isOpen: true, helpers: [{ run: run({ id: 'h1' }), motion: '' }] })).source).not.toContain('<g class="fallin">')
  expect(closed).not.toContain('fallin')
  expect(closed).toContain('<g class="arr">')
})

const HEAVIEST: BackdropSpec = { sky: { phase: 'night', at: 0.3, weather: 'storm' }, mood: 'working', at: NOW }

test('the world is the sky and the three ranges at the foot, no scene in it, the same each time, short enough', () => {
  const svg = worldSvg(HEAVIEST)
  const root = /^<svg[^>]*>/.exec(svg)?.[0] ?? ''

  expect(root).not.toContain('viewBox')
  for (const range of ['b-far', 'b-mid', 'b-near']) expect(svg).toContain(`<path class="${range}"`)
  expect(svg).not.toContain('class="turf"')
  expect(svg).not.toContain('<g class="bd">')
  expect(svg.length).toBeLessThan(DESKTOP_ROOM)
  expect(svg).toMatch(REDUCED)
  expect(worldSvg(HEAVIEST)).toBe(svg)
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
      },
    },
  ],
}
const askWorld = ($: any, isOn: boolean) => $.command.run({ command: 'world', args: isOn ? 'on' : 'off' } as never)
const LAST_WORDS = 'Sonuçlar gelince bakacağım.'
const callRow = (id: string) => ({ plugin: 'savvy-progress', surface: 'desktop' as const, component: 'ToolUse' as const, requestId: id, props: { tool_use_id: id, tool: 'Read', input: {}, isRunning: false, isErrored: false, isInterrupted: false } })
const wordsRow = (text: string) => ({ plugin: 'savvy-progress', surface: 'desktop' as const, component: 'AssistantMessage' as const, requestId: `w-${text.length}`, props: { text } })
// The open scene is the row's picture drawn at the conversation column's width; a helper's card has a crab of its own.
const sceneIn = async (row: any): Promise<string | undefined> => ((await row.findAll({ type: 'Svg' })) as any[]).map(svg => svg.props?.source as string).find(source => source.includes('viewBox="0 0 720 120"'))
// One model request of the main loop that wrote `words`.
async function mainWrote($: any, world: { stepAnswer?: string }, words: string): Promise<void> {
  world.stepAnswer = words
  const stream = $.turn.step({ turnId: 'main-1', index: 0, model: 'claude-opus-5-5', messageCount: 1 })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

test('desktop: the world a look names is the sky and land alone, kept while nothing it shows changes', async ($: any, on: any) => {
  const { clock } = await setup($, on)
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop', props: { scene: WORLD_SCENE, plugin: 'skins', glass: false } })
  const before = (await ui.find({ type: 'Svg' }))?.props?.source as string

  expect(before).toContain('<path class="b-near"')
  expect(before).not.toContain('class="turf"')
  await clock.advance(MINUTE)
  expect((await ui.find({ type: 'Svg' }))?.props?.source).toBe(before)
})

test('band: with the world on the area over the message box holds nothing of this mod; off, it is as before', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await spawn($, 'Run the tests')
  await askWorld($, true)
  const empty = await $.ui.mount(DESK)
  expect((await empty.drawn())?.type).toBe('engine')
  await empty.unmount()
  // The terminal keeps its line of words.
  expect(await pageText(await $.ui.mount({ ...BAND, surface: 'terminal' }))).toContain('maliyet')
  await askWorld($, false)
  const band = await $.ui.mount(DESK)
  expect(drawnByKey(await band.drawn(), 'savvy-strip')).toBeDefined()
  expect(drawnByKey(await band.drawn(), 'savvy-band')).toBeDefined()
})

test('world: the scene stands under the newest call alone, and follows the conversation down', SKINS, async ($: any, on: any) => {
  await setup($, on)
  await askWorld($, true)
  await $.tool.call({ tool: 'Read', tool_use_id: 'tu-1', file_path: '/w/a.ts' })
  const first = await $.ui.mount(callRow('tu-1'))
  const second = await $.ui.mount(callRow('tu-2'))

  expect(await sceneIn(first)).toContain('class="cd')
  expect(await sceneIn(second)).toBeUndefined()
  await $.tool.call({ tool: 'Read', tool_use_id: 'tu-2', file_path: '/w/b.ts' })
  expect(await sceneIn(first)).toBeUndefined()
  expect(await sceneIn(second)).toContain('class="cd')
})

test('world: the newest words carry the scene, earlier words and calls do not; a helper at work has no card there', SKINS, async ($: any, on: any) => {
  const { world } = await setup($, on)
  await askWorld($, true)
  await $.tool.call({ tool: 'Read', tool_use_id: 'tu-1', file_path: '/w/a.ts' })
  await spawn($, 'Run the tests')
  await mainWrote($, world, `Ara haber.\n\n${LAST_WORDS}`)
  const words = await $.ui.mount(wordsRow(LAST_WORDS))
  const older = await $.ui.mount(wordsRow('Önce dosyalara bakıyorum.'))
  const call = await $.ui.mount(callRow('tu-1'))

  expect(await sceneIn(words)).toContain('<g class="bd">')
  expect(await sceneIn(older)).toBeUndefined()
  expect(await sceneIn(call)).toBeUndefined()
  // The helper is a crab in the scene, not a card of its own under the row.
  expect(drawnByKey(await words.drawn(), 'agent-a1')).toBeUndefined()
})

test('closed look: no scene under any row, and the helper at work keeps its card under the newest words', SKINS, async ($: any, on: any) => {
  const { world } = await setup($, on)
  await askWorld($, false)
  await spawn($, 'Run the tests')
  await mainWrote($, world, LAST_WORDS)
  const words = await $.ui.mount(wordsRow(LAST_WORDS))

  expect(await sceneIn(words)).toBeUndefined()
  expect(drawnByKey(await words.drawn(), 'agent-a1')).toBeDefined()
})
