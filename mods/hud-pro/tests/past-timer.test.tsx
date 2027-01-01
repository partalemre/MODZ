import { expect, test } from 'claude-code/testing'

import { PAST_REFRESH_MS } from '../hooks/past-hook'
import { start, stubSession } from './stubs'
import { onFs } from '../../../tools/testing/on-fs'

// The history read costs a scan of the transcripts: it runs only while the pane or the hub's Usage page that shows
// it is up, stops when neither is, and at the session's end, and two never run at once.

const ROOT = '/home/me/.claude/projects'
const MAIN = `${ROOT}/-work/s1.jsonl`

type World = { looks: number; reads: number; panes: { id: string }[]; hold: Promise<void> | null }

function engine(on: any, world: World, now: number) {
  on('classic.SessionStart', () => ({}))
  on('session.end', (_: any, e: any) => ({ sessionId: e.sessionId }))
  on('ui.panes', () => ((world.looks += 1), { value: world.panes }))
  onFs(on, 'fs.list', (_: any, e: any) => ({ value: e.path === ROOT ? [{ name: '-work', kind: 'dir', size: 0, mtimeMs: 0, isLink: false }] : [{ name: 's1.jsonl', kind: 'file', size: 10, mtimeMs: now + world.reads, isLink: false }] }))
  on('process.spawn', async function* () {
    world.reads += 1
    await world.hold
    yield { stream: 'stdout', text: 'none\n' }

    return { value: { code: 0, signal: null } }
  })
}

async function open($: any, on: any, world: World) {
  const clock = stubSession(on)
  engine(on, world, clock.now())
  await start($, 'desktop')
  await $.classic.SessionStart({ source: 'startup', transcript_path: MAIN })
  await $.command.run({ command: 'hud', args: 'full' })

  return clock
}

const worldOf = (over: Partial<World> = {}): World => ({ looks: 0, reads: 0, panes: [{ id: 'hud-pro' }], hold: null, ...over })

test('the five-minute look stops once neither the pane nor the hub page is up, and an open starts it again', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await open($, on, world)
  await clock.advance(PAST_REFRESH_MS)
  world.panes = []
  await clock.advance(PAST_REFRESH_MS)
  const looked = world.looks

  await clock.advance(PAST_REFRESH_MS * 4)
  expect(world.looks).toBe(looked)

  world.panes = [{ id: 'hud-pro' }]
  await $.command.run({ command: 'hud', args: 'full' })
  await clock.advance(PAST_REFRESH_MS)
  expect(world.looks).toBeGreaterThan(looked)
})

test('the session ending stops the five-minute look', async ($: any, on: any) => {
  const world = worldOf()
  const clock = await open($, on, world)
  await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
  const looked = world.looks

  await clock.advance(PAST_REFRESH_MS * 4)
  expect(world.looks).toBe(looked)
})

test('a read never starts while another still runs', async ($: any, on: any) => {
  let release = () => {}
  const world = worldOf({ hold: new Promise<void>(done => (release = done)) })
  const clock = await open($, on, world)
  await clock.advance(1)
  await $.command.run({ command: 'hud', args: 'full' })
  await clock.advance(PAST_REFRESH_MS * 2 + 1)
  expect(world.reads).toBe(1)

  release()
  await clock.advance(PAST_REFRESH_MS + 1)
  expect(world.reads).toBe(2)
})
