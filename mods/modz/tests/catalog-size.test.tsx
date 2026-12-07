// The Mods page on the desktop: each mod's words are plain Text that wraps, not a drawing per row whose long lines were
// cut with "…". The page's drawn size is held so the rows stay light (measured 2026-12-07).
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const CATALOG = { plugin: 'modz', component: 'Pane', requestId: 'modz-mods', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const COMMANDS = [
  { name: 'hud', description: 'Shows or hides the HUD line', source: 'plugin', plugin: 'hud-pro@modz' },
  { name: 'steps', description: 'Opens the plan', source: 'plugin', plugin: 'plan-steps' },
]
// 175,631 characters with a drawing per row, 50,373 with words; the rest is the head's and the groups' drawings.
const SIZE_MAX = 55_000

test('the desktop Mods page stays light', async ($: any, on: any) => {
  stubWorld(on, { env: {} })
  on('command.list', () => ({ value: COMMANDS }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(CATALOG)
  const size = JSON.stringify(await ui.drawn()).length

  expect(size).toBeLessThanOrEqual(SIZE_MAX)
  expect(await ui.find({ type: 'Svg', key: 'row-done-ping' })).toBeUndefined()
})

test('a desktop row says its options whole, never cut with "…"', async ($: any, on: any) => {
  stubWorld(on, { env: {} })
  on('command.list', () => ({ value: COMMANDS }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(CATALOG)
  const row = JSON.stringify(await ui.find({ key: 'mod-done-ping' }))

  expect(row).toMatch(/Options under \/plugin: thresholdSeconds, pingOnPermission, [\w, ]+"/)
  expect(row).not.toContain('…')
})
