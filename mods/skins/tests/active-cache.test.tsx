import type { RenderElement } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

// The rows no longer read the prefs on each draw (hooks/active-cache.ts): a change of them must still reach a row
// already on screen, not only one drawn after it.

const STOCK: RenderElement = { type: 'Text', props: {}, children: ['stock row'] }
const ROW = {
  plugin: 'skins',
  viewport: { columns: 100, rows: 30 },
  surface: 'terminal',
  component: 'ToolUse',
  requestId: 'tu1',
  props: { tool_use_id: 'tu1', tool: 'Bash', input: { command: 'ls' }, isRunning: false, isErrored: false, isInterrupted: false },
} as const

test('a change of the prefs redraws what is already drawn', async ($, on) => {
  const store: Record<string, unknown> = {}
  mock.clock(on, { now: 10_000 })
  on('session.cwd', () => ({ value: '/work' }))
  on('store.get', ($, e) => ({ value: store[e.key] }))
  on('store.set', ($, e) => ((store[e.key] = e.value), { value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.render', () => STOCK)
  on('command.run', () => ({}))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, percent: 85 }, rateLimits: [] } }))
  on('env.get', ($, e) => ({ value: e.name === 'MODZ_LANG' ? 'tr' : undefined }))
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', () => ({ value: { command: 'skin' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__skins__design' } }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })

  const row = await $.ui.mount(ROW as any)
  const before = JSON.stringify(await row.drawn())
  await $.command.run({ command: 'skin', args: 'icons ascii', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 100 } } as any)
  expect(JSON.stringify(await row.drawn())).not.toBe(before)
})
