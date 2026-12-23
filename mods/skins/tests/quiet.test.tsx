import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { runSkin, start, stubEngine } from './world'

// What nobody sees costs nothing: the usage band's numbers are counted only while it is on, and the spinner's frame
// moves only in a turn, with a terminal there to draw it.

type Seen = { snaps: number; frames: number; surfaces: string[] }

function engine(on: On) {
  const seen: Seen = { snaps: 0, frames: 0, surfaces: ['desktop'] }
  on('session.surfaces', () => ({ value: seen.surfaces }) as never)
  on('session.measure', (_: any, e: any) => ({ changed: e.changed }))
  on('session.attach', (_: any, e: any) => ({ clientId: e.clientId }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('state.set', { plugin: 'skins', key: 'usage' } as never, (_: any, e: any, next: any) => ((seen.snaps += 1), next(e)))
  on('state.set', { plugin: 'skins', key: 'frame' } as never, (_: any, e: any, next: any) => ((seen.frames += 1), next(e)))

  return { seen, world: stubEngine(on) }
}

const measure = ($: any) => $.session.measure({ startedAt: 0, context: { window: 200000, percent: 42 }, rateLimits: [], changed: ['context'] })

test('the band off counts nothing; turned on it has its numbers at once, and writes them only when they change', async ($: any, on: any) => {
  const { seen, world } = engine(on)
  await start($)
  await measure($)
  expect(world.usages).toBe(0)

  await runSkin($, 'band on')
  expect([world.usages, seen.snaps]).toEqual([1, 1])
  await measure($)
  expect([world.usages, seen.snaps]).toEqual([2, 1])
})

test('the spinner ticks from the moment a terminal joins the turn until the turn ends', async ($: any, on: any) => {
  const { seen, world } = engine(on)
  await start($)
  await $.turn.start({ turnId: 't1', message: 'go' })
  await world.clock.advance(1_000)
  expect(seen.frames).toBe(0)

  seen.surfaces = ['desktop', 'terminal']
  await $.session.attach({ surface: 'terminal', clientId: 'terminal:default' })
  await world.clock.advance(1_000)
  expect(seen.frames).toBeGreaterThan(5)

  await $.turn.complete({ turnId: 't1', answer: '', durationMs: 5 })
  const ended = seen.frames
  await world.clock.advance(5_000)
  expect(seen.frames).toBe(ended)
})
