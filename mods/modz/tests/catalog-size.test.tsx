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
// 175,631 characters with a drawing per row, 50,373 with words under drawn heads; words alone are a fifth of that.
const SIZE_MAX = 20_000

test('the desktop Mods page stays light', async ($: any, on: any) => {
  stubWorld(on, { env: {} })
  on('command.list', () => ({ value: COMMANDS }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(CATALOG)
  const size = JSON.stringify(await ui.drawn()).length

  expect(size).toBeLessThanOrEqual(SIZE_MAX)
  expect(await ui.find({ type: 'Svg', key: 'row-done-ping' })).toBeUndefined()
})

test('a desktop row says what the person calls the mod, what it does and its command, and none of its option names', async ($: any, on: any) => {
  stubWorld(on, { env: {} })
  on('command.list', () => ({ value: COMMANDS }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(CATALOG)
  const row = async (name: string): Promise<string> => JSON.stringify(await ui.find({ key: `mod-${name}` }))

  expect(await row('done-ping')).toContain('Notifications')
  expect(await row('done-ping')).not.toContain('thresholdSeconds')
  expect(await row('plan-steps')).toContain('/steps')
  expect(await row('terminal-browser')).toContain('terminal only')
})
