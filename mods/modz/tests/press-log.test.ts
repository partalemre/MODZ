import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

test('a press that reaches the engine leaves a line: when the engine came up, whose button, how it went', async ($: any, on: any) => {
  stubWorld(on, { env: { MODZ_LANG: 'tr', HOME: '/home/u' } })
  const written: Record<string, string> = {}
  on('fs.write', (_: unknown, e: { path: string; content?: string; text?: string }) => {
    written[e.path] = String(e.content ?? e.text)

    return { value: undefined }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  // Nobody pressed anything yet: a session that is never clicked writes no file.
  expect(Object.keys(written)).toEqual([])

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'open-modz-mods' })
  await new Promise(done => setTimeout(done, 50))

  const log = written['/home/u/.claude/modz-presses.log'] ?? ''
  expect(log).toMatch(/engine up/)
  expect(log).toMatch(/ modz open-modz-mods @Pane ok \d+ms/)
})
