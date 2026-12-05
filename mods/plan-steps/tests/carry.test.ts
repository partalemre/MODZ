import { expect, test } from 'claude-code/testing'

import { ALL_DONE, carried, clear, compact, exit, HOUR, hub, kept, MIN, modz, seen, START, todos, UNDER_WAY, world } from './world'
import type { Status } from './world'

test('an open plan is kept per session with its project and steps, and dropped once every step is done', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(UNDER_WAY)
  expect(kept()).toEqual({
    title: 'task list',
    steps: [{ title: 'Write the types', status: 'completed' }, { title: 'Draw the band', status: 'in_progress' }, { title: 'Write the README', status: 'pending' }],
    at: START,
    root: '/w',
  })

  await seen.clock.advance(5 * MIN)
  await $.tool.call(UNDER_WAY)
  expect(kept().at).toBe(START)

  await $.tool.call(ALL_DONE)
  expect(kept()).toBeUndefined()
})

test('after a compaction the system prompt carries the open steps in one short session section, the same each time', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(UNDER_WAY)
  expect(await carried($)).toBeUndefined()

  await compact($)
  const section = await carried($)
  expect(section.scope).toBe('session')
  expect(section.text).toContain('compacted')
  expect(section.text).toContain('1 of 3 steps done')
  expect(section.text).toContain('- Draw the band (in progress)\n- Write the README')
  expect(section.text).not.toContain('- Write the types')
  expect(section.text.length).toBeLessThanOrEqual(600)

  await seen.clock.advance(MIN)
  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'completed'], ['Write the README', 'in_progress']]))
  expect((await carried($)).text).toBe(section.text)

  await $.tool.call(ALL_DONE)
  expect(await carried($)).toBeUndefined()
})

test('a compaction of a finished plan, or of none, adds nothing', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await compact($)
  expect(await carried($)).toBeUndefined()
  await $.tool.call(ALL_DONE)
  await compact($)
  expect(await carried($)).toBeUndefined()
})

test('a long plan fits the section: as many open steps as fit, then how many more', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  const long = Array.from({ length: 30 }, (_, k): [string, Status] => [`Step number ${k + 1} with a fairly long title to fill the room`, k === 0 ? 'in_progress' : 'pending'])
  await $.tool.call(todos(long))
  await compact($)
  const { text } = await carried($)
  expect(text.length).toBeLessThanOrEqual(600)
  expect(text).toMatch(/- and \d+ more/)
})

test('a /clear brings the open plan back: the task list, the hub line and the section', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(UNDER_WAY)
  await clear($)
  expect(await hub($)).toBe('1 of 3 steps')
  expect((await carried($)).text).toContain('cleared')
})

test('a /clear keeps how far a plan with its own document had got', { plugins: [modz] }, async ($: any, on: any) => {
  on('fs.read', () => ({ value: '# Plan\n### Task 1: Write the types\n### Task 2: Draw the band\n### Task 3: Write the README\n' }))
  await world($, on)
  await $.tool.call({ tool: 'Read', file_path: '/w/docs/plans/p.md' })
  await $.tool.call(UNDER_WAY)
  await clear($)
  expect(kept()?.steps.map((step: any) => step.status)).toEqual(['completed', 'in_progress', 'pending'])
  expect(await hub($)).toBe('1 of 3 steps')
})

test('a helper reading a plan file does not make it this chat\'s plan', { plugins: [modz] }, async ($: any, on: any) => {
  on('fs.read', () => ({ value: '# Plan\n### Task 1: Parse\n### Task 2: Draw\n### Task 3: Ship\n### Task 4: Tell\n' }))
  await world($, on)
  await $.tool.call({ tool: 'Read', file_path: '/w/docs/plans/other.md', agentId: 'helper-1' })
  expect(await hub($)).toBe('')
  expect(kept()).toBeUndefined()

  await $.tool.call({ tool: 'Read', file_path: '/w/docs/plans/other.md' })
  expect(await hub($)).toBe('4 steps · not started')
})

// Reads plan-steps' step tracks back, as another mod would.
const trackReader = {
  name: 'track-reader',
  register(on: any) {
    on('command.run', { command: 'tracks' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'plan-steps', key: 'tracks' })).value ?? {}) }))
  },
}

test('a new list whose step shares a done step\'s title starts that step clean', { plugins: [modz, trackReader] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(todos([['Write the types', 'in_progress'], ['Draw the band', 'pending']]))
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'a', new_string: 'b' })
  await seen.clock.advance(40 * MIN)
  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'completed']]))
  await $.tool.call(todos([['Rename the flag', 'completed'], ['Write the types', 'in_progress'], ['Ship it', 'pending']]))
  const tracks = JSON.parse((await $.command.run({ command: 'tracks', args: '' })).text)
  expect(tracks['write-the-types']).toMatchObject({ startedAt: START + 40 * MIN, files: [] })
})

test('a /clear with the plan finished brings nothing back', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(ALL_DONE)
  await clear($)
  expect(await hub($)).toBe('')
  expect(await carried($)).toBeUndefined()
})

const PARSE_DRAW = (status: Status) => [{ title: 'Parse', status: 'completed' }, { title: 'Draw', status }]
// `isOpenElsewhere`: the session that made the plan still runs, in another chat.
const seeded = (at: number, status: Status = 'pending', isOpenElsewhere = false) => ({
  plans: { old: { title: 'PLAN.md', steps: PARSE_DRAW(status), at, root: '/w', ...(isOpenElsewhere ? {} : { endedAt: at }) } },
})

test('a new session in the project gets the young open plan of a session that ended', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: seeded(START - 2 * HOUR) })
  const { text } = await carried($)
  expect(text).toContain('earlier session')
  expect(text).toContain('Plan: PLAN.md, 1 of 2 steps done')
  expect(await hub($)).toBe('1 of 2 steps · waiting')
  expect(Object.keys(seen.store.plans as object)).toEqual(['s1'])
  expect(kept()).toMatchObject({ at: START - 2 * HOUR, root: '/w' })
  expect(kept().endedAt).toBeUndefined()
})

test('another chat still open in the same project keeps its plan to itself', { plugins: [modz] }, async ($: any, on: any) => {
  // Its plan as the store holds it now, and as it held it before plans had owners (by project alone).
  const live = seeded(START - 2 * HOUR, 'pending', true).plans.old
  await world($, on, { store: { plans: { old: live, '/w': live } } })
  expect(await carried($)).toBeUndefined()
  expect(await hub($)).toBe('')

  await $.tool.call(UNDER_WAY)
  // The other chat moves its plan meanwhile; written under the project alone, as the store once was, too.
  const other = { title: 'PLAN.md', steps: PARSE_DRAW('in_progress'), at: START, root: '/w' }
  const plans = seen.store.plans as Record<string, unknown>
  seen.store.plans = { ...plans, old: other, '/w': other }
  await clear($)
  expect(await hub($)).toBe('1 of 3 steps')
  expect((seen.store.plans as any).old).toEqual(other)
})

test('a plan kept by project alone, before plans had owners, is nobody\'s to take', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: { plans: { '/w': { title: 'PLAN.md', steps: PARSE_DRAW('pending'), at: START - HOUR } } } })
  expect(await carried($)).toBeUndefined()
})

test('a session that ends leaves its open plan for the next one in the project', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(UNDER_WAY)
  expect(kept().endedAt).toBeUndefined()
  await seen.clock.advance(MIN)
  await exit($)
  expect(kept().endedAt).toBe(START + MIN)
})

test('a plan older than a day stays out', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: seeded(START - 25 * HOUR) })
  expect(await carried($)).toBeUndefined()
})

test('a finished kept plan is not brought back', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: seeded(START - HOUR, 'completed') })
  expect(await carried($)).toBeUndefined()
})

test('a resumed conversation already holds its plan, so nothing comes back', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: seeded(START - HOUR), turns: 4 })
  expect(await carried($)).toBeUndefined()
  expect(await hub($)).toBe('')
})

test('a resumed desktop plan rebuilt from the transcript is not said to run until it moves', { plugins: [modz] }, async ($: any, on: any) => {
  const items = [{ content: 'Parse', status: 'completed' }, { content: 'Draw', status: 'in_progress' }]
  const uses = [{ tool: 'mcp__ccd_turn__update_plan', tool_use_id: 'u1', input: { items } }]
  on('session.messages', () => ({ value: [{ role: 'assistant', text: '', toolUses: uses }] }))
  await world($, on, { turns: 4 })
  expect(await hub($)).toBe('1 of 2 steps · waiting')
})

test('another project\'s plan older than a day is pruned when this one is kept', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: { plans: { old: { title: 'PLAN.md', steps: [{ title: 'Parse', status: 'pending' }], at: START - 25 * HOUR, root: '/old' } } } })
  await $.tool.call(UNDER_WAY)
  expect(Object.keys(seen.store.plans as object)).toEqual(['s1'])
})

test('the model\'s first new task replaces a task list brought back from disk', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: seeded(START - HOUR) })
  await $.tool.call({ tool: 'TaskCreate', subject: 'Something else entirely' })
  expect(await hub($)).toBe('1 step · not started')
})
