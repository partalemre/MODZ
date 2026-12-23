import { expect } from 'claude-code/testing'

import { HEARTBEAT_MS, IDLE_BEAT_MS, READ_MS, SCAN_MS, STALE_MS, TITLE_MAX, isHeartbeat, scanOf, sharedPlanOf, titleOf } from '../hooks/chats'
import { test, SECOND, finish, mainEnd, mainStart, setup, spawn, tool } from './fixtures'

// Other chats on this machine: each session's heartbeat in the shared store, who waits on the
// person, and the gone pruned. The store stands for the machine: a test writes the others' keys.

const MINUTE = 60 * SECOND
const OWN = 'sessions/S1'
const beat = (over: Record<string, unknown> = {}) => ({ project: 'shop', title: 'Fix checkout', state: 'idle', since: 0, at: 0, ...over })
// A stand-in that reads what this mod keeps for the pane, as the pane does.
const READER = {
  name: 'reader',
  register(on: any) {
    on('command.run', { command: 'read-chats' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'chats' })).value) }))
  },
}
const WITH_READER = { plugins: [READER] }
const chatsOf = async ($: any) => JSON.parse((await $.command.run({ command: 'read-chats', args: '' })).text ?? '[]')

test('a session writes its heartbeat under its own key at start: its project, idle, no title yet', async ($, on) => {
  const { world } = await setup($, on)
  // Its crab's dress goes with it, so the other chats draw it as its own scene does: at rest, the everyday outfit.
  expect(world.store.get(OWN)).toEqual({ project: 'w', title: '', state: 'idle', since: 0, at: 0, dress: { costume: 'other', shell: '#D97757', eyes: 'dot' } })
})

test('the first prompt names the chat; a turn makes it working and its end idle again', async ($, on) => {
  const { world, clock } = await setup($, on)
  await clock.advance(5 * SECOND)
  await mainStart($, '\n  Fix the hub row   in the panel\nand more')
  expect(world.store.get(OWN)).toMatchObject({ title: 'Fix the hub row in the panel', state: 'working', since: 5 * SECOND })
  await mainEnd($)
  await mainStart($, 'Something else', 'main-2')
  expect(world.store.get(OWN)).toMatchObject({ title: 'Fix the hub row in the panel', state: 'working' })
  await mainEnd($, 'answer', 'main-2')
  expect(world.store.get(OWN)).toMatchObject({ state: 'idle' })
})

test('the heartbeat is written again only when it changes, and on each beat', async ($, on) => {
  const { world, clock } = await setup($, on)
  await clock.advance(10 * SECOND)
  await tool($, { tool: 'Read', file_path: '/w/a.ts' })
  expect(world.store.get(OWN)).toMatchObject({ at: 0 })
  await clock.advance(IDLE_BEAT_MS - 10 * SECOND)
  expect(world.store.get(OWN)).toMatchObject({ at: IDLE_BEAT_MS, state: 'idle' })
  // At work its cost and plan ride on the beats, so they come twice as often.
  await mainStart($, 'Deploy')
  await clock.advance(HEARTBEAT_MS)
  expect(world.store.get(OWN)).toMatchObject({ at: IDLE_BEAT_MS + HEARTBEAT_MS, state: 'working' })
})

test('an idle chat never goes near the age at which another prunes it, whenever its last change was written', async ($, on) => {
  const { world, clock } = await setup($, on)
  const at = () => (world.store.get(OWN) as { at: number }).at
  let [now, oldest] = [0, 0]
  for (let i = 1; i <= 120; i++) {
    await clock.advance(SCAN_MS)
    now += SCAN_MS
    if (i === 7) {
      await mainStart($, 'Short')
      await mainEnd($)
    }
    oldest = Math.max(oldest, now - at())
  }
  expect(oldest).toBeLessThan(STALE_MS - HEARTBEAT_MS)
})

const othersRead = (world: { storeReads: string[] }): number => world.storeReads.filter(key => key.startsWith('sessions/') && key !== OWN).length
const CROWD = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`sessions/S${i + 2}`, beat({ at: 10 * MINUTE })]))

test('the others are read once a minute by an idle chat, every 15 seconds while on screen, at once when they come on it', async ($, on) => {
  const { world, clock } = await setup($, on, { store: CROWD })
  world.storeReads.length = 0
  await clock.advance(READ_MS.idle)
  expect(othersRead(world)).toBe(10)
  world.panes.push({ id: 'savvy-agents' })
  await clock.advance(SCAN_MS)
  expect(othersRead(world)).toBe(20)
  await clock.advance(MINUTE)
  expect(othersRead(world)).toBe(60)
})

test('with nothing drawing the chat, the others are read every other minute', async ($, on) => {
  on('session.surfaces', () => ({ value: [] }))
  const { world, clock } = await setup($, on, { store: CROWD })
  world.storeReads.length = 0
  await clock.advance(2 * MINUTE)
  expect(othersRead(world)).toBe(10)
})

test('a permission ask makes the chat wait until the turn is over', async ($, on) => {
  const { world, clock } = await setup($, on, { ask: ['Bash'] })
  await mainStart($, 'Deploy')
  await clock.advance(MINUTE)
  await $.tool.check({ tool: 'Bash', input: { command: 'npm publish' }, tool_use_id: 'u1' })
  expect(world.store.get(OWN)).toMatchObject({ state: 'waiting', since: MINUTE })
  await $.tool.check({ tool: 'Read', input: { file_path: '/w/a.ts' }, tool_use_id: 'u2' })
  expect(world.store.get(OWN)).toMatchObject({ state: 'waiting' })
  await mainEnd($)
  expect(world.store.get(OWN)).toMatchObject({ state: 'idle' })
})

test('a permission ask stops waiting once its call has resolved', async ($, on) => {
  const { world } = await setup($, on, { ask: ['Bash'] })
  await mainStart($, 'Deploy')
  await $.tool.check({ tool: 'Bash', input: { command: 'npm publish' }, tool_use_id: 'u1' })
  expect(world.store.get(OWN)).toMatchObject({ state: 'waiting' })
  await tool($, { tool: 'Bash', command: 'npm publish', tool_use_id: 'u1' })
  expect(world.store.get(OWN)).toMatchObject({ state: 'working' })
})

test('an open question waits while it is asked and not after the answer', async ($, on) => {
  let during: unknown
  // The dialog stands where the engine would draw it: beneath the plugin, while the call is open.
  on('tool.call', { tool: 'AskUserQuestion' }, () => {
    during = world.store.get(OWN)
    return { result: { answers: {} } }
  })
  const { world } = await setup($, on)
  await mainStart($, 'Pick a name')
  await tool($, { tool: 'AskUserQuestion', questions: [{ question: 'Which?', header: 'Name', options: [{ label: 'A', description: '' }, { label: 'B', description: '' }], multiSelect: false }] })
  expect(during).toMatchObject({ state: 'waiting' })
  expect(world.store.get(OWN)).toMatchObject({ state: 'working' })
})

test('the others are read back on the beat; the gone and the unreadable are pruned', WITH_READER, async ($, on) => {
  const store = {
    'sessions/S2': beat({ state: 'waiting' }),
    'sessions/S3': beat({ at: -STALE_MS - 1 }),
    'sessions/S4': 'not a heartbeat',
    'crab/turns': 4,
  }
  const { world, clock } = await setup($, on, { store })
  expect(await chatsOf($)).toEqual([{ id: 'S2', project: 'shop', title: 'Fix checkout', state: 'waiting', minutes: 0 }])
  expect([...world.store.keys()].sort()).toEqual(['crab/turns', 'sessions/S1', 'sessions/S2'])
  world.store.set('sessions/S5', beat({ project: 'blog', state: 'working', at: 3 * MINUTE }))
  world.store.set('sessions/S2', beat({ state: 'waiting', at: 3 * MINUTE }))
  await clock.advance(3 * MINUTE)
  expect(await chatsOf($)).toEqual([
    { id: 'S2', project: 'shop', title: 'Fix checkout', state: 'waiting', minutes: 3 },
    { id: 'S5', project: 'blog', title: 'Fix checkout', state: 'working', minutes: 3 },
  ])
})

test('a session that stopped beating drops off after the stale age', WITH_READER, async ($, on) => {
  const { world, clock } = await setup($, on, { store: { 'sessions/S2': beat() } })
  expect(await chatsOf($)).toHaveLength(1)
  await clock.advance(STALE_MS + READ_MS.idle)
  expect(await chatsOf($)).toEqual([])
  expect(world.store.has('sessions/S2')).toBe(false)
  expect(world.store.has(OWN)).toBe(true)
})

test('session end removes its own key and writes it no more', async ($, on) => {
  const { world, clock } = await setup($, on)
  await $.session.end({ reason: 'prompt_input_exit', sessionId: 'S1', resume: { id: 'S1' } })
  expect(world.store.has(OWN)).toBe(false)
  await clock.advance(2 * HEARTBEAT_MS)
  expect(world.store.has(OWN)).toBe(false)
})

// Built at run time: a literal key-like word in this file would itself be taken for a secret.
const KEY_LIKE = ['tok', 'A1b2C3d4E5f6G7h8J9k0'].join('_')

test('a title is the first line, key-like words masked, cut to its length', () => {
  expect(titleOf(`  \n  Use ${KEY_LIKE} for the call`)).toBe('Use ••• for the call')
  expect(titleOf('a'.repeat(60))).toHaveLength(TITLE_MAX)
  expect(titleOf('')).toBe('')
})

test('a heartbeat is read only in its own shape', () => {
  expect(isHeartbeat(beat())).toBe(true)
  expect(isHeartbeat({ ...beat(), state: 'busy' })).toBe(false)
  expect(isHeartbeat({ ...beat(), at: 'now' })).toBe(false)
  expect(isHeartbeat(null)).toBe(false)
})

test('waiting chats come first, the longest wait on top; the own key and other keys are skipped', () => {
  const now = 10 * MINUTE
  const found = scanOf([
    ['sessions/A', beat({ state: 'idle', since: 0, at: now })],
    ['sessions/B', beat({ state: 'waiting', since: 8 * MINUTE, at: now })],
    ['sessions/C', beat({ state: 'waiting', since: 2 * MINUTE, at: now })],
    ['sessions/ME', beat({ state: 'waiting', at: now })],
    ['crab/turns', 3],
  ], 'sessions/ME', now)
  expect(found.chats.map(chat => `${chat.id}:${chat.minutes}`)).toEqual(['C:8', 'B:2', 'A:10'])
  expect(found.gone).toEqual([])
})

test('a running agent reaches the heartbeat within a quick look, and leaves it when it ends', async ($, on) => {
  const { world, clock } = await setup($, on)
  const { agentId } = await spawn($, 'Write the board lines')
  await clock.advance(SCAN_MS)
  const agents = (world.store.get(OWN) as { agents: { title: string; startedAt: number }[] }).agents
  expect(agents.map(a => a.title)).toEqual(['Write the board lines'])
  await finish($, agentId)
  await clock.advance(SCAN_MS)
  expect((world.store.get(OWN) as { agents?: unknown }).agents).toBeUndefined()
})

// Stands for plan-steps: only an owner writes its value.
const PLAN = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'plan-set' }, async ($: any, e: any) => {
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, JSON.parse(e.args))
      return {}
    })
  },
}

test('the plan rides on the next beat that goes out, and never adds a write of its own', { plugins: [PLAN] }, async ($, on) => {
  const { world, clock } = await setup($, on)
  await $.command.run({ command: 'plan-set', args: JSON.stringify([{ subject: 'Read', status: 'completed' }, { subject: 'Draw the village', status: 'in_progress' }, { subject: 'Ship', status: 'pending' }]) } as never)
  await clock.advance(SCAN_MS)
  expect((world.store.get(OWN) as { plan?: unknown }).plan).toBeUndefined()
  await clock.advance(IDLE_BEAT_MS - SCAN_MS)
  expect((world.store.get(OWN) as { plan?: unknown }).plan).toEqual({ done: 1, total: 3, at: 2, step: 'Draw the village' })
})

test("a plan is said as steps done, all, and the step it stands at, its name masked like a title", () => {
  expect(sharedPlanOf(undefined)).toBeUndefined()
  expect(sharedPlanOf([])).toBeUndefined()
  expect(sharedPlanOf([{ subject: 'A', status: 'completed' }, { subject: 'B', status: 'pending' }])).toEqual({ done: 1, total: 2, at: 2, step: 'B' })
  expect(sharedPlanOf([{ subject: 'A', status: 'completed' }, { subject: 'B', status: 'completed' }])).toEqual({ done: 2, total: 2, at: 2, step: 'B' })
  expect(sharedPlanOf([{ subject: `Use ${KEY_LIKE}`, status: 'in_progress' }, { title: 'not a step' }])?.step).toBe('Use •••')
})

test("another chat's plan is read back; an old beat without one and a malformed one keep the chat, plan left out", () => {
  const plan = { done: 2, total: 5, at: 3, step: 'Tests' }
  const found = scanOf([
    ['sessions/A', beat({ plan })],
    ['sessions/B', beat()],
    ['sessions/C', beat({ plan: { done: 9, total: 2, at: 1, step: 'x' } })],
    ['sessions/D', beat({ plan: 'soon' })],
  ], OWN, 0)
  expect(found.chats.map(chat => [chat.id, chat.plan])).toEqual([['A', plan], ['B', undefined], ['C', undefined], ['D', undefined]])
  expect(found.gone).toEqual([])
})

test('another session\'s new agent is read within a quick look while the Agents pane is open, else on the slow beat', WITH_READER, async ($, on) => {
  const { world, clock } = await setup($, on)
  world.store.set('sessions/X', beat({ agents: [{ id: 'a', name: 'Pip', title: 'Lines', startedAt: 0 }] }))
  await clock.advance(SCAN_MS)
  expect(await chatsOf($)).toEqual([])
  world.panes.push({ id: 'savvy-agents' })
  await clock.advance(SCAN_MS)
  expect((await chatsOf($))[0].agents).toEqual([{ id: 'a', name: 'Pip', title: 'Lines', minutes: 0, costUsd: 0 }])
})
