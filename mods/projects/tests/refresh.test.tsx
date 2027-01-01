import { expect, mock, test } from 'claude-code/testing'

import { readGit } from '../hooks/collect'
import type { Io } from '../hooks/collect'
import { onFs } from '../../../tools/testing/on-fs'

// What a refresh costs and leaves behind: the hub card, the "scanning" line, the error line and git's commands.
const REFRESH_MS = 120_000

const paneOf = () => ({
  plugin: 'projects', component: 'Pane', requestId: 'projects', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Projects', isFocused: false, bodyColumns: 56, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
}) as const

type World = { hubs: unknown[]; busy: unknown[]; isWriteBroken: boolean; panes: string[]; scans: number; hold: Promise<void> | null; opening: Promise<void> | null }

async function start($: any, on: any, world: World) {
  const clock = mock.clock(on)
  mock.env(on, {})
  for (const name of ['command.register', 'ui.log', 'ui.status', 'store.set']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('ui.open', async (_: any, e: any) => {
    await world.opening
    world.panes = [...world.panes, e.id]

    return { value: { isPlaced: true } }
  })
  on('ui.close', (_: any, e: any) => (world.panes = world.panes.filter(id => id !== e.id), { value: undefined }))
  on('ui.panes', () => ({ value: world.panes.map(id => ({ id, isPlaced: true })) }))
  on('classic.SessionStart', () => ({}))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'Darwin', stderr: '' } }))
  on('store.get', () => ({ value: undefined }))
  onFs(on, 'fs.read', () => ({ value: '' }))
  onFs(on, 'fs.list', async (_: any, e: any) => {
    if (e.path !== '/c/projects') return { value: [] }
    world.scans += 1
    await world.hold

    return { value: [] }
  })
  onFs(on, 'fs.write', () => {
    if (world.isWriteBroken) throw new Error('disk full')

    return { value: undefined }
  })
  on('state.set', { plugin: 'projects', key: 'hub' }, (_: any, e: any, next: any) => (world.hubs.push(e.value), next(e)))
  on('state.set', { plugin: 'projects', key: 'busy' }, (_: any, e: any, next: any) => (world.busy.push(e.value), next(e)))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.classic.SessionStart({ transcript_path: '/c/projects/x/s.jsonl' })

  return clock
}

const worldOf = (over: Partial<World> = {}): World => ({ hubs: [], busy: [], isWriteBroken: false, panes: [], scans: 0, hold: null, opening: null, ...over })

test('a timed refresh that changes nothing neither rewrites the hub card nor says it is scanning', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(REFRESH_MS)
  const [hubs, busy] = [world.hubs.length, world.busy.length]

  await clock.advance(REFRESH_MS)
  expect(world.hubs.length).toBe(hubs)
  expect(world.busy.length).toBe(busy)
})

test('a read that works again clears the error the failed one left', async ($: any, on: any) => {
  const world = worldOf({ isWriteBroken: true })
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  const pane = await $.ui.mount(paneOf())
  expect(JSON.stringify(await pane.drawn())).toContain('Read failed')

  world.isWriteBroken = false
  await clock.advance(REFRESH_MS)
  expect(JSON.stringify(await pane.drawn())).not.toContain('Read failed')
})

test('git facts are read again only when HEAD, the index or the reflog moved; the working tree every time', async () => {
  const argv: string[] = []
  const stamp = { mtimeMs: 1 }
  const io = {
    list: async (dir: string) => (dir.endsWith('/.git') ? [{ name: 'HEAD', kind: 'file', size: 1, ...stamp }, { name: 'index', kind: 'file', size: 1, ...stamp }] : []),
    run: async (line: readonly string[]) => {
      argv.push(line.slice(3).join(' '))

      return { exitCode: 0, stdout: line.includes('log') ? 'abc\t1\tfeat: x' : line.includes('--count') ? '4' : '' }
    },
  } as unknown as Io
  const first = await readGit(io, '/cache/a')
  const reads = argv.length

  expect(await readGit(io, '/cache/a')).toEqual(first)
  expect(argv.slice(reads)).toEqual(['--no-optional-locks status --porcelain'])

  stamp.mtimeMs = 2
  await readGit(io, '/cache/a')
  expect(argv.slice(reads + 1).some(line => line.startsWith('log'))).toBe(true)
})

// Closes the pane as the app's ✕ does: through the engine, so this mod hears ui.close.
const closer = {
  name: 'closer',
  register(on: any) {
    on('command.run', { command: 'close-projects' }, async ($: any) => (await $.ui.close({ id: 'projects' }), {}))
  },
}

test('the timed read stops when the pane closes', { plugins: [closer] } as any, async ($: any, on: any) => {
  const world = worldOf()
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(REFRESH_MS)
  await $.command.run({ command: 'close-projects', args: '' })
  const scans = world.scans

  await clock.advance(REFRESH_MS * 3)
  expect(world.scans).toBe(scans)
})

test('the timed read stops when the pane is gone without a close (an app restart), and an open starts it again', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(REFRESH_MS)
  world.panes = []
  const scans = world.scans

  await clock.advance(REFRESH_MS * 3)
  expect(world.scans).toBe(scans)

  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(REFRESH_MS)
  expect(world.scans).toBe(scans + 2)
})

test('the session ending stops the timed read', async ($: any, on: any) => {
  const world = worldOf()
  on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
  // The opening read may still land; only the timed ones must stop.
  await clock.advance(1)
  const scans = world.scans

  await clock.advance(REFRESH_MS * 3)
  expect(world.scans).toBe(scans)
})

test('a read never starts while another still runs', async ($: any, on: any) => {
  let release = () => {}
  const world = worldOf({ hold: new Promise<void>(done => (release = done)) })
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(REFRESH_MS * 2)
  expect(world.scans).toBe(1)

  release()
  await clock.advance(REFRESH_MS)
  expect(world.scans).toBe(2)
})

test('a tab the desktop kept, drawn while the engine no longer lists its pane, keeps being read', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  const pane = await $.ui.mount(paneOf())
  world.panes = []
  const scans = world.scans

  for (let tick = 0; tick < 3; tick++) {
    await pane.redraw(paneOf().props)
    await clock.advance(REFRESH_MS)
  }
  expect(world.scans).toBe(scans + 3)
})

// Review finding (a): "a kept tab whose read changes nothing is not redrawn, so the timer stops". Each read writes
// the snapshot with its new read time, which the tab reads, so a tab that is still there draws after every read.
test('a kept tab the engine no longer lists draws after each timed read, so the reads go on with nothing else redrawing it', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await start($, on, world)
  await $.command.run({ command: 'projects', args: '' })
  await $.ui.mount(paneOf())
  world.panes = []
  const scans = world.scans

  await clock.advance(REFRESH_MS * 4)
  expect(world.scans).toBe(scans + 4)
})

// Review finding 4: an open still on its way when the pane closes (or the session ends) must not start the timer.
for (const ending of ['close', 'session end'] as const) {
  test(`an open that resolves after a ${ending} starts no timed read`, { plugins: [closer] } as any, async ($: any, on: any) => {
    let release = () => {}
    const world = worldOf({ opening: new Promise<void>(done => (release = done)) })
    on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
    const clock = await start($, on, world)
    const opened = $.command.run({ command: 'projects', args: '' })
    await clock.advance(1)
    if (ending === 'close') await $.command.run({ command: 'close-projects', args: '' })
    else await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
    release()
    await opened
    await clock.advance(1)
    const scans = world.scans

    await clock.advance(REFRESH_MS * 3)
    expect(world.scans).toBe(scans)
  })
}

test('two opens on their way at once leave one timer', async ($: any, on: any) => {
  let release = () => {}
  const world = worldOf({ opening: new Promise<void>(done => (release = done)) })
  const clock = await start($, on, world)
  const both = Promise.all([$.command.run({ command: 'projects', args: '' }), $.command.run({ command: 'projects', args: '' })])
  release()
  await both
  await clock.advance(1)
  const scans = world.scans

  await clock.advance(REFRESH_MS)
  expect(world.scans).toBe(scans + 1)
})

test('after /clear the next session opens and reads again', async ($: any, on: any) => {
  const world = worldOf()
  on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
  const clock = await start($, on, world)
  await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/w' })
  await $.command.run({ command: 'projects', args: '' })
  await clock.advance(1)
  const scans = world.scans

  await clock.advance(REFRESH_MS)
  expect(world.scans).toBe(scans + 1)
})
