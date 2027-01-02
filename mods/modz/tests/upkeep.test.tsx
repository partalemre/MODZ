import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { setLang } from '../hooks/kit/lang'
import { connectorNamesOf, knownNames, linkName, linksCard, linksOf, reasonOf, safeError, shownName } from '../hooks/links'
import { carried } from '../hooks/upkeep'
import { weightCard, weightsOf } from '../hooks/weight'
import { MARKET_FILES } from './market-fixture'
import { stubWorld } from './world'

const DAY = 24 * 60 * 60 * 1000
const NOW = 400 * DAY

test('a server is told once by its worst state, and a stale sign-in entry is left out', () => {
  const links = linksOf({
    servers: ['omega', 'plugin_beta-kit_beta-mcp', 'omega'],
    authCache: {
      'plugin:gamma:chat': { timestamp: NOW - 1000 },
      'plugin:beta-kit:beta-mcp': { timestamp: NOW - 1000 },
      'plugin:delta:store': { timestamp: NOW - 1000 },
      'plugin:old:gone': { timestamp: NOW - 3 * DAY },
    },
    search: { result: { failed_mcp_servers: [{ name: 'plugin:delta:store', error: 'endpoint not found' }], pending_mcp_servers: ['epsilon'] } },
    now: NOW,
  })

  expect(links).toEqual({
    connected: ['plugin_beta-kit_beta-mcp', 'omega'],
    waiting: ['plugin:gamma:chat'],
    failed: [{ name: 'plugin:delta:store', error: 'endpoint not found' }],
    pending: ['epsilon'],
    tags: {},
  })
  expect(linkName('plugin:gamma:chat')).toBe('chat (gamma)')
  expect(linkName('plugin:nu:nu')).toBe('nu')
})

test('the connections row warns only for a failure; waiting for a sign-in is a quiet state', () => {
  setLang('tr')
  const quiet = { connected: ['omega'], waiting: ['a', 'b'], failed: [], pending: [], tags: {} }

  expect(linksCard(quiet, 1)).toMatchObject({ pane: 'modz-links', detail: '2 giriş bekliyor', tone: 'idle' })
  expect(linksCard({ ...quiet, failed: [{ name: 'x', error: '' }] }, 1)).toMatchObject({ detail: '1 bozuk · 2 giriş bekliyor', tone: 'warn' })
  expect(linksCard({ ...quiet, waiting: [] }, 1).detail).toBe('1 çalışıyor')
})

// Invented ids and products: the repo is public.
const ID_NAMED = '0a0a0a0a-1111-4222-8333-444444444444'
const ID_PREFIX = '0b0b0b0b-1111-4222-8333-444444444444'
const ID_MIXED = '0c0c0c0c-1111-4222-8333-444444444444'
const ID_VERBS = '0d0d0d0d-1111-4222-8333-444444444444'
const toolsOf = (server: string, names: string[]) => names.map(name => ({ name: `mcp__${server}__${name}`, serverName: server }))
const CONNECTORS = { content: [{ type: 'text', text: JSON.stringify({ servers: [{ name: 'Acme Mail', id: ID_NAMED, status: 'connected' }, { name: 'omega', kind: 'user' }] }) }], isError: false }

test('a connector named by a bare id takes the desktop name, else a prefix all its tools share, else none', () => {
  const tools = [...toolsOf(ID_NAMED, ['send', 'read']), ...toolsOf(ID_PREFIX, ['zeta_search', 'zeta_stats', 'zeta_upload']), ...toolsOf(ID_MIXED, ['kappa_make', 'kappa_list', 'lambda_run']), ...toolsOf(ID_VERBS, ['get_page', 'get_file', 'list_all'])]
  const facts = { servers: tools.map(tool => tool.serverName), tools, authCache: undefined, search: undefined, now: NOW }
  const links = linksOf({ ...facts, connectors: CONNECTORS })

  expect(links.tags).toEqual({
    [ID_NAMED]: { name: 'Acme Mail', tools: 2, prefix: '' },
    [ID_PREFIX]: { name: 'zeta', tools: 3, prefix: 'zeta' },
    [ID_MIXED]: { name: null, tools: 3, prefix: 'kappa' },
    // A shared verb says what the tools do, not whose they are: no name, no hint.
    [ID_VERBS]: { name: null, tools: 3, prefix: '' },
  })
  expect(shownName(ID_MIXED, links.tags)).toBeNull()
  expect(shownName('plugin:data:hex', links.tags)).toBe('hex (data)')
  // A later refresh that does not ask the desktop keeps the names it gave, so the page does not change back.
  expect(linksOf({ ...facts, known: knownNames(links) })).toEqual(links)
  expect(connectorNamesOf({ content: [{ text: 'not json' }] })).toEqual({})
  expect(connectorNamesOf(undefined)).toEqual({})
})

test('"most start with x_" is said only when more than half the tools do', () => {
  const tagOf = (names: string[]) => linksOf({ servers: [ID_MIXED], tools: toolsOf(ID_MIXED, names), authCache: undefined, search: undefined, now: NOW }).tags[ID_MIXED]
  expect(tagOf(['acme_a', 'acme_b', 'acme_c', 'omega_d'])).toEqual({ name: null, tools: 4, prefix: 'acme' })
  expect(tagOf(['acme_a', 'acme_b', 'omega_c', 'omega_d'])).toEqual({ name: null, tools: 4, prefix: '' })
})

test("a server's own error text loses link queries and anything key-like before it is drawn", () => {
  const shown = safeError('MCP endpoint not found at https://example.test/mcp?key=abc123&team=7')
  expect(shown).toBe('MCP endpoint not found at https://example.test/mcp?…')
  expect(safeError('refused: token=abc123 for user')).toBe('refused: token=••• for user')
  // Built at run time: a long made-up run of one letter, so no scanner mistakes the test for a real key.
  const long = 'z'.repeat(40)
  expect(safeError(`signed ${long} here`)).toBe('signed ••• here')
  expect(safeError('No URL configured for this server')).toBe('No URL configured for this server')
})

test('a refresh that does not ask keeps the broken ones the last ask found, unless they came back', () => {
  const kept = { connected: [], waiting: [], failed: [{ name: 'plugin:acme:store', error: 'x' }, { name: 'omega', error: 'y' }], pending: ['p'], tags: {} }
  expect(carried(kept, ['omega'])).toEqual({ result: { failed_mcp_servers: [{ name: 'plugin:acme:store', error: 'x' }] } })
  expect(carried(null, [])).toEqual({ result: { failed_mcp_servers: [] } })
})

test('a failure reads as a plain reason', () => {
  expect(reasonOf('No URL configured for this server')).toBe('noUrl')
  expect(reasonOf('MCP endpoint not found at https://example.test')).toBe('notFound')
  expect(reasonOf('Skipping connection (recent failure cached)')).toBe('cooling')
  expect(reasonOf('Request timed out')).toBe('timeout')
  expect(reasonOf('HTTP 401')).toBe('denied')
  expect(reasonOf('something odd')).toBe('other')
})

const skill = (name: string, tokens: number, pluginName?: string) => ({ name, tokens, source: pluginName === undefined ? 'userSettings' : 'plugin', ...(pluginName === undefined ? {} : { pluginName }) })

test('dead weight is what nobody used in a month: a plugin whole, a skill by itself, the heaviest first', () => {
  const weights = weightsOf({
    skills: [
      skill('ui', 300, 'iota'),
      skill('iota:audio', 200, 'iota'),
      skill('brainstorming', 400, 'theta'),
      skill('plans', 100, 'theta'),
      skill('old-notes', 150),
      skill('run', 90),
      { name: 'init', source: 'built-in', tokens: 50 },
    ],
    usage: {
      'theta:brainstorming': { usageCount: 9, lastUsedAt: NOW - DAY },
      run: { usageCount: 2, lastUsedAt: NOW - 45 * DAY },
      'old-notes': { usageCount: 0, lastUsedAt: NOW },
    },
    enabled: { 'iota@market': true, 'theta@market': true },
    now: NOW,
  })

  expect(weights).toEqual({
    tokens: 740,
    items: [
      { name: 'iota', kind: 'plugin', skills: 2, tokens: 500, lastUsedAt: null, disable: '/plugin disable iota@market' },
      { name: 'old-notes', kind: 'skill', skills: 1, tokens: 150, lastUsedAt: null, disable: null },
      { name: 'run', kind: 'skill', skills: 1, tokens: 90, lastUsedAt: NOW - 45 * DAY, disable: null },
    ],
  })
  setLang('tr')
  expect(weightCard(weights!, 1)).toMatchObject({ pane: 'modz-weight', detail: '3 eklenti ve beceri kullanılmıyor · her sohbette ~740 token', tone: 'idle' })
})

test('with no use counts to read, or no skills listed yet, nothing is weighed', () => {
  expect(weightsOf({ skills: [skill('run', 90)], usage: undefined, enabled: {}, now: NOW })).toBeNull()
  expect(weightsOf({ skills: [], usage: {}, enabled: {}, now: NOW })).toBeNull()
})

const PANE = { plugin: 'modz', component: 'Pane', surface: 'terminal', props: {}, viewport: { columns: 100, rows: 40 } } as const
const texts = async (ui: any): Promise<string> => (await ui.findAll({ type: 'Text' })).map((text: any) => (text.children ?? []).join('')).join('\n')
// The rows are filled beside the hook that asked, not inside it: a few engine round trips let that finish.
const settle = async ($: any) => {
  for (let turn = 0; turn < 40; turn++) await $.command.run({ command: 'wait', args: '' })
}

test('the hub fills both rows as the session starts, and asks the engine about failures only once Connections is opened', async ($: any, on: any) => {
  const files = {
    ...MARKET_FILES,
    '/home/.claude/mcp-needs-auth-cache.json': JSON.stringify({ 'plugin:gamma:chat': { timestamp: 900 } }),
    '/home/.claude.json': JSON.stringify({ skillUsage: {} }),
  }
  const world = stubWorld(on, { files, env: { MODZ_LANG: 'tr', HOME: '/home' } })
  const asked: string[] = []
  const logged: string[] = []
  on('session.id', () => ({ value: 'chat-1' }))
  on('ui.log', (_: unknown, e: any) => {
    logged.push(String(e.text ?? e.message ?? JSON.stringify(e)))

    return { value: undefined }
  })
  on('mcp.call', (_: unknown, e: any) => {
    asked.push(e.tool)

    return { value: CONNECTORS }
  })
  const tool = (name: string, serverName: string) => ({ name, serverName, tokens: 9, isLoaded: false })
  const mcpTools = [tool('mcp__omega__x', 'omega'), tool(`mcp__${ID_NAMED}__send`, ID_NAMED), tool(`mcp__${ID_MIXED}__kappa_make`, ID_MIXED), tool(`mcp__${ID_MIXED}__kappa_list`, ID_MIXED), tool(`mcp__${ID_MIXED}__lambda_run`, ID_MIXED)]
  let counts = 0
  on('session.usage', () => ((counts += 1), { value: { context: { breakdown: { mcpTools, skills: { skillFrontmatter: [skill('ui', 2100, 'iota')] } } } } }))
  on('tool.call', (_: unknown, e: any) => {
    asked.push(e.tool)

    return { result: { matches: [], failed_mcp_servers: [{ name: 'plugin:delta:store', error: 'adres bulunamadı' }] }, text: '' }
  })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  const hub = await $.ui.mount({ ...PANE, requestId: 'modz' })
  await settle($)

  expect(logged).toEqual([])
  // The hub's own upkeep rows wait in a folded section, read once it is opened.
  await hub.press({ key: 'fold-upkeep' })
  expect(await texts(hub)).toContain('1 giriş bekliyor')
  expect(await texts(hub)).toContain('1 eklenti ve beceri kullanılmıyor · her sohbette ~2,1 bin token')
  expect(asked).toEqual([])
  // Both rows come from one count of the window.
  expect(counts).toBe(1)

  await hub.press({ key: 'open-modz-links' })
  await settle($)

  // Connections is a page of the hub's one pane.
  expect(world.up).toEqual(['modz'])
  expect(asked).toEqual(['ToolSearch', 'session_connectors_status'])
  const links = await texts(hub)
  expect(links).toContain('5 bağlantı: 1 bozuk · 1 giriş bekliyor · 3 çalışıyor')
  expect(links).toContain('Bozuk · 1')
  expect(links).toContain('store (delta): bağlanamadı')
  expect(links).toContain('adres bulunamadı')
  expect(links).toContain('chat (gamma)')
  // The working ones wait behind a labelled button; the desktop's name replaces the id, a nameless one says so.
  expect(links).not.toContain('omega')
  await hub.press({ key: 'links-working-show' })
  const working = await texts(hub)
  expect(working).toContain('Acme Mail · omega')
  expect(working).toContain('adsız bağlantı · 3 araç · çoğu kappa_ ile başlıyor')
  expect(working).toContain(ID_MIXED)
  expect(working).not.toContain(ID_NAMED)

  const weight = await texts(await $.ui.mount({ ...PANE, requestId: 'modz-weight' }))
  expect(weight).toContain('iota')
  expect(weight).toContain('eklenti · 1 beceri · hiç kullanılmadı')
  expect(weight).toContain('Burada hiçbir şey kendiliğinden kapanmaz.')
})
