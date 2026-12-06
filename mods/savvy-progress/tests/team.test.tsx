import { expect } from 'claude-code/testing'

import { setLang } from '../hooks/i18n'
import { fitRow } from '../hooks/strip'
import { buttonW, chipWidth, FACT_GAP } from '../hooks/strip-chips'
import { TEAM_W, teamArt, teamFrom } from '../hooks/strip-team'
import { test, BAND, setup, threeRunning } from './fixtures'

// The strip's teammate chip: who else works on this project, read from the transceiver mod's `team` state.

const MINUTE = 60_000
const NOW = Date.parse('2026-11-17T12:00:00Z')
const EN = { lang: 'en' } as const
const DESK = { ...BAND, surface: 'desktop' } as const

// Stands for transceiver (it owns `team`) and the MODZ hub (it says it runs and records the home values it hears).
const TRANSCEIVER = {
  name: 'transceiver',
  register(on: any) {
    on('command.run', { command: 'team-set' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'transceiver', key: 'team' }, JSON.parse(e.args))
      return {}
    })
    on('command.run', { command: 'team-shown' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'teamShown' })).value ?? null) }))
  },
}
const HUB = {
  name: 'modz',
  register(on: any) {
    const homes: unknown[] = []
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)
      return {}
    })
    on('state.set', { key: 'home' }, async ($: any, e: any, next: any) => {
      homes.push({ from: e.plugin, value: e.value })
      return next(e)
    })
    on('command.run', { command: 'heard-home' }, async () => ({ text: JSON.stringify(homes) }))
  },
}
// Stands for plan-steps: a plan whose step under way has a long title.
const PLAN = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'plan-set' }, async ($: any) => {
      const steps = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, subject: `Giriş formunu bağla ve hataları açık açık göster ${i}`, status: i < 2 ? 'completed' : 'pending' }))
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, steps.map((one, i) => (i === 2 ? { ...one, status: 'in_progress' } : one)))
      return {}
    })
  },
}
const PLUGINS = { plugins: [TRANSCEIVER, HUB, PLAN] }

const team = (o: { unread?: number; isAgent?: boolean; mates?: number; at?: number } = {}) => ({
  roomId: 'r1',
  repo: 'o/r',
  mates: [{ name: 'Ayla', at: o.at ?? NOW - MINUTE, branch: 'feature/login' }, { name: 'Can', at: NOW - 90 * MINUTE }].slice(0, o.mates ?? 1),
  unread: o.unread ?? 0,
  last: { id: 'm1', name: 'Ayla', text: 'Tests pass on my side, merging after lunch', ts: NOW, isAgent: o.isAgent ?? false },
})
const setTeam = ($: any, value: unknown) => $.command.run({ command: 'team-set', args: JSON.stringify(value) } as never)

test('team: with nobody else on the project there is no chip and no gap', PLUGINS, async ($, on) => {
  await setup($, on, EN)
  await setTeam($, null)
  const ui = await $.ui.mount(DESK)
  expect(await ui.find({ key: 'savvy-chip-press-team' })).toBeUndefined()
  expect(await ui.find({ key: 'savvy-chip-press-cost' })).toBeDefined()
})

test('team: without the transceiver mod the strip draws as before', async ($, on) => {
  await setup($, on, EN)
  const ui = await $.ui.mount(DESK)
  expect(await ui.find({ key: 'savvy-chip-press-team' })).toBeUndefined()
  expect(await ui.find({ key: 'savvy-chip-press-tokens' })).toBeDefined()
})

test('team: someone working now reads as a presence: name, line of work, the others counted', async () => {
  setLang('en')
  const { full } = teamArt(teamFrom(team({ mates: 2 }))!, NOW)
  expect(full.alt).toBe('Ayla is working now, on the line of work feature/login, and 1 more on this project')
  expect(full.source).toContain('feature/login')
  expect(full.source).toContain('+1')
  const away = teamArt(teamFrom(team({ at: NOW - 2 * 60 * MINUTE }))!, NOW).full
  expect(away.alt).toMatch(/^Ayla worked 2 .* ago$/)
  expect(away.source).not.toContain('feature/login')
})

test('team: an unread line from their AI reads as the message, with the crab mark, in the accent', async () => {
  setLang('en')
  const { full } = teamArt(teamFrom(team({ unread: 2, isAgent: true }))!, NOW)
  expect(full.alt).toBe("Ayla's AI wrote: Tests pass on my side, merging after lunch")
  expect(full.source).toContain('class="f-edit"')
  expect(full.source).toContain('<text class="f-edit"')
  const read = teamArt(teamFrom(team({ unread: 0, isAgent: true }))!, NOW).full
  expect(read.alt).toMatch(/^Ayla is working now/)
})

test('team: the chip keeps one width whatever it says', async () => {
  setLang('en')
  const readings = [team(), team({ mates: 2 }), team({ unread: 3 }), team({ unread: 1, isAgent: true }), team({ at: NOW - 600 * MINUTE })]
  for (const one of readings) {
    const art = teamArt(teamFrom(one)!, NOW)
    expect(art.full.width).toBe(TEAM_W.full)
    expect(art.bare.width).toBe(TEAM_W.bare)
    expect(art.face.width).toBe(TEAM_W.face)
  }
})

test('team: a tight row takes the side value, then the notes, then the face, before any other chip gives way', async () => {
  setLang('en')
  const slot = (id: string, rank: number, note?: string) => ({ chip: { id, label: id, value: '12345', ...(note ? { note } : {}) }, rank, press: () => undefined })
  const mate = { chip: { id: 'team', label: '', value: '' }, rank: 5, press: () => undefined, art: teamArt(teamFrom(team())!, NOW) }
  const [cost, tokens, modz] = [slot('cost', 1, 'up'), slot('tokens', 3), slot('modz', 0)]
  // The facts' widths, and the gaps of a row of four (the teammate with them).
  const used = [cost, tokens, modz].reduce((sum, one) => sum + chipWidth(one.chip), 0) + 3 * FACT_GAP
  const row = (width: number) => fitRow([cost, tokens, mate, modz], width)
  const teamIn = (width: number) => row(width).find(one => one.chip.id === 'team')
  // The teammate is its picture and its named button beside it.
  const press = buttonW('Team messages')
  expect(teamIn(used + TEAM_W.full + press)?.tier).toBe('full')
  expect(teamIn(used + TEAM_W.bare + press)?.tier).toBe('bare')
  expect(teamIn(used + TEAM_W.face + press)?.tier).toBe('face')
  expect(row(used + TEAM_W.face + press)[0]?.chip.note).toBeUndefined()
  const quietUsed = [{ chip: { id: 'cost', label: 'cost', value: '12345' } }, tokens, modz].reduce((sum, one) => sum + chipWidth(one.chip), 0) + 3 * FACT_GAP
  expect(teamIn(quietUsed + TEAM_W.face + press - 1)).toBeUndefined()
  expect(row(quietUsed + TEAM_W.face + press - 1).map(one => one.chip.id)).toEqual(['cost', 'tokens', 'modz'])
})

test('team: only the 5-hour allowance makes way for the face when nothing else is left', async () => {
  setLang('en')
  const slot = (id: string, rank: number) => ({ chip: { id, label: id, value: '12345' }, rank, press: () => undefined })
  const mate = { chip: { id: 'team', label: '', value: '' }, rank: 5, press: () => undefined, art: teamArt(teamFrom(team())!, NOW) }
  const [cost, five, modz] = [slot('cost', 1), slot('five_hour', 5), slot('modz', 0)]
  const room = chipWidth(cost.chip) + chipWidth(modz.chip) + TEAM_W.face + buttonW('Team messages') + 2 * FACT_GAP
  expect(fitRow([cost, five, mate, modz], room).map(one => one.chip.id)).toEqual(['cost', 'team', 'modz'])
  const tight = chipWidth(cost.chip) + chipWidth(modz.chip) + FACT_GAP + 1
  expect(fitRow([cost, five, mate, modz], tight).map(one => one.chip.id)).toEqual(['cost', 'modz'])
})

test('team: an unread line still shows at the narrow widths, in the accent', async () => {
  setLang('en')
  const art = teamArt(teamFrom(team({ unread: 1 }))!, NOW)
  expect(art.bare.source).toContain('<text class="f-edit"')
  expect(art.face.source).toContain('class="b-edit"')
  expect(art.face.source).not.toContain('Tests pass')
  expect(art.face.alt).toBe('Ayla wrote: Tests pass on my side, merging after lunch')
})

test('team: pressing the chip asks the hub to open the Transceiver panel', PLUGINS, async ($, on) => {
  await setup($, on, EN)
  await $.command.run({ command: 'hub-on', args: '' } as never)
  await setTeam($, team({ unread: 1 }))
  const ui = await $.ui.mount(DESK)
  const alts = (await ui.findAll({ type: 'Svg' })).map((n: any) => n.props.alt)
  expect(alts).toContain('Ayla wrote: Tests pass on my side, merging after lunch')
  // No press relies on a blank label: a blank one is a 28 px box at the row's edge in the app (kit/press.tsx).
  for (const b of await ui.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/^[\s\u3164\u2800]*$/)
  expect((await ui.find({ key: 'savvy-chip-press-team' }))?.props?.label).toBe('Team messages')
  await ui.press({ key: 'savvy-chip-press-team' })
  const heard = await $.command.run({ command: 'heard-home', args: '' } as never)
  expect(JSON.parse((heard as { text: string }).text)).toContainEqual({ from: 'savvy-progress', value: expect.objectContaining({ pane: 'transceiver' }) })
})

test('team: a new line from them redraws the strip by itself', PLUGINS, async ($, on) => {
  await setup($, on, EN)
  const ui = await $.ui.mount(DESK)
  expect(await ui.find({ key: 'savvy-chip-press-team' })).toBeUndefined()
  await setTeam($, team({ unread: 1 }))
  const alts = (await ui.findAll({ type: 'Svg' })).map((n: any) => n.props.alt)
  expect(alts).toContain('Ayla wrote: Tests pass on my side, merging after lunch')
})

// The worst case: every optional fact wants in (the plan's long step, helpers at work, both allowances running out,
// a teammate with an unread line, the panel), in Turkish, the widest words. The step is said whole, never cut, and the
// way to the panel is always in the row; which facts fit is fitRow's (runway.test.ts).
for (const cols of [93, 60]) {
  test(`strip: at ${cols} columns the busiest Turkish strip says the step whole and keeps the panel's button`, PLUGINS, async ($, on) => {
    const soon = (minutes: number) => new Date(NOW + minutes * MINUTE).toISOString()
    const rateLimits = [{ kind: 'five_hour', percentUsed: 97, resetsAt: soon(60) }, { kind: 'seven_day', percentUsed: 100, resetsAt: soon(3 * 24 * 60) }]
    await setup($, on, { usage: { cost: { usd: 8888.8 }, rateLimits } })
    await threeRunning($)
    await $.command.run({ command: 'hub-on', args: '' } as never)
    await $.command.run({ command: 'plan-set', args: '' } as never)
    await setTeam($, team({ unread: 4, isAgent: true, mates: 2 }))
    const ui = await $.ui.mount({ ...DESK, props: { ...DESK.props, bodyColumns: cols } })
    expect(await ui.find({ type: 'Text', text: /Giriş formunu bağla ve hataları açık açık göster 2$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /…/ })).toBeUndefined()
    expect((await ui.find({ key: 'savvy-panel' }))?.props?.label).toBe('modz')
    expect(await ui.find({ key: 'savvy-chip-press-plan' })).toBeDefined()
    // The week's allowance is the last fact to leave.
    expect(await ui.find({ key: 'savvy-chip-press-seven_day' })).toBeDefined()
  })
}

// With the panel open the column is narrow. The way to the panel is now one short word, so in a narrow column the
// week's allowance, the cost and the modz button all stay; only at the narrowest does the button leave before them.
test('strip: in a narrow column the week, the cost and the modz button all stay while they fit', PLUGINS, async ($, on) => {
  const rateLimits = [{ kind: 'seven_day', percentUsed: 57, resetsAt: new Date(NOW + 3 * 24 * 60 * MINUTE).toISOString() }]
  await setup($, on, { usage: { cost: { usd: 0.42 }, rateLimits } })
  await $.command.run({ command: 'hub-on', args: '' } as never)
  const has = async (cols: number, key: string) => {
    const ui = await $.ui.mount({ ...DESK, props: { ...DESK.props, bodyColumns: cols } })
    const found = (await ui.find({ key })) !== undefined
    await ui.unmount()
    return found
  }
  const KEYS = ['savvy-chip-press-seven_day', 'savvy-chip-press-cost', 'savvy-panel']
  // One mount at a time: the band takes one place on the desktop.
  const shown = async (cols: number) => {
    const found: boolean[] = []
    for (const key of KEYS) found.push(await has(cols, key))
    return found
  }
  expect(await shown(93)).toEqual([true, true, true])
  expect(await shown(56)).toEqual([true, true, true])
  // Narrower, the three no longer fit: the modz button leaves first (the panel is open when the column is this narrow).
  expect(await shown(50)).toEqual([true, true, false])
})

// The owner (2026-12-06): the word modz itself is the button, orange, and nothing else is written. One real Button, its
// label the same in every language, drawn by an orange bold Text; no pixel wordmark, no "open panel" words.
for (const lang of ['tr', 'en'] as const) {
  test(`strip: the way to the panel is one orange modz button (${lang})`, PLUGINS, async ($, on) => {
    await setup($, on, { lang })
    await $.command.run({ command: 'hub-on', args: '' } as never)
    const ui = await $.ui.mount(DESK)
    const panel = await ui.find({ key: 'savvy-panel' })
    expect(panel?.type).toBe('Button')
    expect(panel?.props?.label).toBe('modz')
    expect(panel?.props?.dimColor).toBeUndefined()
    const word = (await ui.findAll({ type: 'Text', text: 'modz' }))[0]
    expect(word?.props).toEqual(expect.objectContaining({ color: 'claude', bold: true }))
    expect((await ui.findAll({ type: 'Svg' })).some((svg: any) => svg.props?.alt === 'modz')).toBe(false)
    for (const words of [/Paneli aç/, /Open panel/, /Открыть панель/]) expect(await ui.find({ type: 'Text', text: words })).toBeUndefined()
    for (const b of await ui.findAll({ type: 'Button' })) expect(String(b.props.label)).not.toMatch(/panel|Panel|панель/)
  })
}

// Rule A: the strip's words wear the app's own ink. A Text is strong (bold), normal or quiet (dimColor), or takes a
// theme key; never a hex grey and never an in-between weight. The row holds at most one state colour besides modz.
test('strip: no hex neutral and no in-between weight on a Text in the strip, one state colour at most', PLUGINS, async ($, on) => {
  const soon = (minutes: number) => new Date(NOW + minutes * MINUTE).toISOString()
  const rateLimits = [{ kind: 'five_hour', percentUsed: 97, resetsAt: soon(60) }, { kind: 'seven_day', percentUsed: 80, resetsAt: soon(3 * 24 * 60) }]
  await setup($, on, { usage: { cost: { usd: 3.2 }, rateLimits } })
  await threeRunning($)
  await $.command.run({ command: 'hub-on', args: '' } as never)
  await $.command.run({ command: 'plan-set', args: '' } as never)
  const ui = await $.ui.mount(DESK)
  const texts = await ui.findAll({ type: 'Text' })
  expect(texts.length).toBeGreaterThan(3)
  const words = (one: any): string => JSON.stringify(one.children ?? one.props?.children ?? '').slice(0, 60)
  expect(texts.filter((one: any) => /^(#|rgb)/.test(String(one.props?.color ?? ''))).map(words)).toEqual([])
  // The engine gives a bold Text its weight itself; a weight without bold is an in-between grade.
  expect(texts.filter((one: any) => one.props?.weight !== undefined && one.props?.bold !== true).map(words)).toEqual([])
  const accents = texts.map((one: any) => one.props?.color).filter((c: unknown) => c !== undefined && c !== 'claude')
  expect(accents.length).toBeLessThanOrEqual(1)
})

// transceiver hides its own notice for the room whose chip the strip draws, so a line is never said twice.
const shown = async ($: any) => JSON.parse(((await $.command.run({ command: 'team-shown', args: '' } as never)) as { text: string }).text)

test('team: the strip says which room its chip shows, and null when it draws none', PLUGINS, async ($, on) => {
  const { clock } = await setup($, on, EN)
  await setTeam($, team({ unread: 1 }))
  const ui = await $.ui.mount(DESK)
  expect(await ui.find({ key: 'savvy-chip-press-team' })).toBeDefined()
  await clock.advance(1)
  expect(await shown($)).toEqual({ roomId: 'r1' })
  await setTeam($, null)
  await clock.advance(1)
  expect(await shown($)).toBeNull()
})

test('team: a chip dropped for room says null too', PLUGINS, async ($, on) => {
  const { clock } = await setup($, on, EN)
  await setTeam($, team({ unread: 1 }))
  const wide = await $.ui.mount(DESK)
  await clock.advance(1)
  expect(await shown($)).toEqual({ roomId: 'r1' })
  await wide.unmount()
  const ui = await $.ui.mount({ ...DESK, props: { ...DESK.props, bodyColumns: 40 } })
  expect(await ui.find({ key: 'savvy-chip-press-team' })).toBeUndefined()
  await clock.advance(1)
  expect(await shown($)).toBeNull()
})
