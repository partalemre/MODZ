import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { modzRow } from './modz-beneath'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// Visual check, not behaviour: logs each drawn tree for the preview renderer
// (`@@TREE@@<label>@@<json>`), once on a dark and once on a light Claude Code theme.

const SITE = { plugin: 'skins', surface: 'desktop', viewport: { columns: 100, rows: 30 } } as const

// The settings pane at a usual (50 columns) and a narrow (34 columns) side panel.
const PANE_WIDTHS = [['50', 50], ['34', 34]] as const
const BASH_MS = 2140
const EDIT_MS = 380
const CONTEXT_FULL = 85
const ADDED = 18
const REMOVED = 3

type Theme = 'dark' | 'light'
type Drawn = { drawn: () => Promise<unknown>; unmount: () => Promise<void> }

const themeRow = (theme: Theme) => [{ key: 'theme', label: 'Theme', kind: 'enum', value: theme, provider: { kind: 'engine' }, isLocked: false }]

const patch = [
  ...Array.from({ length: ADDED }, (_, i) => `+  limit(${i})`),
  ...Array.from({ length: REMOVED }, (_, i) => `-  old(${i})`),
]

const call = (id: string, tool: string, input: unknown, state: object = {}) => ({
  tool_use_id: id,
  tool,
  input,
  isRunning: false,
  isErrored: false,
  isInterrupted: false,
  ...state,
})

const ROWS = [
  ['bash', call('bash', 'Bash', { command: 'pnpm test --filter hub' })],
  ['edit', call('edit', 'Edit', { file_path: '/work/apps/hub/src/server.ts' }, { output: { structuredPatch: [{ lines: patch }] } })],
  ['read', call('read', 'Read', { file_path: '/work/docs/protocols.md' })],
  ['grep', call('grep', 'Grep', { pattern: 'rateLimit', path: '/work/apps' })],
  ['webfetch', call('webfetch', 'WebFetch', { url: 'https://fastify.dev/docs/latest/' })],
  ['bash-failed', call('bash-failed', 'Bash', { command: 'pnpm build' }, { isErrored: true })],
  ['read-running', call('read-running', 'Read', { file_path: '/work/README.md' }, { isRunning: true })],
] as const

const DIFF_OUTPUT = {
  filePath: '/work/apps/hub/src/server.ts',
  structuredPatch: [{ oldStart: 12, newStart: 12, lines: [' const app = fastify()', '-app.listen(7447)', '+app.register(rateLimit, { max: 60 })', '+app.listen(7447)'] }],
}

async function logTree(label: string, ui: Drawn): Promise<void> {
  console.log(`@@TREE@@${label}@@${JSON.stringify(await ui.drawn())}`)
  await ui.unmount()
}

function stubEngine(on: On, theme: Theme) {
  const store: Record<string, unknown> = {}
  const clock = mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('config.list', () => ({ value: themeRow(theme) as never }))
  on('store.get', ($, e) => ({ value: store[e.key] }))
  on('store.set', ($, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'Text', props: {}, children: [''] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: CONTEXT_FULL }, rateLimits: [{ kind: 'five_hour', percentUsed: 61 }] } }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))
  // A call takes the time its row shows, so the row has a duration to draw.
  on('tool.call', async ($, e) => {
    await clock.advance(e.tool === 'Bash' ? BASH_MS : EDIT_MS)
    return { result: {} }
  })
}

const settingsAt = (columns: number) =>
  ({ ...SITE, component: 'Pane', requestId: 'skins-settings', props: { title: 'Görünüm', isFocused: true, bodyColumns: columns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } }) as const

const runSkin = ($: Engine, args: string) =>
  $.command.run({ command: 'skin', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } })

async function previewAll($: Engine, theme: Theme) {
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.tool.call({ tool: 'Bash', tool_use_id: 'bash', command: 'pnpm test --filter hub' })
  await $.tool.call({ tool: 'Edit', tool_use_id: 'edit', file_path: '/work/apps/hub/src/server.ts', old_string: '', new_string: '' })

  for (const [name, props] of ROWS) {
    await logTree(`${theme}-tidemark-rows-${name}`, await $.ui.mount({ ...SITE, component: 'ToolUse', requestId: props.tool_use_id, props }))
  }

  const result = { tool_use_id: 'diff', tool: 'Edit', output: DIFF_OUTPUT, isErrored: false }
  await logTree(`${theme}-tidemark-diff-card`, await $.ui.mount({ ...SITE, component: 'ToolResult', requestId: 'diff', props: result }))

  for (const [label, columns] of PANE_WIDTHS) {
    await logTree(`${theme}-tidemark-settings-${label}`, await $.ui.mount(settingsAt(columns)))
    await logTree(`${theme}-tidemark-gallery-${label}`, await $.ui.mount({ ...settingsAt(columns), requestId: 'skins-gallery' }))
  }
  // "Customise" open: its state is the session's, so one press opens it for every width after.
  const opener = await $.ui.mount(settingsAt(PANE_WIDTHS[0][1]))
  await opener.press({ key: 'customise' })
  await opener.unmount()
  for (const [label, columns] of PANE_WIDTHS) {
    await logTree(`${theme}-tidemark-settings-${label}-open`, await $.ui.mount(settingsAt(columns)))
  }

  await runSkin($, 'band on')
  const band = { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4, bodyColumns: 90, scroll: { offset: 0, bodyRows: 4 }, view: {} }
  const ui = await $.ui.mount({ ...SITE, component: 'AbovePrompt', requestId: 'band', props: band })
  expect(await ui.find({ type: 'Text', text: `Sohbet hafızası %${CONTEXT_FULL} dolu` })).toBeDefined()
  await logTree(`${theme}-tidemark-band`, ui)
}

// modz's real plain-words line under each row (modz-rows.ts, captured from mods/modz/hooks/plain-rows.tsx on the
// desktop), handed to the stand-in with the call: an inline plugin reaches nothing outside its hooks.
const MODZ_BENEATH = {
  name: 'modz',
  register(hook: any) {
    hook('ui.render', { component: 'ToolUse' }, async (_$: unknown, e: any) => e.props.modzDrawn ?? { type: 'engine', ref: 7 })
  },
}

const MODZ_STATES = [
  ['plain', call('plain', 'Bash', { command: 'pnpm test --filter hub' })],
  ['described', call('described', 'Bash', { command: 'git push --force', description: 'Push the fix' })],
  ['one-file', call('read', 'Read', { file_path: '/work/src/app.ts' })],
  ['described-file', call('describedread', 'Read', { file_path: '/work/src/app.ts', description: 'Look at the app entry' })],
  ['two-files', call('shelltwo', 'Bash', { command: 'cat /work/src/a.ts /work/src/b.ts' })],
  ['failed', call('failed', 'Bash', { command: 'pnpm build' }, { isErrored: true })],
  ['running', call('running', 'Bash', { command: 'pnpm test --filter hub' }, { isRunning: true })],
] as const
const LONG = call('longdescribed', 'Bash', {
  command: 'cd /work/apps/hub && pnpm install --frozen-lockfile && pnpm build && pnpm test --filter hub -- --reporter=verbose',
  description: 'Hub uygulamasının bağımlılıklarını kur, derle ve bütün testlerini ayrıntılı çıktıyla çalıştır',
})

const withModz = <T extends { tool_use_id: string }>(props: T): T => ({ ...props, modzDrawn: modzRow(props.tool_use_id) })

test('preview: tool rows with modz\u2019s plain line beneath', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on, 'dark')
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  for (const [name, props] of MODZ_STATES) {
    await logTree(`dark-modz-rows-${name}`, await $.ui.mount({ ...SITE, component: 'ToolUse', requestId: props.tool_use_id, props: withModz(props) }))
  }
  // A long described call in a narrow chat column: the most crowded row.
  await logTree('dark-modz-rows-long-narrow', await $.ui.mount({ ...SITE, viewport: { columns: 48, rows: 30 }, component: 'ToolUse', requestId: LONG.tool_use_id, props: withModz(LONG) }))
})

test('preview: Tidemark on a dark theme', async ($, on) => {
  stubEngine(on, 'dark')
  await previewAll($, 'dark')
})

test('preview: Tidemark on a light theme', async ($, on) => {
  stubEngine(on, 'light')
  await previewAll($, 'light')
})
