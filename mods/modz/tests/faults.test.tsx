// A drawing of the panel that fails (hooks/faults.tsx): never a blank panel, always a way back, drawn again by itself,
// and written down for `/modz check`.
import { expect, mock } from 'claude-code/testing'
import { test } from './budget'

import { onFs } from './on-fs'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const LOG = '/home/u/.claude/modz-presses.log'

// A world whose Plan page cannot be drawn while `world.isBroken`: the plan it reads is no plan.
async function broken($: any, on: any) {
  const clock = mock.clock(on)
  const world = stubWorld(on, { hasOwnClock: true, env: { MODZ_LANG: 'tr', HOME: '/home/u' } })
  const state = { isBroken: true, written: {} as Record<string, string> }
  on('state.get', { plugin: 'plan-steps', key: 'tasks' }, (_: unknown, e: any, next: any) => {
    // A list with a hole in it: the page throws over it. (A stand-in that throws by itself is only skipped.)
    return state.isBroken ? { value: { value: [null], version: 1 } } : next(e)
  })
  onFs(on, 'fs.write', (_: unknown, e: { path: string; content?: string; text?: string }) => {
    state.written[e.path] = String(e.content ?? e.text)

    return { value: undefined }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'open-plan' })

  return { clock, world, state, ui }
}

test('a page that cannot be drawn says so, with the way back and a try again', async ($: any, on: any) => {
  const { ui } = await broken($, on)

  expect(await ui.find({ type: 'Text', text: /şu an çizilemedi/ })).toBeDefined()
  expect((await ui.find({ key: 'modz-draw-again' }))?.props.label).toBe('Yeniden dene')
  await ui.press({ key: 'modz-home' })
  expect(await ui.find({ key: 'open-plan' })).toBeDefined()
})

test('the page comes back by itself once it can be drawn, and the failure is on record', async ($: any, on: any) => {
  const { ui, clock, state } = await broken($, on)
  state.isBroken = false
  await clock.advance(5_000)

  expect(await ui.find({ type: 'Text', text: /şu an çizilemedi/ })).toBeUndefined()
  for (let turn = 0; turn < 20; turn++) await Promise.resolve()
  expect(state.written[LOG] ?? '').toMatch(/ draw plan failed: /)
})
