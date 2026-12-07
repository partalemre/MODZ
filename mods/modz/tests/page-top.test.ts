// A page that takes the hub's pane starts at its top (own-panes.ts `toTop`): seen in the app on 2026-12-07, a page
// opened from a row low on the hub began halfway down, with the way back out of sight.
import { expect, test } from 'claude-code/testing'

import { toTop } from '../hooks/own-panes'

test("a page asks the hub's pane back to its start", async () => {
  const asked: unknown[] = []
  await toTop({ ui: { scroll: (args: unknown) => (asked.push(args), Promise.resolve({})) } } as any)

  expect(asked).toEqual([{ in: 'modz', to: 'start' }])
})

test('an engine with no scroll, or one that refuses, costs the page nothing', async () => {
  await toTop({ ui: {} } as any)
  await toTop({ ui: { scroll: () => Promise.reject(new Error('no pane')) } } as any)
  await toTop({ ui: { scroll: () => Promise.resolve({ deny: 'not drawn' }) } } as any)
})
