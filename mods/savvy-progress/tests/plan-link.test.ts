import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import type { AgentRun } from '../types'
import { movedOn } from '../hooks/agents'
import { agentLogPath } from '../hooks/about'
import { titleOf as chatTitleOf } from '../hooks/chats'
import { titleOf } from '../hooks/main-run'

const plan = (statuses: string[]) => statuses.map((status, i) => ({ subject: `step ${i + 1}`, status }))
const run = (patch: Partial<AgentRun>): AgentRun => ({
  id: 'r', type: 'general-purpose', description: 'x', model: 'claude-opus-5-5', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0,
  planStep: { subject: 'step 1', at: 1, of: 3 }, ...patch,
})

test('helpers sent out before the plan moved on serve the step under way once their step is ticked off', () => {
  const list = [run({ id: 'a' }), run({ id: 'b', status: 'done' })]
  const moved = movedOn(list, plan(['completed', 'in_progress', 'pending']), 60_000)
  expect(moved[0]?.planStep).toEqual({ subject: 'step 2', at: 2, of: 3 })
  expect(moved[1]?.planStep).toEqual({ subject: 'step 1', at: 1, of: 3 })
})

test('nothing moves while their step is still under way', () => {
  const list = [run({ id: 'a' })]
  expect(movedOn(list, plan(['in_progress', 'pending', 'pending']), 60_000)).toBe(list)
})

test('a helper launched during its step stays on it when the step is ticked off later', () => {
  const list = [run({ id: 'a', startedAt: 0 })]
  expect(movedOn(list, plan(['completed', 'in_progress', 'pending']), 11 * 60_000)).toBe(list)
})

test('a new plan takes a helper launched just before it, and frees one launched long before from the old step', () => {
  const fresh = [{ subject: 'new 1', status: 'in_progress' }, { subject: 'new 2', status: 'pending' }]
  const early = movedOn([run({ id: 'a' })], fresh, 60_000)
  expect(early[0]?.planStep).toEqual({ subject: 'new 1', at: 1, of: 2 })
  const late = movedOn([run({ id: 'a' }), run({ id: 'b', status: 'done' })], fresh, 4 * 60 * 60_000)
  expect(late[0]?.planStep).toBeUndefined()
  // One that ended keeps the step it worked for.
  expect(late[1]?.planStep).toEqual({ subject: 'step 1', at: 1, of: 3 })
})

test('a kept step is renumbered where the shrunk or reordered plan now holds it', () => {
  const list = [run({ id: 'a', planStep: { subject: 'fix tests', at: 2, of: 7 } })]
  const shrunk = [{ subject: 'a', status: 'completed' }, { subject: 'b', status: 'completed' }, { subject: 'fix tests', status: 'in_progress' }, { subject: 'd', status: 'pending' }]
  expect(movedOn(list, shrunk, 60 * 60_000)[0]?.planStep).toEqual({ subject: 'fix tests', at: 3, of: 4 })
})

test('a helper sent just before a new plan shows no step until a step of the new plan is under way', () => {
  const waiting = [{ subject: 'new 1', status: 'pending' }, { subject: 'new 2', status: 'pending' }]
  const held = movedOn([run({ id: 'a' })], waiting, 60_000)
  // Its old "step 1 of 3" beside a plan of two would be wrong: shown as none, held to be re-homed.
  expect(held[0]?.planStep).toBeUndefined()
  expect(held[0]?.heldStep).toEqual({ subject: 'step 1', at: 1, of: 3 })
  expect(movedOn(held, waiting, 65_000)).toBe(held)
  const started = movedOn(held, [{ subject: 'new 1', status: 'in_progress' }, waiting[1]], 70_000)
  expect(started[0]?.planStep).toEqual({ subject: 'new 1', at: 1, of: 2 })
  expect(started[0]?.heldStep).toBeUndefined()
  // Past the grace time a held step is let go.
  expect(movedOn(held, waiting, 4 * 60_000)[0]?.heldStep).toBeUndefined()
})

test('a cleared plan frees every running helper from its step', () => {
  const list = [run({ id: 'a' }), run({ id: 'b', startedAt: -60 * 60_000 }), run({ id: 'c', status: 'done' })]
  const cleared = movedOn(list, [], 60_000)
  expect(cleared.map(one => one.planStep)).toEqual([undefined, undefined, { subject: 'step 1', at: 1, of: 3 }])
})

test("a helper's record is found beside the session's own transcript", () => {
  expect(agentLogPath('/h/.claude/projects/-p/abc.jsonl', 'a1')).toBe('/h/.claude/projects/-p/abc/subagents/agent-a1.jsonl')
  expect(agentLogPath('', 'a1')).toBe('')
  expect(agentLogPath('/h/abc.jsonl', undefined)).toBe('')
})

test("a message from another session is titled by its words, not by the tag it arrives in", () => {
  expect(titleOf('<cross-session-message from="x">\nBir deneme işi, yalnızca okuma\n</cross-session-message>')).toBe('Bir deneme işi, yalnızca okuma')
  expect(titleOf('<cross-session-message from="x">Kısa iş</cross-session-message>')).toBe('Kısa iş')
  expect(titleOf('Plain request')).toBe('Plain request')
  // A chat started from another chat is named by its task, not by the app's heading over the background.
  const handed = 'Background (from the session that started this one):\nThe owner asked for a check.\nSecond line.\n\nTask:\nSalt okunur bir görünüm denemesi.\nSırayla şunları yap:'
  expect(titleOf(handed)).toBe('Salt okunur bir görünüm denemesi.')
  expect(chatTitleOf(handed)).toBe('Salt okunur bir görünüm denemesi.')
  expect(titleOf('Background (from the session that started this one): is what I typed')).toBe('Background (from the session that started this one): is what I typed')
  expect(titleOf('/agents-info')).toBe('')
})

test("a note the app wraps around the prompt never becomes the title", () => {
  const note = '<system-reminder>\nThe user started this session without choosing a project folder, so your work goes here.\n</system-reminder>'
  expect(titleOf(`${note}\nModz'u düzelt`)).toBe("Modz'u düzelt")
  expect(titleOf(`Modz'u düzelt\n${note}`)).toBe("Modz'u düzelt")
  expect(titleOf(note)).toBe('')
})
