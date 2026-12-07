// The lines under the village (hooks/village.ts `rowOf`, hub-desk.tsx): each chat by its name, this one marked "bu
// sohbet", what it is doing on a line of its own, and its helpers at work under it. Read through the hub, as
// village.test.tsx reads the banner: savvy-progress' code is not a test file's to import.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

// Stand-ins for skins (the world pref) and savvy-progress (this chat, its agents and the others), each setting its
// value exactly as given. Each spells its refs inside its hook: the engine runs a stand-in's hook on its own.
const skins = {
  name: 'skins',
  register(on: any) {
    on('command.run', { command: 'world' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'skins', key: 'prefs' }, { world: e.args === 'on' })

      return next(e)
    })
  },
}
const crew = {
  name: 'savvy-progress',
  register(on: any) {
    on('command.run', { command: 'self-as' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'self' }, JSON.parse(e.args))

      return next(e)
    })
    on('command.run', { command: 'agents-as' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, JSON.parse(e.args))

      return next(e)
    })
    on('command.run', { command: 'chats-as' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'chats' }, JSON.parse(e.args))

      return next(e)
    })
  },
}
const PLUGINS = { plugins: [skins, crew] }
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const VILLAGE_H = 72
const villageIn = (svgs: any[]) => svgs.find((one: any) => one.props?.isInteractive === true && one.props?.height === VILLAGE_H)?.props as { source: string } | undefined
const SELF = { id: 's', project: 'work', title: 'Köy', isWorking: true, asks: [], since: 1 }
const other = (id: string, over: Record<string, unknown> = {}) => ({ id, project: 'work', title: `Öteki ${id}`, state: 'idle', minutes: 1, ...over })

type Facts = { others: unknown[]; self?: unknown; agents?: unknown[]; env?: Record<string, string> }

// The hub after the stand-ins said these facts, mounted for a test to read.
async function hubWith($: any, on: any, facts: Facts) {
  stubWorld(on, facts.env === undefined ? {} : { env: facts.env })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'world', args: 'on' })
  await $.command.run({ command: 'self-as', args: JSON.stringify(facts.self ?? SELF) })
  await $.command.run({ command: 'agents-as', args: JSON.stringify(facts.agents ?? []) })
  await $.command.run({ command: 'chats-as', args: JSON.stringify(facts.others) })

  return $.ui.mount({ ...PANE, surface: 'desktop' })
}

// The drawn rows' text, line by line as the person reads them: one Text per line, its parts joined.
const textOf = (node: any): string => (typeof node === 'string' ? node : (node?.children ?? []).map(textOf).join(''))
const rowBoxes = (node: any): any[] =>
  typeof node !== 'object' || node === null ? [] : String(node.props?.key ?? '').startsWith('village-row-') ? [node] : (node.children ?? []).flatMap(rowBoxes)
const rowLines = async (ui: any): Promise<string[]> => rowBoxes(await ui.drawn()).flatMap((box: any) => box.children.map(textOf))

test('each crab carries a number, and its lines under the banner say whose chat it is, what it is doing and who helps it', PLUGINS, async ($: any, on: any) => {
  const helpers = [{ id: 'x', name: 'Pip', title: 'Testler', minutes: 2, costUsd: 0 }, { id: 'y', name: 'Mako', title: 'Belgeler', minutes: 1, costUsd: 0 }]
  const ui = await hubWith($, on, { others: [other('a', { state: 'waiting', title: 'Rapor' }), other('b', { title: 'Harita', plan: { done: 1, total: 4, at: 2, step: 'İki' }, agents: helpers })] })
  const source = villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? ''
  const drawn = JSON.stringify(await ui.drawn())

  // The same number over the crab and at the head of its line, in the tag's colour.
  for (const tag of [1, 2, 3]) {
    expect(source).toContain(`font-weight="700" fill="#1F1E1D">${tag}</text>`)
    expect(drawn).toContain(`"children":["${tag} "]`)
  }
  expect(drawn).toContain('#E58A5F')
  // This chat by its name, told apart by a quiet "bu sohbet" after it rather than instead of it.
  expect(await rowLines(ui)).toEqual([
    '1 Köy · bu sohbet', 'Çalışıyor · şimdi',
    '2 Rapor', 'Seni bekliyor · 1 dk',
    '3 Harita', 'Dinleniyor · 1 dk · Adım 2/4: İki', '  ↳ Pip: Testler', '  ↳ Mako: Belgeler',
  ])
})

test('more than three helpers: three lines, the rest counted', PLUGINS, async ($: any, on: any) => {
  const helpers = ['Pip', 'Mako', 'Lumo', 'Tide', 'Kelp'].map((name, i) => ({ id: `h${i}`, name, title: `İş ${i}`, minutes: 1, costUsd: 0 }))
  const ui = await hubWith($, on, { others: [other('a', { title: 'Harita', agents: helpers })] })
  const lines = await rowLines(ui)

  expect(lines.filter(line => line.startsWith('  ↳'))).toEqual(['  ↳ Pip: İş 0', '  ↳ Mako: İş 1', '  ↳ Lumo: İş 2'])
  expect(lines).toContain('  +2 daha')
})

test('the rows in English', PLUGINS, async ($: any, on: any) => {
  const helpers = [{ id: 'x', name: 'Pip', title: 'Tests', minutes: 2, costUsd: 0 }, { id: 'y', name: 'Mako', title: 'Docs', minutes: 1, costUsd: 0 }]
  const ui = await hubWith($, on, { env: { MODZ_LANG: 'en' }, self: { ...SELF, title: 'Village' }, others: [other('a', { state: 'waiting', title: 'Report', agents: helpers })] })

  expect(await rowLines(ui)).toEqual(['1 Village · this chat', 'At work · now', '2 Report', 'Waiting for you · 1m', '  ↳ Pip: Tests', '  ↳ Mako: Docs'])
})

test('a chat alone with helpers at work gets its row, untagged, its helpers under it', PLUGINS, async ($: any, on: any) => {
  const run = { id: 'h1', type: 'Explore', description: 'Dosyaları tara', model: 'claude-opus-5-5', status: 'running', startedAt: 0, look: 0, contextTokens: 0, contextMax: 0, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0 }
  const ui = await hubWith($, on, { others: [], agents: [run] })
  const lines = await rowLines(ui)

  expect(lines[0]).toBe('Köy · bu sohbet')
  expect(lines.at(-1)).toMatch(/^ {2}↳ \S.*: Dosyaları tara$/)
  expect(villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? '').not.toContain('font-weight="700" fill="#1F1E1D">1</text>')
})

test('a chat alone with no helpers has no row', PLUGINS, async ($: any, on: any) => {
  expect(await rowLines(await hubWith($, on, { others: [] }))).toEqual([])
})

test('this chat with no name yet is called "this chat" once, not twice', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, { self: { ...SELF, title: '', isWorking: false }, others: [other('a')] })

  expect((await rowLines(ui))[0]).toBe('1 Bu sohbet')
})
