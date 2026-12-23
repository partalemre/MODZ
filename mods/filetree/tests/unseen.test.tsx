import { expect, test } from 'claude-code/testing'

import { world } from './world'
import type { World } from './world'

// The pane was looked at and closed again: nothing is listed and git is not asked after each command, and the next
// look shows what happened meanwhile.

const ROOT = '/Users/k/MODZ'
const props = { title: 'Files', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } as any
const worldOf = (): World => ({ root: ROOT, files: ['a.ts', 'b.ts'], status: '## main\0 M a.ts\0', heads: { [ROOT]: ['1111111aaaa'] }, calls: [] })
const asked = (w: World) => (w.calls ?? []).filter(line => /^(git|list|find|touch) /.test(line))

// Stands for the MODZ hub: its state, its own pane, and a look at what this mod keeps.
const modz = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-files' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'drawn' }, ['files'])
      await $.state.set({ plugin: 'modz', key: 'stage' }, { pane: 'files', at: 1 })
      return {}
    })
    on('command.run', { command: 'hub-close' }, async ($: any) => (await $.ui.close({ id: 'modz' }), {}))
    on('command.run', { command: 'hub-open' }, async ($: any) => (await $.ui.open({ id: 'modz', title: 'MODZ' }), {}))
    on('command.run', { command: 'peek-tree' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'filetree', key: 'tree' })).value) }))
    on('command.run', { command: 'peek-turn' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'filetree', key: 'turn' })).value) }))
    on('command.run', { command: 'peek-hub' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'filetree', key: 'hub' })).value) }))
  },
}
const LIMIT = { timeoutMs: 20_000, plugins: [modz] } as any
const peek = async ($: any, what: string) => JSON.parse((await $.command.run({ command: `peek-${what}`, args: '' })).text)

async function looked($: any, on: any, w: World) {
  const clock = world(on, w)
  await $.session.start({ cwd: ROOT, surface: 'desktop', isInteractive: true })
  await clock.settle()
  const open = () => $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props })
  const ui = await open()
  await clock.settle()

  return { clock, open, ui }
}

async function work($: any, clock: any, w: World) {
  w.files.push('new.ts')
  w.status = '## main\0 M a.ts\0?? new.ts\0'
  await $.tool.call({ tool: 'Bash', command: 'npm run make' } as any)
  await $.tool.call({ tool: 'Edit', file_path: `${ROOT}/b.ts`, old_string: 'a', new_string: 'b' } as any)
  await $.tool.call({ tool: 'Read', file_path: `${ROOT}/a.ts` } as any)
  await clock.settle()
}

test('a closed pane runs no git and lists nothing while Claude works, and one status when the turn ends', LIMIT, async ($: any, on: any) => {
  const w = worldOf()
  const { clock, ui } = await looked($, on, w)
  await ui.unmount()
  w.isClosed = true
  await $.turn.start({ turnId: 't1' } as any)
  w.calls = []
  await work($, clock, w)
  expect(asked(w)).toEqual([])
  await $.turn.complete({ turnId: 't1', answer: '' } as any)
  await clock.settle()
  expect(asked(w).length).toBe(1)
  expect((await peek($, 'hub')).detail).toContain('2')
})

test('the pane opened again shows what was written while it was closed', LIMIT, async ($: any, on: any) => {
  const w = worldOf()
  const { clock, open, ui } = await looked($, on, w)
  await ui.unmount()
  w.isClosed = true
  await $.turn.start({ turnId: 't1' } as any)
  await work($, clock, w)
  w.isClosed = false
  const again = await open()
  await clock.settle()
  const drawn = JSON.stringify(await again.drawn())
  expect(drawn).toContain('new.ts')
  const touches = (await peek($, 'turn')).touches.map((one: any) => one.id)
  expect(touches).toContain(`${ROOT}/b.ts`)
  await again.unmount()
})

test('an open pane is kept up to date after each command, as before', LIMIT, async ($: any, on: any) => {
  const w = worldOf()
  const { clock, ui } = await looked($, on, w)
  await $.turn.start({ turnId: 't1' } as any)
  w.calls = []
  await work($, clock, w)
  expect(asked(w).some(line => line.includes(' status '))).toBe(true)
  expect(JSON.stringify(await ui.drawn())).toContain('new.ts')
  await ui.unmount()
})

test("the hub's Files page counts as seen until the hub is closed, and is read again when it opens", LIMIT, async ($: any, on: any) => {
  const w = worldOf()
  on('ui.close', () => ({ value: undefined }))
  const { clock, ui } = await looked($, on, w)
  await ui.unmount()
  w.isClosed = true
  await $.command.run({ command: 'hub-files', args: '' })
  await clock.settle()
  await $.turn.start({ turnId: 't1' } as any)
  w.calls = []
  await $.tool.call({ tool: 'Bash', command: 'npm run make' } as any)
  await clock.settle()
  expect(asked(w).length).toBeGreaterThan(0)

  await $.command.run({ command: 'hub-close', args: '' })
  w.calls = []
  await work($, clock, w)
  expect(asked(w)).toEqual([])
  await $.command.run({ command: 'hub-open', args: '' })
  await clock.advance(1)
  await clock.settle()
  expect((await peek($, 'tree')).nodes.map((node: any) => node.name)).toContain('new.ts')
})
