// The village at the top of the hub (hooks/village.ts): drawn only with `/skin world on` on the desktop, one crab per
// chat of this project, each as far along as its plan has got, and the same facts always the very same picture.
// village.ts draws with savvy-progress' code, which a test file cannot import: it is read here through the hub.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

// Stand-ins for skins (the world pref), savvy-progress (this chat and the others) and plan-steps (the plan). Each
// spells its refs inside its hook: the engine runs a stand-in's hook on its own, without this file's other names.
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
    on('command.run', { command: 'chats' }, async ($: any, e: any, next: any) => {
      const others = Number(e.args || '1')
      const chat = (i: number) => ({ id: `o${i}`, project: 'work', title: `Öteki ${i}`, state: 'idle', minutes: 1 })
      await $.state.set({ plugin: 'savvy-progress', key: 'self' }, { id: 's', project: 'work', title: 'Köy', isWorking: true, asks: [], since: 1 })
      await $.state.set({ plugin: 'savvy-progress', key: 'chats' }, [...Array.from({ length: others }, (_, i) => chat(i)), { id: 'far', project: 'elsewhere', title: 'Uzak', state: 'idle', minutes: 1 }])

      return next(e)
    })
    // This chat's own agents exactly as given, as savvy-progress keeps them.
    on('command.run', { command: 'agents-as' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, JSON.parse(e.args))

      return next(e)
    })
    // The others exactly as given, as savvy-progress keeps them from their heartbeats.
    on('command.run', { command: 'chats-as' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'self' }, { id: 's', project: 'work', title: 'Köy', isWorking: true, asks: [], since: 1 })
      await $.state.set({ plugin: 'savvy-progress', key: 'chats' }, JSON.parse(e.args))

      return next(e)
    })
  },
}
const plan = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'plan' }, async ($: any, e: any, next: any) => {
      const done = Number(e.args)
      const statusOf = (i: number) => {
        if (i < done) return 'completed'
        return i === done ? 'in_progress' : 'pending'
      }
      const steps = ['Bir', 'İki', 'Üç', 'Dört'].map((subject, i) => ({ id: String(i), subject, status: statusOf(i) }))
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, steps)

      return next(e)
    })
  },
}
const PLUGINS = { plugins: [skins, crew, plan] }
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

type Setup = { surface?: 'desktop' | 'terminal'; world?: 'on' | 'off'; others?: number; done?: number }

// The village is the hub's one Svg 72 px tall (the wordmark is a framed picture too, the row marks are small).
const VILLAGE_H = 72
const villageIn = (svgs: any[]) => svgs.find((one: any) => one.props?.isInteractive === true && one.props?.height === VILLAGE_H)?.props as { source: string; alt: string } | undefined

// The hub drawn after the stand-ins said their facts.
async function villageOf($: any, on: any, setup: Setup = {}) {
  const surface = setup.surface ?? 'desktop'
  stubWorld(on)
  await $.session.start({ surface, isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'world', args: setup.world ?? 'on' })
  await $.command.run({ command: 'chats', args: String(setup.others ?? 1) })
  if (setup.done !== undefined) await $.command.run({ command: 'plan', args: String(setup.done) })
  return drawAgain($, surface)
}

// The village as a fresh mount of the hub draws it now.
async function drawAgain($: any, surface: 'desktop' | 'terminal' = 'desktop') {
  const ui = await $.ui.mount({ ...PANE, surface })
  const village = villageIn(await ui.findAll({ type: 'Svg' }))
  await ui.unmount()

  return village
}

// Each crab stands in a group moved to its feet; its x is the group's left edge plus half a crab. In the order of the
// chats (`lift-v0` is this chat's), whatever order they are drawn in.
const crabXs = (source: string): number[] =>
  [...source.matchAll(/<g transform="translate\(([\d.]+),[\d.]+\)"><g class="lift lift-v(\d)/g)].sort((a, b) => Number(a[2]) - Number(b[2])).map(m => Number(m[1]) + 15)

test('with the world on, the desktop hub draws the village: this chat and the others of this project', PLUGINS, async ($: any, on: any) => {
  const village = await villageOf($, on)
  expect(village).toBeDefined()
  expect(village?.alt).toContain('Köy: Çalışıyor')
  expect(village?.alt).toContain('Öteki 0: Dinleniyor')
  // A chat of another project is not one of this village's.
  expect(village?.alt).not.toContain('Uzak')
  expect(crabXs(village?.source ?? '')).toHaveLength(2)
})

test('with the world off the desktop hub draws no village', PLUGINS, async ($: any, on: any) => {
  expect(await villageOf($, on, { world: 'off' })).toBeUndefined()
})

test('the terminal hub draws no village, even with the world on', PLUGINS, async ($: any, on: any) => {
  expect(await villageOf($, on, { surface: 'terminal' })).toBeUndefined()
})

test('one crab per chat, at most six, the rest said as +N', PLUGINS, async ($: any, on: any) => {
  const village = await villageOf($, on, { others: 8 })
  expect(crabXs(village?.source ?? '')).toHaveLength(6)
  expect(village?.source).toContain('>+3</text>')
  expect(village?.alt).toContain('+3')
})

test("this chat's crab stands as far along as its plan has got; chats with no plan start apart", PLUGINS, async ($: any, on: any) => {
  const early = crabXs((await villageOf($, on, { done: 1, others: 3 }))?.source ?? '')
  // This chat first, then the others at the start, each a crab's width from the last.
  const [main, ...others] = early
  for (let i = 1; i < others.length; i += 1) expect((others[i] ?? 0) - (others[i - 1] ?? 0)).toBeGreaterThanOrEqual(30)
  expect(main).toBeGreaterThan(others.at(-1) ?? Infinity)
  await $.command.run({ command: 'plan', args: '3' })
  const later = (await drawAgain($))?.source ?? ''
  expect(crabXs(later)[0]).toBeGreaterThan(main ?? Infinity)
})

test("a crab's card names its chat, its state and its step", PLUGINS, async ($: any, on: any) => {
  const source = (await villageOf($, on, { done: 1 }))?.source ?? ''
  expect(source).toContain('font-weight="600">Bu sohbet: Köy</tspan>')
  expect(source).toContain('Çalışıyor')
  expect(source).toContain('Adım 2/4: İki')
  expect(source).toContain('font-weight="600">Öteki 0</tspan>')
})

const other = (id: string, over: Record<string, unknown> = {}) => ({ id, project: 'work', title: `Öteki ${id}`, state: 'idle', minutes: 1, ...over })

// The hub after the stand-ins said these other chats, mounted for a test to look into and press.
async function hubWith($: any, on: any, others: unknown[], enabled?: string[]) {
  stubWorld(on, { enabled })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'world', args: 'on' })
  await $.command.run({ command: 'chats-as', args: JSON.stringify(others) })

  return $.ui.mount({ ...PANE, surface: 'desktop' })
}

test("another chat's crab stands as far along as its heartbeat's plan, and its card says its step", PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { plan: { done: 3, total: 4, at: 4, step: 'Dört' } }), other('b')])
  const source = villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? ''
  const [, far, none] = crabXs(source)
  expect(far).toBeGreaterThan((none ?? Infinity) + 100)
  expect(source).toContain('Adım 4/4: Dört')
})

test('a waiting chat carries a still balloon over its crab, and its card says it waits for you first', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { state: 'waiting' }), other('b')])
  const source = villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? ''
  expect(source.match(/<g class="wait"/g)).toHaveLength(1)
  expect(source).not.toContain('f-warn live')
  expect(source).toContain('<tspan class="f-warn" font-weight="600">Seni bekliyor · 1 dk</tspan>')
})

test('under the banner one line counts the chats in words, and its button opens the page listing them', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { state: 'waiting' }), other('b')])
  const drawn = JSON.stringify(await ui.drawn())
  expect(drawn).toContain('3 sohbet')
  expect(drawn).toContain(' · 1 çalışıyor')
  expect(drawn).toContain(' · 1 seni bekliyor')
  expect((await ui.find({ key: 'village-chats' }))?.props?.label).toBe('Sohbetleri gör')
  await ui.press({ key: 'village-chats' })
  expect(await ui.find({ key: 'modz-home' })).toBeDefined()
})

test('with no Agents row the line still counts, with no button to a page that is not there', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a')], ['modz', 'skins'])
  expect(JSON.stringify(await ui.drawn())).toContain('2 sohbet')
  expect(await ui.find({ key: 'village-chats' })).toBeUndefined()
})

test('this chat alone has no counting line', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [])
  expect(villageIn(await ui.findAll({ type: 'Svg' }))).toBeDefined()
  expect(await ui.find({ key: 'village-chats' })).toBeUndefined()
  expect(JSON.stringify(await ui.drawn())).not.toContain('1 sohbet')
})

test('the same facts give the very same source',PLUGINS, async ($: any, on: any) => {
  const first = (await villageOf($, on, { done: 2 }))?.source
  const again = (await drawAgain($))?.source
  expect(first).toBeDefined()
  expect(again).toBe(first)
})

// Each hover area as the card after it names it, beside the crab of that key: the area's middle must be the crab's.
const pairsOf = (source: string) => {
  const zones = new Map([...source.matchAll(/<rect class="hk" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"[^>]*\/><g class="cd cd-(v\d)"/g)].map(m => [m[3], Number(m[1]) + Number(m[2]) / 2]))
  const crabs = new Map([...source.matchAll(/<g transform="translate\(([\d.]+),[\d.]+\)"><g class="lift lift-(v\d)"/g)].map(m => [m[2], Number(m[1]) + 15]))

  return [...crabs].map(([key, x]) => ({ key, crab: x, zone: zones.get(key) }))
}

test("every crab's hover area lies on that crab, at any pane width and number of chats", PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { state: 'waiting' }), other('b', { plan: { done: 1, total: 4, at: 2, step: 'İki' } }), other('c'), other('d'), other('e'), other('f')])
  await ui.unmount()
  for (const bodyColumns of [24, 50, 120]) {
    const drawn = await $.ui.mount({ ...PANE, surface: 'desktop', props: { bodyColumns } })
    const source = villageIn(await drawn.findAll({ type: 'Svg' }))?.source ?? ''
    await drawn.unmount()
    const pairs = pairsOf(source)
    expect(pairs).toHaveLength(6)
    for (const pair of pairs) expect(Math.abs((pair.zone ?? -1) - pair.crab)).toBeLessThan(1)
  }
})

test('the banner scales inside its frame rather than running past it', PLUGINS, async ($: any, on: any) => {
  const source = (await villageOf($, on))?.source ?? ''
  expect(source).toMatch(/^<svg [^>]*width="100%" viewBox="0 0 \d+ 72"/)
  expect(source).not.toMatch(/^<svg [^>]*height=/)
})

test("a crab's card says how long its chat has been in that state", PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { state: 'waiting', minutes: 7 }), other('b', { minutes: 75 })])
  const source = villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? ''
  expect(source).toContain('>Seni bekliyor · 7 dk</tspan>')
  expect(source).toContain('Dinleniyor · 1 sa 15 dk')
})

test("another chat's crab is drawn as that chat's own scene draws it: the dress its heartbeat says, else the resting crab", PLUGINS, async ($: any, on: any) => {
  const worn = { costume: 'test', accent: '#E9B949', shell: '#4FA3C7', eyes: 'wide', kind: 'sonnet' }
  const ui = await hubWith($, on, [other('a', { dress: worn }), other('b'), other('c', { dress: { costume: '<svg>', shell: 'red', eyes: 'dot' } })])
  const source = villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? ''

  // The first other wears its test outfit on its own blue shell, a hermit under its spiral shell.
  expect(source).toContain('class="c-test')
  expect(source).toContain('#4FA3C7')
  expect(source).toContain('<g class="bk">')
  // One that says no dress, or a malformed one, is the resting crab on the brand's shell, as this chat's own is here:
  // nothing it wrote is drawn.
  expect(source.match(/class="c-other/g)?.length).toBe(3)
  expect(source).not.toContain('<svg>')
  expect(source).not.toContain('"red"')
})

// The drawn rows' text, line by line as the person reads them: one Text per line, its parts joined.
const textOf = (node: any): string => (typeof node === 'string' ? node : (node?.children ?? []).map(textOf).join(''))
const rowBoxes = (node: any): any[] =>
  typeof node !== 'object' || node === null ? [] : String(node.props?.key ?? '').startsWith('village-row-') ? [node] : (node.children ?? []).flatMap(rowBoxes)
const rowLines = async (ui: any): Promise<string[]> => rowBoxes(await ui.drawn()).flatMap((box: any) => box.children.map(textOf))

test('each crab carries a number, and its lines under the banner say whose chat it is, what it is doing and who helps it', PLUGINS, async ($: any, on: any) => {
  const helpers = [{ id: 'x', name: 'Pip', title: 'Testler', minutes: 2, costUsd: 0 }, { id: 'y', name: 'Mako', title: 'Belgeler', minutes: 1, costUsd: 0 }]
  const ui = await hubWith($, on, [other('a', { state: 'waiting', title: 'Rapor' }), other('b', { title: 'Harita', plan: { done: 1, total: 4, at: 2, step: 'İki' }, agents: helpers })])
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
  const ui = await hubWith($, on, [other('a', { title: 'Harita', agents: helpers })])
  const lines = await rowLines(ui)

  expect(lines.filter(line => line.startsWith('  ↳'))).toEqual(['  ↳ Pip: İş 0', '  ↳ Mako: İş 1', '  ↳ Lumo: İş 2'])
  expect(lines).toContain('  +2 daha')
})

test('the rows in English', PLUGINS, async ($: any, on: any) => {
  const helpers = [{ id: 'x', name: 'Pip', title: 'Tests', minutes: 2, costUsd: 0 }]
  stubWorld(on, { env: { MODZ_LANG: 'en' } })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'world', args: 'on' })
  await $.command.run({ command: 'chats-as', args: JSON.stringify([other('a', { state: 'waiting', title: 'Report', agents: helpers })]) })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await rowLines(ui)).toEqual(['1 Köy · this chat', 'At work · now', '2 Report', 'Waiting for you · 1m', '  ↳ Pip: Tests'])
})

test('a chat alone needs no telling apart: no number over its crab, no line under the banner', PLUGINS, async ($: any, on: any) => {
  const alone = await hubWith($, on, [])

  expect(JSON.stringify(await alone.drawn())).not.toContain('"children":["1 "]')
  expect(villageIn(await alone.findAll({ type: 'Svg' }))?.source ?? '').not.toContain('font-weight="700" fill="#1F1E1D">1</text>')
  expect(await rowLines(alone)).toEqual([])
})

test('a chat alone with helpers at work gets its row, untagged, its helpers under it', PLUGINS, async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'world', args: 'on' })
  await $.command.run({ command: 'chats-as', args: '[]' })
  const run = { id: 'h1', type: 'Explore', description: 'Dosyaları tara', model: 'claude-opus-5-5', status: 'running', startedAt: 0, look: 0, contextTokens: 0, contextMax: 0, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0 }
  await $.command.run({ command: 'agents-as', args: JSON.stringify([run]) })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const lines = await rowLines(ui)

  expect(lines[0]).toBe('Köy · bu sohbet')
  expect(lines.at(-1)).toMatch(/^ {2}↳ \S.*: Dosyaları tara$/)
  expect(villageIn(await ui.findAll({ type: 'Svg' }))?.source ?? '').not.toContain('font-weight="700" fill="#1F1E1D">1</text>')
})
