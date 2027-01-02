// With no MODZ_LANG the hub and the catalog speak English, in the film's words; MODZ_LANG=tr keeps Turkish.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 60 } } as const
const ENGLISH = {}
const TURKISH_ONLY = /[çğıöşüİ]/

// Stand-ins for the mods that report: each writes its own card, the literal state reference the engine needs.
const reporters = [
  {
    name: 'savvy-progress',
    register(on: any) {
      on('command.run', { command: 'report' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, { pane: 'agents', detail: '3 running', tone: 'live', at: 3 })

        return next(e)
      })
    },
  },
  {
    name: 'test-badge',
    register(on: any) {
      on('command.run', { command: 'report' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'test-badge', key: 'hub' }, { pane: 'tests', detail: '128/128 passed', tone: 'ok', at: 1 })

        return next(e)
      })
    },
  },
]

// Every word the tree draws: Text children, button labels, Svg alt text and the Svg's own text.
const drawnText = async (ui: any): Promise<string> => JSON.stringify(await ui.drawn())

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the hub lists its rows in English, with the upkeep folded until asked (${surface})`, { plugins: reporters }, async ($: any, on: any) => {
    stubWorld(on, { env: ENGLISH })
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'report', args: '' })
    const ui = await $.ui.mount({ ...PANE, surface })
    const text = await drawnText(ui)

    // The desktop names its sections only to somebody new to the panel; after that the rows alone.
    const sections = surface === 'terminal' ? [/Work/, /Safety/, /Meters & settings/, /▸ Mods/] : [/▸/]
    for (const word of [...sections, /Upkeep/, /Agents/, /Restore points/, /Usage/, /Look/, /3 running/]) expect(text).toMatch(word)
    // The head no longer counts the mods that are on: it says nothing a person acts on.
    expect(text).not.toMatch(/mods on/)
    expect(await ui.find({ key: 'open-modz-mods' })).toBeUndefined()
    expect((await ui.find({ key: 'fold-upkeep' }))?.props.label).toBe('Upkeep')
    expect(text).not.toMatch(/▸ \d+ rows?/)
    await ui.press({ key: 'fold-upkeep' })
    expect(await drawnText(ui)).toMatch(/Mods/)
    // The fold's label is the same open or shut: a woken engine replays a press only on the same label.
    expect((await ui.find({ key: 'fold-upkeep' }))?.props.label).toBe('Upkeep')
    if (surface === 'terminal') {
      expect(text).toMatch(/Now/)
      expect((await ui.find({ key: 'open-focus-agents' }))?.props.label).toBe('Open Agents')
      expect((await ui.find({ key: 'open-tests' }))?.props.label).toBe('Open')
    } else {
      expect(await ui.find({ key: 'open-focus-agents' })).toBeUndefined()
      // On the desktop a row's name is the button, its label the row's title.
      expect((await ui.find({ key: 'open-tests' }))?.props).toMatchObject({ plain: true, label: 'Tests' })
    }
    expect(text).not.toMatch(TURKISH_ONLY)
  })

  test(`a quiet hub says so in English (${surface})`, async ($: any, on: any) => {
    stubWorld(on, { env: ENGLISH })
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const text = await drawnText(await $.ui.mount({ ...PANE, surface }))

    expect(text).toMatch(surface === 'terminal' ? /All quiet/ : /Claude is ready/)
    expect(text).not.toMatch(TURKISH_ONLY)
  })

  test(`the catalog lists every mod in English (${surface})`, async ($: any, on: any) => {
    stubWorld(on, { env: ENGLISH })
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const text = await drawnText(await $.ui.mount({ ...PANE, requestId: 'modz-mods', surface }))

    for (const word of [/Mods/, /17 mods · all on/, /Work/, /Safety/, /Usage/, /Look/, /Holds risky commands/]) expect(text).toMatch(word)
    // The terminal's list keeps the health word, the origin and the surfaces; the desktop's has the plain names.
    for (const word of surface === 'terminal' ? [/all healthy/, /from karanb192\/cache-tax/, /desktop · terminal/] : [/Risky command brake/, /Ready after a break/]) expect(text).toMatch(word)
    expect(text).not.toMatch(TURKISH_ONLY)
  })
}

test('with no catalog both panes say it could not be read, in English', async ($: any, on: any) => {
  stubWorld(on, { env: ENGLISH, files: {} })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const hub = await drawnText(await $.ui.mount({ ...PANE, surface: 'desktop' }))
  const catalog = await drawnText(await $.ui.mount({ ...PANE, requestId: 'modz-mods', surface: 'desktop' }))

  expect(hub).toMatch(/the mod list could not be read/)
  expect(catalog).toMatch(/The mod list could not be read/)
  expect(catalog).toMatch(/marketplace\.json\) is missing or lists no mods/)
  expect(hub + catalog).not.toMatch(TURKISH_ONLY)
})

test('/modz answers in English and the catalog tab opens as Mods', async ($: any, on: any) => {
  const w = stubWorld(on, { env: ENGLISH })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const answer = await $.command.run({ command: 'modz', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // The hub's own upkeep rows wait in a folded section.
  await ui.press({ key: 'fold-upkeep' })
  await ui.press({ key: 'open-modz-mods' })

  expect(answer?.text).toBe('Opened the modz panel.')
  expect(w.titles['modz']).toBe('modz · Mods')
  // The catalog is a page of the hub's one pane, not a tab of its own.
  expect(w.up).toEqual(['modz'])
  expect(await ui.find({ key: 'mod-savvy-progress' })).toBeDefined()
})

test('MODZ_LANG=tr keeps the Turkish tab title and answer', async ($: any, on: any) => {
  const w = stubWorld(on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const answer = await $.command.run({ command: 'modz', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // The hub's own upkeep rows wait in a folded section.
  await ui.press({ key: 'fold-upkeep' })
  await ui.press({ key: 'open-modz-mods' })

  expect(answer?.text).toBe('modz paneli açıldı.')
  expect(w.up).toEqual(['modz'])
  expect(await drawnText(ui)).toMatch(/17 mod · hepsi açık/)
})
