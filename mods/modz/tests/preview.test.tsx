// Draws the desktop MODZ pane from a snapshot of the real marketplace, for bin/preview:
// the hub calm and busy, narrow and wide, with live work on its face, on a first run, and the catalog view.
import { mock } from 'claude-code/testing'
import { test } from './budget'

import { MARKET_FILES } from './market-fixture'
import { posix } from './world'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const pane = (bodyColumns: number) => ({ plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns } }) as const

const MARKET = '/m/.claude-plugin/marketplace.json'
const SETTLE_TURNS = 40

// The snapshot with trouble in it: a listed mod whose folder is gone, one the catalog has no notes
// for, and hud-pro switched off.
function troubled(): Record<string, string> {
  const market = JSON.parse(MARKET_FILES[MARKET] ?? '{}')
  market.plugins.push({ name: 'ghost', source: './mods/ghost' }, { name: 'transceiver', source: './mods/transceiver' })

  return { ...MARKET_FILES, [MARKET]: JSON.stringify(market), '/m/mods/transceiver/.claude-plugin/plugin.json': JSON.stringify({ version: '0.1.0', description: 'Two-way radio between sessions' }) }
}

// What the upkeep pages read: one outside tool waiting for sign-in, two working, one broken; two add-ons nobody uses.
const UPKEEP_FILES = {
  '/home/.claude/mcp-needs-auth-cache.json': JSON.stringify({ 'plugin:engineering:slack': { timestamp: 900 } }),
  '/home/.claude.json': JSON.stringify({ skillUsage: {} }),
}
const UPKEEP_BREAKDOWN = {
  mcpTools: ['github', 'context7', 'plugin:engineering:slack', 'plugin:data:definite'].map(serverName => ({ name: `mcp__${serverName}__x`, serverName, tokens: 9, isLoaded: false })),
  skills: { skillFrontmatter: [{ name: 'ui', tokens: 2100, source: 'plugin', pluginName: 'unity' }, { name: 'notes', tokens: 640, source: 'userSettings' }] },
}

type World = { theme: string; lang: string; isTroubled: boolean; isFirstRun: boolean }

function stub(on: any, world: World) {
  const { theme, isTroubled } = world
  const files: Record<string, string> = { ...(isTroubled ? troubled() : MARKET_FILES), ...UPKEEP_FILES }
  mock.env(on, { MODZ_LANG: world.lang, MODZ_THEME: theme, HOME: '/home' })
  on('fs.stat', () => ({ value: { kind: 'directory', size: 0, mtimeMs: 0, isLink: false, realPath: '/m/mods/modz' } }))
  on('fs.read', (_: unknown, e: { path: string }) => {
    const text = files[posix(e.path)]
    if (!text) throw new Error(`ENOENT ${e.path}`)

    return { value: text }
  })
  const names = Object.keys(MARKET_FILES).map(path => /mods\/([^/]+)\//.exec(path)?.[1]).filter(Boolean)
  const flags = Object.fromEntries(names.map(name => [`${name}@modz`, !(isTroubled && name === 'hud-pro')]))
  // A first run: the hub alone is installed, and nobody says anything of the rest.
  on('settings.read', () => ({ value: { enabledPlugins: world.isFirstRun ? { 'modz@modz': true } : flags } }))
  on('command.list', () => ({ value: [
    { name: 'hud', description: 'HUD', source: 'plugin', plugin: 'hud-pro@modz' },
    { name: 'steps', description: 'Plan', source: 'plugin', plugin: 'plan-steps@modz' },
    { name: 'agents-info', description: 'Agents', source: 'plugin', plugin: 'savvy-progress@modz' },
    { name: 'checkpoints', description: 'Checkpoints', source: 'plugin', plugin: 'checkpoint@modz' },
    { name: 'skin', description: 'Skin', source: 'plugin', plugin: 'skins@modz' },
    { name: 'tests', description: 'Tests', source: 'plugin', plugin: 'test-badge@modz' },
  ] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.run', () => ({ text: '' }))
  on('session.usage', () => ({ value: { context: { breakdown: UPKEEP_BREAKDOWN } } }))
  on('tool.call', () => ({ result: { matches: [], failed_mcp_servers: [{ name: 'plugin:data:definite', error: 'address not found' }] }, text: '' }))
}

// Stand-ins for the mods that report to the hub: each writes the card it is handed, as the real mod writes its own.
// The plugin and key are literals in each register, as the engine requires of a $.state call.
const reporters = [
  {
    name: 'savvy-progress',
    register(on: any) {
      on('command.run', { command: 'say-agents' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'filetree',
    register(on: any) {
      on('command.run', { command: 'say-files' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'filetree', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'plan-steps',
    register(on: any) {
      on('command.run', { command: 'say-plan' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'plan-steps', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'test-badge',
    register(on: any) {
      on('command.run', { command: 'say-tests' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'test-badge', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'checkpoint',
    register(on: any) {
      on('command.run', { command: 'say-checkpoints' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'checkpoint', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'hud-pro',
    register(on: any) {
      on('command.run', { command: 'say-usage' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'hud-pro', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
      on('command.run', { command: 'ask-usage' }, async ($: any, e: any, next: any) => {
        const usage = { gauges: [{ id: 'five_hour', label: '5h', percent: 44, resetsAt: null }, { id: 'seven_day', label: '7d', percent: 17, resetsAt: null }], costUsd: 1.2, context: { tokens: 82_000, window: 200_000 } }
        await $.state.set({ plugin: 'hud-pro', key: 'usage' }, usage)
        await $.state.set({ plugin: 'hud-pro', key: 'home' }, { pane: 'usage', at: 2 })

        return next(e)
      })
    },
  },
  {
    name: 'handoff',
    register(on: any) {
      on('command.run', { command: 'say-handoff' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'handoff', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'skins',
    register(on: any) {
      on('command.run', { command: 'say-skins' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'skins', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
  {
    name: 'blast-radius',
    register(on: any) {
      on('command.run', { command: 'say-blast' }, async ($: any, e: any, next: any) => {
        await $.state.set({ plugin: 'blast-radius', key: 'hub' }, JSON.parse(e.args))

        return next(e)
      })
    },
  },
]

const ago = (minutes: number, seconds = 0) => Date.now() - (minutes * 60 + seconds) * 1000

// What each mod says in a busy session: plan step 2 of 6, three agents (one failed), a command waiting for a yes.
function busyCards(lang: string, isLong: boolean): Record<string, unknown> {
  const tr = lang === 'tr'
  const step = tr ? (isLong ? 'Hub panelini baştan tasarla: her satır gerçek yazı olsun, adlar işi söylesin, bakım satırları katlansın' : 'Hub panelini yeniden tasarla') : 'Redesign the hub panel'
  const agentLines = tr
    ? [{ label: isLong ? 'Hub kartlarının veri yolunu baştan sona incele ve her modun yazdığı kısa değeri tek tek listele' : 'Hub kartlarının veri yolunu incele', since: ago(12), value: '$0,84' }, { label: 'plan-steps testlerini yaz', since: ago(4), value: '$0,21' }]
    : [{ label: 'Read how the hub cards reach the panel', since: ago(12), value: '$0.84' }, { label: 'Write the plan-steps tests', since: ago(4), value: '$0.21' }]

  return {
    'say-plan': { pane: 'plan', detail: tr ? '6 adımdan 1’i bitti' : '1 of 6 steps done', tone: 'live', at: 4, live: { lines: [{ label: tr ? `Adım 2/6: ${step}` : `Step 2 of 6: ${step}`, since: ago(7) }] } },
    'say-agents': { pane: 'agents', detail: tr ? '2 yardımcı ajan çalışıyor · 1 bitti · 1 başarısız' : '2 helper agents working · 1 done · 1 failed', tone: 'live', at: 5, live: { lines: agentLines } },
    'say-blast': { pane: 'blast-radius', detail: tr ? 'rm -rf build için izin bekliyor' : 'rm -rf build waits for your yes', tone: 'warn', at: 6, title: tr ? 'Riskli komut kontrolü' : 'Risky command check', icon: 'shield', section: 'safety' },
    'say-tests': { pane: 'tests', detail: tr ? (isLong ? '41/42 geçti · yazım kuralları: 2 hata · GitHub 3/4 · 1 sürüyor' : '41/42 geçti · yazım kuralları: 2 hata') : '41/42 passed · lint: 2 errors', tone: 'bad', at: 1 },
    'say-files': { pane: 'files', detail: tr ? 'bu turda 4 dosya değişti' : '4 files changed this turn', tone: 'live', at: 2 },
    'say-checkpoints': { pane: 'checkpoints', detail: tr ? '12 nokta' : '12 points', tone: 'ok', at: 1 },
    'say-usage': { pane: 'usage', detail: tr ? '5 saatlik haktan %56 kaldı · haftalık haktan %83 kaldı' : '56% of the 5-hour allowance is left · 83% of the weekly allowance is left', tone: 'idle', at: 1, meters: [{ label: tr ? '5 saatlik hak' : '5-hour allowance', left: 56, tone: 'idle' }, { label: tr ? 'Haftalık hak' : 'Weekly allowance', left: 83, tone: 'idle' }, { label: tr ? 'Sohbet hafızası' : 'Chat memory', left: 38, tone: 'idle' }] },
    'say-handoff': { pane: 'handoff', detail: tr ? 'not hazır' : 'note ready', tone: 'ok', at: 1 },
    'say-skins': { pane: 'skins', detail: tr ? 'tidemark · koyu' : 'tidemark · dark', tone: 'idle', at: 1 },
  }
}

// The combined preview's session (AjanEkibi/kanit/modz-tasarim/butun): the Agents card as savvy-progress writes it
// for three Claude helpers and two couriers (mods/savvy-progress/tests/preview-butun.test.tsx prints it), Gemini's
// courier maybe waiting.
function allCards(lang: string): Record<string, unknown> {
  const tr = lang === 'tr'
  const busy = busyCards(lang, false)
  const neon = tr
    ? '↗ Gemini · izin bekliyor olabilir ya da uzun bir komut çalıştırıyor: Antigravity penceresine bak: kurulum belgesini baştan sona gözden geçir'
    : '↗ Gemini · may be waiting for your permission, or running one long command: look at the Antigravity window: review the setup guide from start to end'
  const lines = [{ label: tr ? 'Form doğrulamasını yaz ve hata sözlerini ekle' : 'Write the form validation and its error words', since: ago(2, 20) }, { label: neon, since: ago(1, 40) }]
  const step = tr ? 'Adım 2/6: Giriş formunu bağla ve hataları açık açık göster' : 'Step 2 of 6: Wire up the login form and say its errors plainly'

  return {
    ...busy,
    'say-plan': { pane: 'plan', detail: tr ? '6 adımdan 1’i bitti' : '1 of 6 steps done', tone: 'live', at: 4, live: { lines: [{ label: step, since: ago(3) }] } },
    'say-agents': { pane: 'agents', detail: tr ? '2 yardımcı ajan çalışıyor · 2 bitti · 1 başarısız' : '2 helper agents working · 2 done · 1 failed', tone: 'live', at: 5, live: { lines } },
  }
}

// An idle session: nothing runs, the quiet values only.
function idleCards(lang: string): Record<string, unknown> {
  const busy = busyCards(lang, false)

  return { 'say-checkpoints': busy['say-checkpoints'], 'say-usage': busy['say-usage'], 'say-skins': busy['say-skins'], 'say-files': { pane: 'files', detail: lang === 'tr' ? 'hepsi kayıtlı' : 'all saved', tone: 'ok', at: 1 } }
}

// `opens`: the presses that lead from the hub to the page drawn (an upkeep page, the editing hub); `isUsage` asks
// hud-pro's stand-in for the Usage page the hub draws.
type Case = { label: string; columns: number; lang?: string; surface?: 'terminal'; cards?: 'idle' | 'busy' | 'long' | 'all'; isCatalog?: boolean; isTroubled?: boolean; isFirstRun?: boolean; isUpkeepOpen?: boolean; opens?: string[]; isUsage?: boolean }

const CASES: Case[] = [
  { label: 'hub-idle', columns: 44, cards: 'idle' },
  { label: 'hub-idle-en', columns: 44, cards: 'idle', lang: 'en' },
  { label: 'hub-busy', columns: 44, cards: 'busy' },
  { label: 'hub-busy-wide', columns: 80, cards: 'busy' },
  { label: 'hub-busy-narrow', columns: 34, cards: 'busy' },
  { label: 'hub-busy-narrow-en', columns: 34, cards: 'busy', lang: 'en' },
  { label: 'hub-busy-wide-en', columns: 80, cards: 'busy', lang: 'en' },
  { label: 'hub-busy-en', columns: 44, cards: 'busy', lang: 'en' },
  { label: 'hub-long', columns: 44, cards: 'long' },
  { label: 'hub-all', columns: 52, cards: 'all' },
  { label: 'hub-all-en', columns: 52, cards: 'all', lang: 'en' },
  { label: 'hub-upkeep-open', columns: 44, cards: 'idle', isUpkeepOpen: true },
  { label: 'hub-terminal', columns: 70, surface: 'terminal', cards: 'busy' },
  { label: 'hub-first-run', columns: 44, isFirstRun: true },
  { label: 'hub-editing', columns: 44, cards: 'idle', opens: ['customize'] },
  { label: 'page-links', columns: 44, opens: ['fold-upkeep', 'open-modz-links'] },
  { label: 'page-links-narrow-en', columns: 34, lang: 'en', opens: ['fold-upkeep', 'open-modz-links'] },
  { label: 'page-weight', columns: 44, opens: ['fold-upkeep', 'open-modz-weight'] },
  { label: 'page-usage', columns: 44, cards: 'idle', isUsage: true },
  { label: 'page-usage-narrow-en', columns: 34, lang: 'en', cards: 'idle', isUsage: true },
  { label: 'catalog', columns: 50, isCatalog: true },
  { label: 'catalog-trouble', columns: 50, isCatalog: true, isTroubled: true },
]

const cardsOf = (c: Case): Record<string, unknown> => {
  if (c.cards === undefined) return {}
  if (c.cards === 'all') return allCards(c.lang ?? 'tr')
  return c.cards === 'idle' ? idleCards(c.lang ?? 'tr') : busyCards(c.lang ?? 'tr', c.cards === 'long')
}

for (const theme of ['dark', 'light']) {
  for (const c of CASES) {
    test(`preview: ${c.label} (${theme})`, { plugins: reporters }, async ($: any, on: any) => {
      const surface = c.surface ?? 'desktop'
      stub(on, { theme, lang: c.lang ?? 'tr', isTroubled: c.isTroubled === true, isFirstRun: c.isFirstRun === true })
      // The hub answers a page asked of it on its own clock: a mocked one is moved on below.
      const clock = c.isUsage === true ? mock.clock(on, { now: Date.now() }) : null
      await $.session.start({ surface, isInteractive: true, cwd: '/work' })
      for (const [command, card] of Object.entries(cardsOf(c))) await $.command.run({ command, args: JSON.stringify(card) })
      const requestId = c.isCatalog === true ? 'modz-mods' : 'modz'
      if (c.isUsage === true) await $.command.run({ command: 'ask-usage', args: '' })
      await clock?.advance(1)
      // The side rows fill, and the hub comes back for a page asked of it, a few engine turns after the ask.
      for (let turn = 0; turn < SETTLE_TURNS; turn++) await $.command.run({ command: 'wait', args: '' })
      const ui = await $.ui.mount({ ...pane(c.columns), requestId, surface })
      if (c.isUpkeepOpen === true) await ui.press({ key: 'fold-upkeep' })
      for (const key of c.opens ?? []) {
        await ui.press({ key })
        for (let turn = 0; turn < SETTLE_TURNS; turn++) await $.command.run({ command: 'wait', args: '' })
      }
      // Held to the pane's width, so a row that does not fit shows as it would there.
      console.log(`@@TREE@@${c.label}${theme === 'light' ? '-light' : ''}@@${JSON.stringify({ type: 'Box', props: { width: c.columns, flexDirection: 'column' }, children: [await ui.drawn()] })}`)
    })
  }
}
