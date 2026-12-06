import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { setLang } from '../hooks/i18n'
import { QUIET_MS, attentionOf, roughSpan, stuckOf } from '../hooks/insight'
import { withStates } from '../hooks/crew-state'
import type { AgentRun, ToolEvent } from '../types'

// These words are the Turkish ones (MODZ_LANG=tr).
setLang('tr')

// The silent-agent check, and the attention line's pick, as pure functions. A run is read with its state as the write
// queue stores it at `at` (crew-state.ts): the check never keeps a clock of its own.

const SECOND = 1000
const MINUTE = 60 * SECOND

const run = (id: string, patch: Partial<AgentRun> = {}): AgentRun => ({
  id, agentId: id, type: 'general-purpose', description: `Work ${id}`, model: 'm', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, look: Number(id.slice(1)) - 1, ...patch,
})

const call = (tool: string, at: number, endAt?: number): ToolEvent => ({ tool, target: '', at, endAt })

const asOf = (list: AgentRun[], at: number): AgentRun[] => withStates(list, at)
const one = (a: AgentRun, at: number): AgentRun => asOf([a], at)[0]!

test('a running agent unheard for two minutes is silent, said as what is known; a minute and a half is fine', () => {
  const a = run('a1', { heardAt: 10 * SECOND })
  const later = 10 * SECOND + QUIET_MS + 40 * SECOND
  expect(stuckOf(one(a, 10 * SECOND + QUIET_MS - SECOND), later)).toBeNull()
  expect(stuckOf(one(a, later), later)).toMatchObject({ reason: "2 dk'dır ses yok", since: 10 * SECOND })
  // Never heard from: its start counts.
  expect(stuckOf(one(run('a2'), QUIET_MS), QUIET_MS)?.reason).toBe("2 dk'dır ses yok")
})

test('an open call is work however long it runs: forty minutes of tests is never silent', () => {
  const open = run('a1', { history: [call('Read', 0, SECOND), call('Bash', MINUTE)] })
  expect(stuckOf(one(open, MINUTE + 40 * MINUTE), MINUTE + 40 * MINUTE)).toBeNull()
})

test('an agent that ended is never stuck', () => {
  expect(stuckOf(one(run('a1', { status: 'done', endedAt: SECOND }), 30 * MINUTE), 30 * MINUTE)).toBeNull()
  expect(stuckOf(one(run('a1', { status: 'failed', endedAt: SECOND }), 30 * MINUTE), 30 * MINUTE)).toBeNull()
})

test('the attention line picks the longest stuck, then the latest fresh failure, never a stop', () => {
  const at = 20 * MINUTE
  const quiet = asOf([run('a1', { heardAt: 15 * MINUTE }), run('a2', { heardAt: 12 * MINUTE }), run('a3', { heardAt: at })], at)
  expect(attentionOf(quiet, at)).toMatchObject({ agentId: 'a2', name: 'Mako', reason: "8 dk'dır ses yok", role: 'warn', title: 'Work a2' })
  const ended = [
    run('a1', { status: 'failed', endReason: 'error', endedAt: at - 12 * MINUTE }),
    run('a2', { status: 'failed', endReason: 'aborted', endedAt: at - MINUTE }),
    run('a3', { status: 'failed', endReason: 'error', endedAt: at - 2 * MINUTE }),
    run('a4', { status: 'done', endedAt: at }),
  ]
  expect(attentionOf(ended, at)).toMatchObject({ agentId: 'a3', reason: 'başarısız', role: 'danger' })
  expect(attentionOf(ended.slice(0, 2), at)).toBeNull()
})

test('a rough span reads seconds, minutes, then hours', () => {
  expect(roughSpan(40 * SECOND)).toBe('40 sn')
  expect(roughSpan(3 * MINUTE + 59 * SECOND)).toBe('3 dk')
  expect(roughSpan(125 * MINUTE)).toBe('2 sa')
})

test('a model request in flight is work, never silence, however long it streams', () => {
  const streaming = run('a1', { heardAt: 0, stepAt: MINUTE })
  expect(stuckOf(one(streaming, MINUTE + 30 * MINUTE), MINUTE + 30 * MINUTE)).toBeNull()
})
