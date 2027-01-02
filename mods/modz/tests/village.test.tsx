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
    // The sky the backdrop drew, exactly as given.
    on('command.run', { command: 'sky' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'sky' }, JSON.parse(e.args))

      return next(e)
    })
    // This chat's turn is over, and it is alone.
    on('command.run', { command: 'rest' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'savvy-progress', key: 'self' }, { id: 's', project: 'work', title: 'Köy', isWorking: false, asks: [], since: 1 })
      await $.state.set({ plugin: 'savvy-progress', key: 'chats' }, [])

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

test('with more chats than the picture holds one line counts them in words, and its button opens the page listing them', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a', { state: 'waiting' }), ...Array.from({ length: 11 }, (_, i) => other(`b${i}`))])
  const drawn = JSON.stringify(await ui.drawn())
  expect(drawn).toContain('13 sohbet')
  expect(drawn).toContain(' · 1 çalışıyor')
  expect(drawn).toContain(' · 1 seni bekliyor')
  expect((await ui.find({ key: 'village-chats' }))?.props?.label).toBe('Sohbetleri gör')
  await ui.press({ key: 'village-chats' })
  expect(await ui.find({ key: 'modz-home' })).toBeDefined()
})

test('chats each listed by name are not counted again, and with no Agents row there is no button to a page that is not there', PLUGINS, async ($: any, on: any) => {
  const ui = await hubWith($, on, [other('a')], ['modz', 'skins'])
  const drawn = JSON.stringify(await ui.drawn())
  expect(drawn).toContain('Öteki a')
  expect(drawn).not.toContain('2 sohbet')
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

test('a chat alone needs no telling apart: no number over its crab, no line under the banner', PLUGINS, async ($: any, on: any) => {
  const alone = await hubWith($, on, [])

  expect(JSON.stringify(await alone.drawn())).not.toContain('"children":["1 "]')
  expect(villageIn(await alone.findAll({ type: 'Svg' }))?.source ?? '').not.toContain('font-weight="700" fill="#1F1E1D">1</text>')
  expect(JSON.stringify(await alone.drawn())).not.toContain('village-row-')
})

test('the banner shows the sky the backdrop behind the chat shows; a value that is not a sky leaves the hour`s own', PLUGINS, async ($: any, on: any) => {
  const own = (await villageOf($, on))?.source
  const skyOf = async (sky: unknown) => {
    await $.command.run({ command: 'sky', args: JSON.stringify(sky) })

    return (await drawAgain($))?.source
  }
  const dusk = await skyOf({ phase: 'dusk', at: 1 })
  const day = await skyOf({ phase: 'day', at: 0.5 })
  const rainyDay = await skyOf({ phase: 'day', at: 0.5, weather: 'rain' })

  expect(day).not.toBe(dusk)
  expect(rainyDay).not.toBe(day)
  expect(rainyDay).toContain('class="s-rain"')
  expect(dusk).not.toContain('class="s-rain"')
  expect(await skyOf({ phase: 'noon', at: 2 })).toBe(own)
  // The place, the season and the snow on the ground too; a word it does not know is passed over, the hour kept.
  const istanbul = await skyOf({ phase: 'day', at: 0.5, where: 'istanbul', season: 'winter' })
  expect([day, istanbul].map(source => source?.includes('class="f-rose0"'))).toEqual([false, true])
  expect(await skyOf({ phase: 'day', at: 0.5, where: 'istanbul', season: 'winter', isWhite: true })).not.toBe(istanbul)
  expect((await skyOf({ phase: 'day', at: 0.5, where: 'tropic' }))?.includes('b-palm')).toBe(true)
  expect(await skyOf({ phase: 'day', at: 0.5, where: 'atlantis', season: 4, moon: 'full' })).toBe(day)
})

test('the shore is a still picture whose every ink has its colour in a dark and in a light window', PLUGINS, async ($: any, on: any) => {
  await villageOf($, on)
  for (const sky of [{ phase: 'day', at: 0.4 }, { phase: 'night', at: 0.5, weather: 'storm' }, { phase: 'dawn', at: 0.5, weather: 'snow' }, { phase: 'dusk', at: 0.5, where: 'istanbul', season: 'autumn' }, { phase: 'day', at: 0.5, where: 'tropic' }, { phase: 'night', at: 0.5, where: 'london' }, { phase: 'day', at: 0.5, where: 'desert' }, { phase: 'dawn', at: 0.5, where: 'mountain', isWhite: true }]) {
    await $.command.run({ command: 'sky', args: JSON.stringify(sky) })
    const source = (await drawAgain($))?.source ?? ''
    const inks = new Set([...source.matchAll(/var\(--([a-z]+\d?)\)/g)].map(found => found[1]))
    expect(inks.size).toBeGreaterThan(10)
    for (const ink of inks) expect(source.split(`--${ink}:#`).length).toBe(3)
    expect(source).not.toMatch(/NaN|undefined/)
  }
})

test("the lighthouse's lamp is lit by night, and by day only while a chat works", PLUGINS, async ($: any, on: any) => {
  await villageOf($, on)
  const lampUnder = async (phase: string) => {
    await $.command.run({ command: 'sky', args: JSON.stringify({ phase, at: 0.5 }) })

    return (await drawAgain($))?.source.includes('b-beam')
  }
  expect(await lampUnder('day')).toBe(true)
  await $.command.run({ command: 'rest', args: '' })
  expect(await lampUnder('day')).toBe(false)
  expect(await lampUnder('night')).toBe(true)
})

// The Plan page's own picture, on top of the page the hub opens.
async function planPageOf($: any, on: any, world: 'on' | 'off') {
  await villageOf($, on, { world, done: 1 })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'open-plan' })
  const hero = (await ui.findAll({ type: 'Svg' })).find((one: any) => one.props?.isInteractive === true && one.props?.width > 200)
  await ui.unmount()

  return String(hero?.props.source ?? '')
}

test('with the world on, the Plan page walks its steps along the same shore', PLUGINS, async ($: any, on: any) => {
  const source = await planPageOf($, on, 'on')
  expect(source).toContain('id="vs-sea"')
  expect(source).toContain('class="way"')
  expect(source).toContain('class="flag"')
})

test('with the world off, the Plan page keeps its plain land', PLUGINS, async ($: any, on: any) => {
  const source = await planPageOf($, on, 'off')
  expect(source).not.toContain('id="vs-sea"')
  expect(source).toContain('class="way"')
})
