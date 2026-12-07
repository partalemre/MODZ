// The three upkeep pages (Tool connections, Unused add-ons, Mods) at 50 columns on the desktop, for bin/preview:
// 61 connections (20 named by a bare id: some the desktop names, some a shared tool prefix names, some nothing does),
// 3 waiting for a sign-in, 2 broken (one with no address); 81 unused plugins and skills. Every name, id and tool
// prefix is invented and matches no real product.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { MARKET_FILES } from './market-fixture'
import { stubWorld } from './world'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const COLS = 50
const PX_PER_COLUMN = 9
const RENDER_UNIT = 8
const NOW = Date.parse('2026-12-07T15:00:00')
const DAY = 24 * 60 * 60 * 1000
const PANE = { plugin: 'modz', component: 'Pane', surface: 'desktop', viewport: { columns: 160, rows: 80 }, props: { bodyColumns: COLS, scroll: { offset: 0, bodyRows: 80 } } } as const

const print = (label: string, tree: unknown) => {
  const width = Math.round((COLS * PX_PER_COLUMN) / RENDER_UNIT)
  for (const theme of ['dark', 'light']) console.log(`@@TREE@@${label}-${theme}@@` + JSON.stringify({ type: 'Box', props: { width, flexDirection: 'column' }, children: [tree] }))
}
const settle = async ($: any) => {
  for (let turn = 0; turn < 40; turn++) await $.command.run({ command: 'wait', args: '' })
}

// Ids whose first four characters differ, as real ones do: two connectors sharing a name are told apart by them.
const idOf = (k: number): string => `${(k * 2654435761 % 0xffffffff).toString(16).padStart(8, '0')}-aaaa-4bbb-8ccc-${String(k).padStart(12, '0')}`
// Greek letters and Acme: nothing here names a real product, server or plugin.
const NAMED = ['Acme Alpha', 'Acme Alpha', 'Acme Gamma', 'Acme Delta', 'Acme Epsilon', 'Acme Zeta', 'Acme Eta', 'Acme Theta', 'Acme Iota', 'Acme Kappa']
const PREFIXED = ['lambda', 'mu', 'nu', 'xi', 'omicron']
const PLAIN = ['alpha-tools', 'beta-mcp', 'gamma-docs', 'delta-files', 'epsilon-web', 'zeta-notes', 'eta-db', 'theta-cli', 'iota-search', 'kappa-maps', 'lambda-mail', 'mu-calc', 'nu-draw', 'xi-sheets', 'omicron-chat', 'pi-test']
const PLUGINS = ['rho', 'sigma', 'tau', 'upsilon', 'phi', 'chi', 'psi', 'omega', 'acme-one', 'acme-two', 'acme-three', 'acme-four', 'acme-five', 'acme-six', 'acme-seven', 'acme-eight', 'acme-nine', 'acme-ten', 'acme-eleven', 'acme-twelve']

// 20 by a bare id: 10 the desktop names, 5 a shared prefix names, 5 nothing names (3 of them with a hint).
function tools() {
  const toolsOf = (server: string, names: string[]) => names.map(name => ({ name: `mcp__${server}__${name}`, serverName: server, tokens: 9, isLoaded: false }))
  const named = NAMED.map((_, k) => toolsOf(idOf(k + 1), ['read', 'write', 'list']))
  const prefixed = PREFIXED.map((word, k) => toolsOf(idOf(k + 20), [`${word}_search`, `${word}_stats`]))
  const mostly = ['acme_make', 'acme_list', 'acme_run', 'omega_post']
  const split = ['acme_make', 'acme_list', 'omega_run', 'omega_post']
  const nameless = [0, 1, 2, 3, 4].map(k => toolsOf(idOf(k + 40), k < 3 ? mostly : split))
  const plain = [...PLAIN, ...PLUGINS.map(name => `plugin:${name}:${name}`)].map(name => toolsOf(name, ['go']))

  return [...named, ...prefixed, ...nameless, ...plain].flat()
}

const CONNECTORS = { content: [{ type: 'text', text: JSON.stringify({ servers: NAMED.map((name, k) => ({ name, id: idOf(k + 1), kind: 'connector' })) }) }], isError: false }
const SEARCH = {
  result: {
    failed_mcp_servers: [
      { name: 'plugin:acme:store', error: 'MCP endpoint not found at https://example.test/mcp?key=abc123' },
      { name: 'plugin:acme:ledger', error: 'No URL configured for this server' },
    ],
  },
}
const AUTH = { 'plugin:acme:tracker': { timestamp: NOW - 1000 }, 'plugin:acme:canvas': { timestamp: NOW - 1000 }, [idOf(90)]: { timestamp: NOW - 1000 } }

// 81 unused: a few heavy plugins, a long light tail.
function skills() {
  const heavy = [520, 310, 240, 180, 150, 120, 96, 80, 64, 50].map((tokens, k) => ({ name: `skill-${k}`, source: 'plugin', pluginName: `acme-heavy-helper-${k}`, tokens }))
  const tail = Array.from({ length: 71 }, (_, k) => ({ name: `tail-${k}`, source: 'userSettings', tokens: 10 + (k % 5) }))

  return [...heavy, ...tail]
}
// Every catalog mod stays on, and the heavy plugins too, so each has a line that switches it off.
const MODS = Object.keys(MARKET_FILES).map(path => /mods\/([^/]+)\//.exec(path)?.[1]).filter((name): name is string => name !== undefined)
const ENABLED = [...MODS, ...Array.from({ length: 10 }, (_, k) => `acme-heavy-helper-${k}`)]

for (const lang of ['tr', 'en'] as const) {
  test(`preview: the upkeep pages (${lang})`, { timeoutMs: 60_000 }, async ($: any, on: any) => {
    const files = { ...MARKET_FILES, '/home/.claude/mcp-needs-auth-cache.json': JSON.stringify(AUTH), '/home/.claude.json': JSON.stringify({ skillUsage: { 'acme-heavy-helper-9:skill-9': { usageCount: 1, lastUsedAt: NOW - 45 * DAY } } }) }
    stubWorld(on, { files, hasOwnClock: true, env: { ...(lang === 'tr' ? { MODZ_LANG: 'tr' } : {}), HOME: '/home' }, enabled: ENABLED })
    mock.clock(on, { now: NOW })
    on('mcp.call', () => ({ value: CONNECTORS }))
    on('tool.call', () => SEARCH)
    on('session.usage', () => ({ value: { context: { breakdown: { mcpTools: tools(), skills: { skillFrontmatter: skills() } } } } }))
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    const hub = await $.ui.mount({ ...PANE, requestId: 'modz' })
    await settle($)
    await hub.press({ key: 'fold-upkeep' })
    await hub.press({ key: 'open-modz-links' })
    await settle($)
    print(`upkeep-links-${lang}`, await hub.drawn())
    await hub.press({ key: 'links-working-show' })
    print(`upkeep-links-${lang}-open`, await hub.drawn())
    const weight = await $.ui.mount({ ...PANE, requestId: 'modz-weight' })
    const drawn = JSON.stringify(await weight.drawn())
    expect(drawn).toContain(lang === 'tr' ? '81 eklenti ve beceri' : '81 plugins and skills')
    print(`upkeep-weight-${lang}`, await weight.drawn())
    // The light tail opens behind its button, and the count beside it goes.
    await weight.press({ key: 'weight-tail-show' })
    const open = JSON.stringify(await weight.drawn())
    expect(open).toContain('tail-70')
    expect(open).not.toContain(lang === 'tr' ? '73 tane daha' : '73 more')
    print(`upkeep-weight-${lang}-open`, await weight.drawn())
    const mods = await $.ui.mount({ ...PANE, requestId: 'modz-mods' })
    print(`upkeep-mods-${lang}`, await mods.drawn())
  })
}
