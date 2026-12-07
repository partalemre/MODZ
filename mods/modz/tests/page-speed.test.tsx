// The pages the hub draws (Plan, Agents, Files) must come up at once (the owner: "at the speed of light"). In a busy
// hooks worker every await waits its turn, so a page reads what it draws from side by side, never one after another:
// the stage that names the page, then the page's own facts in one round.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

declare const setTimeout: (work: () => void, ms: number) => unknown
declare const console: { log: (text: string) => void }
const SLOW_MS = 20
const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50, scroll: { offset: 0, bodyRows: 40 } } } as const
// The stage's read, then the page's own: two rounds of reads in all.
const ROUNDS_MAX = 2

// Each stand-in keeps its mod's state as the mod does, so the page draws something real.
const planMod = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'fill-plan' }, async ($: any) => {
      const tasks = ['Kök nedeni bul', 'Etiketleri sabitle', 'Tam test'].map((subject, k) => ({ id: String(k + 1), subject, status: k === 0 ? 'completed' : k === 1 ? 'in_progress' : 'pending' }))
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, tasks)

      return {}
    })
  },
}
const crewMod = {
  name: 'savvy-progress',
  register(on: any) {
    on('command.run', { command: 'fill-crew' }, async ($: any) => {
      const run = { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'auth akışını incele', model: 'opus', status: 'running', startedAt: 1, contextTokens: 0, contextMax: 200_000, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0 }
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, [run])

      return {}
    })
  },
}
const treeMod = {
  name: 'filetree',
  register(on: any) {
    on('command.run', { command: 'fill-tree' }, async ($: any) => {
      const node = (name: string, kind: string) => ({ id: `/work/${name}`, parent: '/work', name, kind, hidden: false, mtime: 1, size: 1, loaded: kind !== 'dir' })
      await $.state.set({ plugin: 'filetree', key: 'tree' }, { root: '/work', nodes: [node('src', 'dir'), node('a.ts', 'file')], expanded: [], cursor: '/work/a.ts' })

      return {}
    })
  },
}

// Every state read answers late; `rounds` counts how many times the draw waited on reads that started together.
function slowReads(on: any) {
  const seen = { isOn: false, asked: 0, rounds: 0, isWaiting: false }
  on('state.get', async ($: any, e: any, next: any) => {
    if (!seen.isOn) return next(e)
    seen.asked += 1
    if (!seen.isWaiting) seen.rounds += 1
    seen.isWaiting = true
    await pause(SLOW_MS)
    seen.isWaiting = false

    return next(e)
  })

  return seen
}

for (const page of ['plan', 'agents', 'files'] as const) {
  test(`the ${page} page reads what it draws side by side`, { timeoutMs: 30_000, plugins: [planMod, crewMod, treeMod] }, async ($: any, on: any) => {
    stubWorld(on)
    const seen = slowReads(on)
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    for (const command of ['fill-plan', 'fill-crew', 'fill-tree']) await $.command.run({ command, args: '' })
    const hub = await $.ui.mount(PANE)
    await hub.press({ key: `open-${page}` })
    await hub.unmount()
    seen.isOn = true
    const started = Date.now()
    const ui = await $.ui.mount(PANE)
    const tree = JSON.stringify(await ui.drawn())
    console.log(`@@SPEED@@${page} reads=${seen.asked} rounds=${seen.rounds} ms=${Date.now() - started} chars=${tree.length}`)
    expect(await ui.find({ key: 'modz-home' })).toBeDefined()
    expect(seen.asked).toBeGreaterThan(ROUNDS_MAX)
    expect(seen.rounds).toBeLessThanOrEqual(ROUNDS_MAX)
  })
}
