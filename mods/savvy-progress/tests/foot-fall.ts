// The scene's Clients fall (the internet gone for a moment, a page that does not come, a busy machine): on every system
// they leave the drawing at once, so no error text stands where the scene was, and are sent for again later. The
// engine's test kit cannot make a Client fall, so the hooks are called here by hand (owner, 2026-12-24).
import { expect } from 'claude-code/testing'

import { onFoot } from '../hooks/foot-hook'
import { SECOND } from './fixtures'

type Handler = ($: unknown, e: unknown, next: (e: unknown) => unknown) => Promise<unknown>
const ROW = { surface: 'desktop', component: 'BesidePrompt', requestId: 'beside', props: { floatColumns: 130, floatRows: 14 } }
const WHOLE = ['turf', 'land', 'plan', 'lead']

// The hooks as the engine holds them, over an engine of plain data whose clock the test turns.
export function sceneOn(platform: string, from: number, kept: Record<string, unknown> = {}) {
  const handlers = new Map<string, Handler>()
  const on = (event: string, ...rest: unknown[]) => {
    handlers.set(event, rest.at(-1) as Handler)

    return { catch: () => undefined }
  }
  onFoot(on as never)
  const clock = { now: from }
  const values: Record<string, unknown> = { 'skins:prefs': { world: true } }
  const timers: { at: number; run: () => void }[] = []
  // What the last drawing read, and whether any of it was written since: the engine draws again only then.
  const reads = new Set<string>()
  let isDue = false
  const nothing = async () => undefined
  const $ = {
    ui: { resolve: () => ({ Box: 'Box', Text: 'Text', Client: 'Client' }), log: () => undefined, invalidate: nothing },
    state: {
      get: async ({ plugin, key }: { plugin: string; key: string }) => {
        reads.add(`${plugin}:${key}`)

        return { value: values[`${plugin}:${key}`] }
      },
      set: async ({ plugin, key }: { plugin: string; key: string }, value: unknown) => {
        values[`${plugin}:${key}`] = value
        isDue ||= reads.has(`${plugin}:${key}`)
      },
    },
    clock: { now: async () => clock.now, after: (ms: number, run: () => void) => void timers.push({ at: clock.now + ms, run }) },
    session: { info: async () => ({ platform }), usage: async () => ({}) },
    env: { get: nothing }, store: { get: async (key: string) => kept[key], set: async (key: string, value: unknown) => void (kept[key] = value) }, fs: { read: nothing }, http: { fetch: async () => ({ text: '' }) },
  }
  const call = (event: string, e: unknown) => handlers.get(event)?.($, e, async () => ({ type: 'engine' }))
  const drawn = async () => {
    reads.clear()
    isDue = false
    const text = JSON.stringify(await call('ui.render', ROW))
    const clients = [...text.matchAll(/"type":"Client"/g)].length

    return { clients, isWhole: WHOLE.every(key => text.includes(`"key":"${key}"`)), hasScout: text.includes('foot-probe') }
  }
  const settled = () => new Promise<void>(done => void setTimeout(done, 0))
  // Lets the time run as the engine does: each timer at its moment, and a drawing for each that wrote what was read.
  // Tells how often the scene was drawn.
  const pass = async (ms: number): Promise<number> => {
    const end = clock.now + ms
    for (let draws = 0; ; ) {
      await settled()
      if (isDue) {
        await drawn()
        draws += 1
        continue
      }
      const next = timers.toSorted((a, b) => a.at - b.at)[0]
      if (next === undefined || next.at > end) {
        clock.now = end

        return draws
      }
      timers.splice(timers.indexOf(next), 1)
      clock.now = Math.max(clock.now, next.at)
      next.run()
    }
  }

  return {
    clock, timers, drawn, pass,
    write: (plugin: string, key: string, value: unknown) => $.state.set({ plugin, key }, value),
    alive: () => call('ui.message', { element: 'savvy-foot-probe', data: { screen: { cell: platform === 'windows' ? 7.15 : 8.4, scale: 2 } } }),
    fall: (element: string, phase: string) => call('ui.fault', { element, phase, reason: 'its shell did not start' }),
  }
}

// One after another in one test: what the hook knows of its Clients is the module's own, as in a session.
/** Has the scout fall, then every Client at work. `running`: how many Clients the scene has on this system once the
 *  scout runs. A system to a test file: the hook asks which one it is on once. */
export async function fallsWhole(platform: string, running: number): Promise<void> {
  const none = { clients: 0, isWhole: true, hasScout: false }
  const scene = sceneOn(platform, 1_000_000)
  // Only the scout is sent for at first, and one that never comes takes nothing with it.
  expect(await scene.drawn()).toEqual({ clients: 1, isWhole: true, hasScout: true })
  await scene.fall('savvy-foot-probe', 'load')
  expect(await scene.drawn()).toEqual(none)
  // It is asked to be drawn again by itself, and the scout is then in it.
  scene.clock.now = Math.max(...scene.timers.map(timer => timer.at))
  expect((await scene.drawn()).hasScout).toBe(true)

  // Running, then the page is lost: the engine tells of each in turn, and all are gone at the first.
  await scene.alive()
  expect(await scene.drawn()).toEqual({ clients: running, isWhole: true, hasScout: true })
  scene.clock.now += 90 * SECOND
  for (const element of ['savvy-foot-life', 'savvy-foot', 'savvy-foot-probe']) {
    await scene.fall(element, 'load')
    expect([element, await scene.drawn()]).toEqual([element, none])
  }
  scene.clock.now += 120 * SECOND
  await scene.alive()
  expect((await scene.drawn()).clients).toBe(running)
  // A Client of another part of the mod is not the scene's, and changes nothing in it.
  await scene.fall('rows', 'load')
  expect((await scene.drawn()).clients).toBe(running)
}
