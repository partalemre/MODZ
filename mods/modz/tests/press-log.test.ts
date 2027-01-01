import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'
import { onFs } from '../../../tools/testing/on-fs'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

test('a press that reaches the engine leaves a line: when the engine came up, whose button, how it went', async ($: any, on: any) => {
  stubWorld(on, { env: { MODZ_LANG: 'tr', HOME: '/home/u' } })
  const written: Record<string, string> = {}
  onFs(on, 'fs.write', (_: unknown, e: { path: string; content?: string; text?: string }) => {
    written[e.path] = String(e.content ?? e.text)

    return { value: undefined }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  // Nobody pressed anything yet: a session that is never clicked writes no file.
  expect(Object.keys(written)).toEqual([])

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'fold-upkeep' })
  // The record is written after the press answers: a few turns of the loop let it land.
  for (let turn = 0; turn < 20; turn++) await Promise.resolve()

  const log = written['/home/u/.claude/modz-presses.log'] ?? ''
  expect(log).toMatch(/engine up/)
  expect(log).toMatch(/ modz fold-upkeep @Pane ok \d+ms/)
})
