// The footer's panel button: on the desktop the prompt footer's mode labels gain "modz panel", which puts the hub in
// the panel without the keyboard and never takes it away (the app's ✕ does). The terminal keeps its footer.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const FOOTER = { plugin: 'modz', component: 'SessionMode', viewport: { columns: 100, rows: 40 }, props: { modes: ['focus', 'memory paused'] } } as const

function walk(node: any, out: any[] = []): any[] {
  if (node === null || typeof node !== 'object') return out
  out.push(node)
  for (const child of node.children ?? []) walk(child, out)

  return out
}

const textOf = (tree: any) => walk(tree).flatMap(node => (node.children ?? []).filter((c: unknown) => typeof c === 'string')).join('')
const panelOf = (tree: any) => walk(tree).find(node => node.type === 'Button' && node.props?.key === 'modz-panel')

async function desktop($: any, on: any) {
  const w = stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })

  return { w, ui: await $.ui.mount({ ...FOOTER, surface: 'desktop' }) }
}

test('the desktop footer keeps the engine’s labels and adds a dim control that says it is the modz panel', async ($: any, on: any) => {
  const { ui } = await desktop($, on)
  const tree = await ui.drawn()

  expect(textOf(tree)).toContain('focus & memory paused')
  expect(panelOf(tree)?.props).toMatchObject({ label: 'modz paneli', plain: true, dimColor: true })
})

test('with no labels the footer holds the control alone', async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...FOOTER, surface: 'desktop', props: { modes: [] } })
  const tree = await ui.drawn()

  expect(panelOf(tree)).toBeDefined()
  expect(walk(tree).filter(node => node.type === 'Text')).toHaveLength(0)
})

test('a press while the hub is listed as shown keeps it, and opens it again without the keyboard: one press, one hub', { options: { openOnStart: true } }, async ($: any, on: any) => {
  const { w, ui } = await desktop($, on)
  expect(w.up).toEqual(['modz'])

  // The app may have folded its panel while the engine still lists the hub: a press must show it, never close it.
  await ui.press({ key: 'modz-panel' })
  expect(w.up).toEqual(['modz'])
  await ui.press({ key: 'modz-panel' })
  expect(w.up).toEqual(['modz'])
  expect(w.focused).toEqual([])
})

test('a press while the hub is already listed closes and reopens it, so the app hears it and shows the panel again', { options: { openOnStart: true } }, async ($: any, on: any) => {
  const { w, ui } = await desktop($, on)
  w.opened.splice(0)

  // An open of an open pane tells the app nothing (measured on engine 2.1.335): a folded panel would stay folded.
  await ui.press({ key: 'modz-panel' })

  expect(w.opened).toEqual(['close:modz', 'modz'])
  expect(w.up).toEqual(['modz'])
})

test('with the hub closed one press opens it', async ($: any, on: any) => {
  const { w, ui } = await desktop($, on)
  expect(w.up).toEqual([])

  await ui.press({ key: 'modz-panel' })
  expect(w.up).toEqual(['modz'])
})

test('a press over another mod’s pane brings the hub back on stage', async ($: any, on: any) => {
  const { w, ui } = await desktop($, on)
  // Another mod's pane holds the panel: the hub stepped aside.
  w.up.splice(0, w.up.length, 'plan')

  await ui.press({ key: 'modz-panel' })

  expect(w.up.at(-1)).toBe('modz')
})

test('the terminal footer is left to the engine', async ($: any, on: any) => {
  stubWorld(on)
  // The engine's own footer, beneath every plugin.
  on('ui.render', () => ({ type: 'Text', children: ['focus & memory paused'] }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...FOOTER, surface: 'terminal' })

  expect(panelOf(await ui.drawn())).toBeUndefined()
})

// The footer's button is always there, the strip's mod loaded or not: the strip is not drawn during a survey or
// before the hub says it is on, so the footer is the way to the panel that is always there.
test('with the session strip’s mod loaded the footer still draws its panel button', async ($: any, on: any) => {
  on('command.list', () => ({ value: [{ name: 'agents-info', description: 'Agents', source: 'plugin', plugin: 'savvy-progress@modz' }] }))
  const { ui } = await desktop($, on)

  expect(panelOf(await ui.drawn())).toBeDefined()
})

// Ledger R140: a draw that throws or runs out of time while the worker is busy took the button away with it.
test('a footer draw that throws after a whole one still holds the panel button, with the last labels, and it opens the hub', async ($: any, on: any) => {
  const { w, ui } = await desktop($, on)
  expect(panelOf(await ui.drawn())).toBeDefined()
  await ui.unmount()

  // A mode list the footer cannot join makes the draw throw.
  const broken = await $.ui.mount({ ...FOOTER, surface: 'desktop', props: { modes: null } })
  const tree = await broken.drawn()
  expect(panelOf(tree)).toBeDefined()
  expect(textOf(tree)).toContain('focus & memory paused')
  await broken.press({ key: 'modz-panel' })
  expect(w.up).toEqual(['modz'])
})

test('a footer whose first draw throws is left to the engine, as before', async ($: any, on: any) => {
  stubWorld(on)
  on('ui.render', () => ({ type: 'Text', children: ['focus'] }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount({ ...FOOTER, surface: 'desktop', props: { modes: null } })

  expect(panelOf(await ui.drawn())).toBeUndefined()
})

test('a new session forgets the last footer: its first draw that throws is left to the engine', async ($: any, on: any) => {
  const { ui } = await desktop($, on)
  expect(panelOf(await ui.drawn())).toBeDefined()
  await ui.unmount()
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })

  const broken = await $.ui.mount({ ...FOOTER, surface: 'desktop', props: { modes: null } })
  expect(panelOf(await broken.drawn())).toBeUndefined()
})
