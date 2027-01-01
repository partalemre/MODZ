// One index of what a person can run, set and install: `/modz help` and the catalog pane.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import type { Market, ModInfo } from '../hooks/catalog'
import { copyLine, guideOf, helpText, installsOf, starterOf } from '../hooks/guide'
import { setLang } from '../hooks/kit/lang'
import { MARKET_FILES } from './market-fixture'
import { stubWorld } from './world'

const CATALOG = { plugin: 'modz', component: 'Pane', requestId: 'modz-mods', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

const mod = (name: string, state: Partial<ModInfo> = {}): ModInfo =>
  ({ name, title: name, version: null, description: `${name} does its thing`, group: 'other', surfaces: [], upstream: null, isHealthy: true, isEnabled: null, options: [], ...state })

const market = (mods: ModInfo[]): Market => ({ name: 'modz', mods })

// The session's slash commands as the engine lists them: built in, a mod's own, and a mod's from its marketplace.
const COMMANDS = [
  { name: 'help', description: 'Shows help', source: 'builtin' },
  { name: 'hud', description: 'Shows or hides the HUD line', source: 'plugin', plugin: 'hud-pro@modz' },
  { name: 'steps', description: 'Opens the plan', source: 'plugin', plugin: 'plan-steps' },
  { name: 'modz', description: 'Opens the MODZ hub', source: 'plugin', plugin: 'modz' },
]

test('a mod that is not installed gets its exact install line, the core set first', () => {
  const mods = [mod('wrapped'), mod('hud-pro'), mod('skins', { isEnabled: true }), mod('checkpoint', { isEnabled: false }), mod('ghost', { isHealthy: false }), mod('savvy-progress'), mod('modz', { isEnabled: true })]

  expect(installsOf(market(mods)).map(install => install.command)).toEqual([
    '/plugin install savvy-progress@modz',
    '/plugin install hud-pro@modz',
    '/plugin install wrapped@modz',
  ])
})

test('the starter set is offered while the marketplace lists it and more than one core mod is missing', () => {
  setLang(undefined)
  const bare = { ...market([mod('modz', { isEnabled: true }), mod('plan-steps'), mod('hud-pro')]), sets: ['starter', 'everything'] }

  expect(starterOf(bare)).toMatchObject({ mod: 'starter', command: '/plugin install starter@modz', shell: 'claude plugin install starter@modz' })
  // A copy of the marketplace from before the sets, and one where only a mod the person removed is missing.
  expect(starterOf({ ...bare, sets: [] })).toBeNull()
  expect(starterOf({ ...bare, mods: [mod('modz', { isEnabled: true }), mod('plan-steps', { isEnabled: true }), mod('hud-pro'), mod('wrapped')] })).toBeNull()
})

// The desktop's engine answers "/plugin isn't available in this environment": there the person asks Claude.
test('what is copied is a command in the terminal and a sentence for Claude on the desktop', () => {
  setLang(undefined)
  const [install] = installsOf(market([mod('wrapped')]))

  expect(copyLine(install!, 'terminal')).toBe('/plugin install wrapped@modz')
  expect(copyLine(install!, 'desktop')).toBe('Run this for me: claude plugin install wrapped@modz')
})

test('each installed mod lists the commands the engine says are its own and the options its manifest declares', () => {
  const mods = [mod('hud-pro', { isEnabled: true, options: ['band'] }), mod('plan-steps', { isEnabled: true }), mod('filetree', { isEnabled: true, options: ['glyphs', 'follow'] }), mod('skins', { isEnabled: true }), mod('wrapped')]

  expect(guideOf(market(mods), COMMANDS)).toEqual([
    { mod: 'hud-pro', commands: [{ name: 'hud', description: 'Shows or hides the HUD line' }], options: ['band'] },
    { mod: 'plan-steps', commands: [{ name: 'steps', description: 'Opens the plan' }], options: [] },
    { mod: 'filetree', commands: [], options: ['glyphs', 'follow'] },
  ])
})

test('the help text names every command, where the options are set, and what is left to install', () => {
  setLang(undefined)
  const text = helpText(market([mod('hud-pro', { isEnabled: true, options: ['band'] }), mod('wrapped')]), COMMANDS)

  expect(text).toContain('/hud: Shows or hides the HUD line')
  expect(text).toContain('Options under /plugin: band')
  expect(text).toContain('  claude plugin install wrapped@modz')
})

test('the help text names /modz check beside /modz help, in both languages', () => {
  setLang(undefined)
  expect(helpText(market([]), COMMANDS)).toContain('/modz help prints this list · /modz check shows what Claude Code answers the mods')
  setLang('tr')
  expect(helpText(market([]), COMMANDS)).toContain("/modz help bu listeyi yazar · /modz check modların Claude Code'dan aldığı cevapları gösterir")
  setLang(undefined)
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`/modz help prints the index instead of opening the hub (${surface})`, async ($: any, on: any) => {
    const world = stubWorld(on, { env: {} })
    on('command.list', () => ({ value: COMMANDS }))
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    world.opened.length = 0
    const answer = await $.command.run({ command: 'modz', args: 'help' })

    expect(answer.text).toContain('modz: commands and settings')
    expect(answer.text).toContain('/hud: Shows or hides the HUD line')
    expect(answer.text).toContain('Options under /plugin: thresholdSeconds, pingOnPermission')
    expect(world.opened).toEqual([])
  })

  // commands/modz.md puts the command in the menu a person sees before a chat starts; the engine names it modz:modz.
  test(`the command picked from the start menu (modz:modz) runs as /modz does: the same index, the same hub (${surface})`, async ($: any, on: any) => {
    const world = stubWorld(on, { env: {} })
    on('command.list', () => ({ value: COMMANDS }))
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    world.opened.length = 0
    const help = await $.command.run({ command: 'modz:modz', args: 'help' })
    expect(help.text).toBe((await $.command.run({ command: 'modz', args: 'help' })).text)
    expect(world.opened).toEqual([])

    const opened = await $.command.run({ command: 'modz:modz', args: '' })
    expect(opened.text).toBe((await $.command.run({ command: 'modz', args: '' })).text)
    expect(world.opened).toContain('modz')
  })

  test(`with only the hub installed the catalog offers each mod's install line, and Copy takes it (${surface})`, async ($: any, on: any) => {
    stubWorld(on, { env: {}, enabled: ['modz'] })
    on('command.list', () => ({ value: COMMANDS }))
    const copied: string[] = []
    on('ui.copy', (_: unknown, e: { text: string }) => {
      copied.push(e.text)

      return { value: { isCopied: true } }
    })
    const toasts: string[] = []
    on('ui.toast', (_: unknown, e: { text: string }) => {
      toasts.push(e.text)

      return { value: undefined }
    })
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const ui = await $.ui.mount({ ...CATALOG, surface })
    const start = surface === 'desktop' ? 'claude plugin install' : '/plugin install'
    const lines = (await ui.findAll({ type: 'Text', text: /^(\/|claude )plugin install / })).map((text: any) => String(text.children?.[0]))

    expect(lines.slice(0, 7)).toEqual(['savvy-progress', 'plan-steps', 'filetree', 'blast-radius', 'secret-guard', 'checkpoint', 'hud-pro'].map(name => `${start} ${name}@modz`))
    expect(lines).not.toContain(`${start} modz@modz`)
    await ui.press({ key: 'copy-plan-steps' })
    expect(copied).toEqual([surface === 'desktop' ? 'Run this for me: claude plugin install plan-steps@modz' : '/plugin install plan-steps@modz'])
    expect(toasts).toEqual(['Copied. Paste it into the message box.'])
  })

  test(`the catalog lists what each installed mod can be asked, and in the terminal set (${surface})`, async ($: any, on: any) => {
    stubWorld(on, { env: {} })
    on('command.list', () => ({ value: COMMANDS }))
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const ui = await $.ui.mount({ ...CATALOG, surface })
    const said = (await ui.findAll({ type: 'Text' })).map((text: any) => String(text.children?.[0]))

    expect(said.some((line: string) => line.includes('/hud'))).toBe(true)
    expect(said.some((line: string) => line.includes('Options under /plugin: thresholdSeconds'))).toBe(surface === 'terminal')
    expect(await ui.find({ type: 'Text', text: /^(\/|claude )plugin install / })).toBeUndefined()
  })

  test(`with only the hub installed the panel's welcome hands over the starter line in one press (${surface})`, async ($: any, on: any) => {
    const path = '/m/.claude-plugin/marketplace.json'
    const listed = JSON.parse(MARKET_FILES[path]!)
    const files = { ...MARKET_FILES, [path]: JSON.stringify({ ...listed, plugins: [{ name: 'starter', source: './sets/starter' }, ...listed.plugins] }) }
    stubWorld(on, { env: {}, enabled: ['modz'], files })
    const copied: string[] = []
    on('ui.copy', (_: unknown, e: { text: string }) => {
      copied.push(e.text)

      return { value: { isCopied: true } }
    })
    on('ui.toast', () => ({ value: undefined }))
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const ui = await $.ui.mount({ ...CATALOG, requestId: 'modz', surface })

    await ui.press({ key: 'copy-starter' })
    expect(copied).toEqual([surface === 'desktop' ? 'Run this for me: claude plugin install starter@modz' : '/plugin install starter@modz'])
    // A set is no mod: the catalog never counts it.
    expect(await ui.find({ type: 'Text', text: /did not answer|mod list/ })).toBeUndefined()
  })
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the catalog lists each mod once: its commands on its own row, not in a section of their own (${surface})`, async ($: any, on: any) => {
    stubWorld(on, { env: {}, enabled: ['modz', 'hud-pro'] })
    on('command.list', () => ({ value: COMMANDS }))
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    const ui = await $.ui.mount({ ...CATALOG, surface })
    const said = (await ui.findAll({ type: 'Text' })).map((text: any) => String(text.children?.[0]))
    const named = (name: string) => said.filter((line: string) => line === name || line.startsWith(`${name} `)).length

    expect(said.some((line: string) => /Commands and settings/.test(line))).toBe(false)
    expect(named('hud-pro')).toBe(1)
    // Its commands are a line of their own under its name, inside its row.
    expect(said.some((line: string) => line.startsWith('hud-pro') && line.includes('/hud'))).toBe(false)
    expect(JSON.stringify(await ui.find({ key: 'mod-hud-pro' }))).toContain('/hud')
  })
}
