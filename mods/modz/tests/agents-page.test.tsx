// The Agents page lives in the hub's own pane (hooks/pages/agents.tsx): the hub draws it from what savvy-progress
// keeps, no second pane opens, and a press on it is handed to savvy-progress as `modz.act`.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const

// A stand-in for savvy-progress: `/crew` writes one running agent as it keeps it, and the presses it hears are kept.
const crewMod = {
  name: 'savvy-progress',
  register(on: any) {
    const acts: unknown[] = []
    on('command.run', { command: 'crew' }, async ($: any, e: any, next: any) => {
      // Spelled inside the hook: the engine runs a stand-in's hook on its own, without this file's other names.
      const run = {
        id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'auth akışını incele', model: 'opus', status: 'running',
        startedAt: 1, contextTokens: 0, contextMax: 200_000, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0,
      }
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, [run])
      await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, { pane: 'agents', detail: '1 ajan', tone: 'live', at: 1 })

      return next(e)
    })
    on('state.set', { plugin: 'modz', key: 'act' }, async ($: any, e: any, next: any) => {
      acts.push(e.value)

      return next(e)
    })
    on('command.run', { command: 'acts' }, async () => ({ text: JSON.stringify(acts) }))
  },
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the Agents row turns the hub's own pane to the agents, and a press there reaches savvy-progress`, { timeoutMs: 20_000, plugins: [crewMod] }, async ($: any, on: any) => {
    const w = stubWorld(on)
    await $.session.start({ surface, isInteractive: true, cwd: '/work' })
    await $.command.run({ command: 'crew', args: '' })
    await $.command.run({ command: 'modz', args: '' })
    const ui = await $.ui.mount({ ...PANE, surface })
    w.opened.length = 0

    await ui.press({ key: 'open-agents' })
    expect(w.opened.filter(id => !id.startsWith('close:') && id !== 'modz')).toEqual([])
    expect(await ui.find({ key: 'open-agents' })).toBeUndefined()
    expect(await ui.find({ key: 'modz-home' })).toBeDefined()
    // savvy-progress' own words, in the hub's language.
    expect((await ui.find({ key: 'open-a1' }))?.props?.label).toBe('Detay')
    const drawn = JSON.stringify(await ui.drawn())
    expect(drawn).toContain('auth akışını incele')
    expect(drawn).toContain('1 yardımcı ajan çalışıyor')

    await ui.press({ key: 'open-a1' })
    const acts = JSON.parse((await $.command.run({ command: 'acts', args: '' })).text)
    expect(acts).toEqual([expect.objectContaining({ page: 'agents', action: 'onToggle', arg: 'a1' })])

    await ui.press({ key: 'modz-home' })
    expect(await ui.find({ key: 'open-agents' })).toBeDefined()
  })
}

// A stand-in that keeps four helpers with their stored states and two dropped from a long list, as savvy-progress does.
const crewOfFour = {
  name: 'savvy-progress',
  register(on: any) {
    on('command.run', { command: 'crew4' }, async ($: any, e: any, next: any) => {
      const run = (id: string, status: string, kind: string) => ({
        id, agentId: id, type: 'general-purpose', description: `iş ${id}`, model: 'opus', status, startedAt: 1, heardAt: 1,
        contextTokens: 0, contextMax: 200_000, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, crew: { kind, since: 1 },
      })
      const list = [run('w1', 'running', 'working'), run('h1', 'done', 'waiting'), run('e1', 'ended', 'ended'), run('s1', 'running', 'silent')]
      await $.state.set({ plugin: 'savvy-progress', key: 'agents' }, list)
      await $.state.set({ plugin: 'savvy-progress', key: 'crewGone' }, { done: 2, failed: 0, stopped: 0, ended: 0 })
      await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, { pane: 'agents', detail: '4 ajan', tone: 'live', at: 1 })
      return next(e)
    })
  },
}

test('the hub counts helpers by their stored state: every bucket adds up to the total, the dropped ones included', { timeoutMs: 20_000, plugins: [crewOfFour] }, async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'crew4', args: '' })
  await $.command.run({ command: 'modz', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'open-agents' })
  const drawn = JSON.stringify(await ui.drawn())
  // 1 working + 1 waiting + 1 silent + 2 done (dropped) + 1 ended = 6: a silent one is never "çalışıyor", a waiting one
  // never "bitti", an ended one is counted.
  expect(drawn).toContain("6 yardımcı ajandan 1'i çalışıyor, 1'i bekliyor, 1'i sessiz, 2'si bitti, 1'i sonucu bilinmeden kapandı")
})

// A stand-in that keeps one ChatGPT run at work on this machine, as savvy-progress' watcher stores it for the pane.
const crewOutside = {
  name: 'savvy-progress',
  register(on: any) {
    on('command.run', { command: 'crew' }, async ($: any, e: any, next: any) => {
      const run = { worker: 'chatgpt', id: '0199-aaaa', startedBy: 'claude', task: 'Testleri düzelt', now: '', folder: 'w', path: '/w', startedAt: 1, updatedAt: 0, state: 'working', model: 'gpt-6.1-sol' }
      await $.state.set({ plugin: 'savvy-progress', key: 'outsidePane' }, { runs: [run], root: '/work' })
      await $.state.set({ plugin: 'savvy-progress', key: 'hub' }, { pane: 'agents', detail: '', tone: 'live', at: 1 })

      return next(e)
    })
  },
}

test("the hub's Agents page lists ChatGPT and Antigravity at work: the scene's card sends the person there", { timeoutMs: 20_000, plugins: [crewOutside] }, async ($: any, on: any) => {
  stubWorld(on)
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  await $.command.run({ command: 'crew', args: '' })
  await $.command.run({ command: 'modz', args: '' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'open-agents' })
  const drawn = JSON.stringify(await ui.drawn())
  expect(drawn).toContain('ChatGPT (Sol)')
  expect(drawn).toContain('Testleri düzelt')
})
