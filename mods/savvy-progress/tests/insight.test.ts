import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { setLang } from '../hooks/i18n'
import { LONG_TOOL_MS, QUIET_MS, attentionOf, roughSpan, stuckOf } from '../hooks/insight'
import type { AgentRun, ToolEvent } from '../types'

// These words are the Turkish ones (MODZ_LANG=tr).
setLang('tr')

// The quiet-agent check, and the attention line's pick, as pure functions.

const SECOND = 1000
const MINUTE = 60 * SECOND

const run = (id: string, patch: Partial<AgentRun> = {}): AgentRun => ({
  id, agentId: id, type: 'general-purpose', description: `Work ${id}`, model: 'm', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, look: Number(id.slice(1)) - 1, ...patch,
})

const call = (tool: string, at: number, endAt?: number): ToolEvent => ({ tool, target: '', at, endAt })

test('a running agent unheard for two minutes is quiet; a minute and a half is fine', () => {
  const a = run('a1', { heardAt: 10 * SECOND })
  expect(stuckOf(a, 10 * SECOND + QUIET_MS - SECOND)).toBeNull()
  expect(stuckOf(a, 10 * SECOND + QUIET_MS + 40 * SECOND)).toMatchObject({ reason: 'sessiz 2 dk', since: 10 * SECOND })
  // Never heard from: its start counts.
  expect(stuckOf(run('a2'), QUIET_MS)?.reason).toBe('sessiz 2 dk')
})

test('one call open fifteen minutes is worth a look; a shorter open call is not quiet', () => {
  const open = run('a1', { history: [call('Read', 0, SECOND), call('Bash', MINUTE)] })
  expect(stuckOf(open, MINUTE + 5 * MINUTE)).toBeNull()
  expect(stuckOf(open, MINUTE + LONG_TOOL_MS)?.reason).toBe('tek adım 15 dk sürüyor')
})

test('an agent that ended is never stuck', () => {
  expect(stuckOf(run('a1', { status: 'done', endedAt: SECOND }), 30 * MINUTE)).toBeNull()
  expect(stuckOf(run('a1', { status: 'failed', endedAt: SECOND }), 30 * MINUTE)).toBeNull()
})

test('the attention line picks the longest stuck, then the latest fresh failure, never a stop', () => {
  const at = 20 * MINUTE
  const quiet = [run('a1', { heardAt: 15 * MINUTE }), run('a2', { heardAt: 12 * MINUTE }), run('a3', { heardAt: at })]
  expect(attentionOf(quiet, at)).toMatchObject({ agentId: 'a2', name: 'Mako', reason: 'sessiz 8 dk', role: 'warn', title: 'Work a2' })
  const ended = [
    run('a1', { status: 'failed', endReason: 'error', endedAt: at - 12 * MINUTE }),
    run('a2', { status: 'failed', endReason: 'aborted', endedAt: at - MINUTE }),
    run('a3', { status: 'failed', endReason: 'error', endedAt: at - 2 * MINUTE }),
    run('a4', { status: 'done', endedAt: at }),
  ]
  expect(attentionOf(ended, at)).toMatchObject({ agentId: 'a3', reason: 'hata verdi', role: 'danger' })
  expect(attentionOf(ended.slice(0, 2), at)).toBeNull()
})

test('a rough span reads seconds, minutes, then hours', () => {
  expect(roughSpan(40 * SECOND)).toBe('40 sn')
  expect(roughSpan(3 * MINUTE + 59 * SECOND)).toBe('3 dk')
  expect(roughSpan(125 * MINUTE)).toBe('2 sa')
})

test('a model request still streaming is not quiet, until it has run as long as a long tool call', () => {
  const streaming = run('a1', { heardAt: 0, stepAt: MINUTE })
  expect(stuckOf(streaming, MINUTE + 5 * MINUTE)).toBeNull()
  expect(stuckOf(streaming, MINUTE + LONG_TOOL_MS)).toMatchObject({ reason: 'sessiz 15 dk', since: MINUTE })
})
