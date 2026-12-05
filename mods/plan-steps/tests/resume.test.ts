import { expect, test } from 'claude-code/testing'

import { endedPlans, freshPlan, keptPlans, movedPlan, ownPlan, plansOf } from '../hooks/carry'
import { clear, exit, HOUR, hub, kept, MIN, modz, seen, START, todos, UNDER_WAY, world } from './world'

// The whole life of a kept plan across chats of one project: made, closed, resumed, cleared, and read by another.

const PLAN = { source: 'PLAN.md', steps: [{ title: 'Parse', status: 'completed' as const }, { title: 'Draw', status: 'pending' as const }] }
const A = { root: '/w', session: 'A' }
const write = (plans: any, owner: { root: string; session: string }, now: number): Record<string, any> => keptPlans(plans, { owner, plan: PLAN as any, dismissed: null, now })

test('a chat resumed under its own id writes its plan again: it is live, so a new chat leaves it and its /clear finds it', () => {
  let plans = write({}, A, START)
  plans = endedPlans(plans, { session: 'A', now: START + HOUR })
  plans = write(plans, A, START + 2 * HOUR)
  expect(plans.A.endedAt).toBeUndefined()
  expect(plans.A.at).toBe(START)
  expect(freshPlan(plans, { root: '/w', now: START + 2 * HOUR })).toBeNull()
  expect(ownPlan(plans, { session: 'A', now: START + 2 * HOUR })).not.toBeNull()
})

test('a chat resumed under a new id takes its plan over from the ended entry with the same steps', () => {
  let plans = write({}, A, START)
  plans = endedPlans(plans, { session: 'A', now: START + HOUR })
  plans = write(plans, { root: '/w', session: 'N' }, START + 2 * HOUR)
  expect(Object.keys(plans)).toEqual(['N'])
  expect(freshPlan(plans, { root: '/w', now: START + 2 * HOUR })).toBeNull()
})

test('a chat with its own plan never removes the ended plan of another chat with the same steps', () => {
  const B = { root: '/w', session: 'B' }
  let plans = write(write({}, A, START), B, START + MIN)
  plans = endedPlans(plans, { session: 'A', now: START + HOUR })
  plans = write(plans, B, START + 2 * HOUR)
  plans = movedPlan(plans, { from: 'A', to: 'A' })
  expect(ownPlan(plans, { session: 'A', now: START + 2 * HOUR })).not.toBeNull()
})

test('a write never takes the entry of another chat still open, even with the same steps', () => {
  const plans = write(write({}, A, START), { root: '/w', session: 'B' }, START + MIN)
  expect(Object.keys(plans).sort()).toEqual(['A', 'B'])
})

test('a plan stored before plans had owners is read with its project, not lost', () => {
  const plans = plansOf({ '/w': { title: 'PLAN.md', steps: PLAN.steps, at: START } })
  expect(plans['/w']).toEqual({ title: 'PLAN.md', steps: PLAN.steps, at: START, root: '/w' })
  // Its chat may still be open: it is not ended, so no new chat takes it.
  expect(freshPlan(plans, { root: '/w', now: START + MIN })).toBeNull()
})

test('moving a chat onto itself only wakes its plan', () => {
  const plans = movedPlan(endedPlans(write({}, A, START), { session: 'A', now: START + HOUR }), { from: 'A', to: 'A' })
  expect(plans.A).toEqual({ title: 'PLAN.md', steps: PLAN.steps, at: START, root: '/w' })
})

const endedA = (at: number) => ({ plans: { s1: { title: 'PLAN.md', steps: PLAN.steps, at, root: '/w', endedAt: at + MIN } } })

test('a chat started again with --resume under its own id wakes its plan before writing anything', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: endedA(START - HOUR), turns: 4 })
  expect(kept().endedAt).toBeUndefined()
  expect(kept().at).toBe(START - HOUR)
})

test('a chat started again with --resume under a new id takes over its ended twin, rebuilt from the transcript', { plugins: [modz] }, async ($: any, on: any) => {
  const items = [{ content: 'Parse', status: 'completed' }, { content: 'Draw', status: 'in_progress' }]
  on('session.messages', () => ({ value: [{ role: 'assistant', text: '', toolUses: [{ tool: 'mcp__ccd_turn__update_plan', tool_use_id: 'u1', input: { items } }] }] }))
  await world($, on, { store: { plans: { old: endedA(START - HOUR).plans.s1 } }, turns: 4 })
  expect(Object.keys(seen.store.plans as object)).toEqual(['s1'])
  expect(kept().endedAt).toBeUndefined()
})

test('an in-session /resume leaves this chat\'s plan for others and wakes the picked chat\'s own, never mixing the two', { plugins: [modz] }, async ($: any, on: any) => {
  const picked = { title: 'PLAN.md', steps: PLAN.steps, at: START - HOUR, root: '/w', endedAt: START - HOUR }
  // This chat has turns of its own, so it does not take up the picked chat's ended plan at its start.
  await world($, on, { store: { plans: { r1: picked } }, turns: 2 })
  await $.tool.call(UNDER_WAY)
  await seen.clock.advance(MIN)
  await $.session.end({ reason: 'resume', sessionId: 's1', resume: { id: 's1' } })
  const plans = seen.store.plans as Record<string, any>
  expect(plans.s1.endedAt).toBe(START + MIN)
  expect(plans.s1.steps.map((step: any) => step.title)).toEqual(['Write the types', 'Draw the band', 'Write the README'])
  expect(plans.r1).toEqual({ title: 'PLAN.md', steps: PLAN.steps, at: START - HOUR, root: '/w' })
  expect(await hub($)).toBe('')
})

test('a chat from before plans had owners gets its plan back on its /clear', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on, { store: { plans: { '/w': { title: 'PLAN.md', steps: PLAN.steps, at: START - HOUR } } }, turns: 4 })
  await clear($)
  expect(await hub($)).toBe('1 of 2 steps · waiting')
  expect(Object.keys(seen.store.plans as object)).toEqual(['s1-next'])
})

test('closed, then cleared after resuming: the plan survives the whole round', { plugins: [modz] }, async ($: any, on: any) => {
  await world($, on)
  await $.tool.call(UNDER_WAY)
  await exit($)
  expect(kept().endedAt).toBe(START)
  // Resumed under the same id: the same process here, a new session.start with turns in the transcript.
  seen.turns = 3
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  expect(kept().endedAt).toBeUndefined()
  await $.tool.call(todos([['Write the types', 'completed'], ['Draw the band', 'in_progress'], ['Write the README', 'pending']]))
  await clear($)
  expect(await hub($)).toBe('1 of 3 steps')
})
