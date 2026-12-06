import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { addRun, endRun, heard, isLive, silenceOf } from '../hooks/agents'
import { setLang } from '../hooks/i18n'
import { MAIN_ID } from '../hooks/main-run'
import { agentCard } from '../hooks/row-crab'
import { reconcile } from '../hooks/roster'
import type { AgentRun } from '../types'

// Two helpers of one long session ("Nori", "Rio", 2026-12-05) stood as at work for 15 hours. Each answered and ended its
// turn with background work of its own still open: the engine's roster went on calling it `waiting`, the roster fold
// reopened it every beat, and once the engine dropped it nothing closed it. The times below are the transcript's.

const at = (iso: string): number => Date.parse(iso)
const HOUR = 3_600_000
const NORI = 'a34d5e4ad061d2ac6'
const listed = (id: string, status: string) => ({ id, type: 'general-purpose', description: 'Denetim: hub, plan, projeler', status }) as any

function noriAnswered(): AgentRun[] {
  const spawned = addRun([], { id: NORI, agentId: NORI, toolUseId: 'toolu_014hG9Xd2vJXeUyUHZNUxs7e', type: 'general-purpose', description: 'Denetim: hub, plan, projeler', model: 'claude-opus-5-5', at: at('2026-12-05T17:39:45.048Z') })
  const answered = at('2026-12-05T18:44:07.743Z')
  // The roster listed it while it worked.
  const working = reconcile(spawned, [listed(NORI, 'running')], at('2026-12-05T18:00:00Z'))
  return working.map(a => endRun(heard(a, answered), { reason: 'answer', at: answered, answer: 'Üç modda 20 hatayı düzelttim.' }))
}

test('replay: a helper that answered with background work left open stays done while the roster says it waits', () => {
  const done = noriAnswered()
  const beat = reconcile(done, [listed(NORI, 'waiting')], at('2026-12-05T18:44:08.900Z'))
  expect(beat[0]).toMatchObject({ status: 'done' })
  // Fifteen hours of beats later, waiting still or dropped: still done, and the same list (nothing redrawn).
  const later = at('2026-12-06T10:01:14Z')
  expect(reconcile(beat, [listed(NORI, 'waiting')], later)).toBe(beat)
  expect(reconcile(beat, [], later)).toBe(beat)
})

test('replay: a run whose end was never heard is ended once the engine drops it, at the last time it was heard', () => {
  const answered = at('2026-12-05T18:44:07.743Z')
  const stuck = noriAnswered().map(a => ({ ...a, status: 'running' as const, endedAt: undefined }))
  const next = reconcile(stuck, [], answered + 15 * HOUR)
  expect(next[0]).toMatchObject({ status: 'done', endedAt: answered })
  expect(reconcile(next, [], answered + 16 * HOUR)).toBe(next)
})

test('a running run the roster calls waiting and that has said nothing for long ends; one heard just now runs on', () => {
  const heardAt = at('2026-12-05T20:00:54.795Z')
  const run = { ...noriAnswered()[0]!, status: 'running' as const, endedAt: undefined, heardAt }
  expect(reconcile([run], [listed(NORI, 'waiting')], heardAt + 13 * HOUR)[0]).toMatchObject({ status: 'done', endedAt: heardAt })
  const list = [run]
  expect(reconcile(list, [listed(NORI, 'waiting')], heardAt + 1000)).toBe(list)
})

test('a run the roster never listed is kept while it is heard from; the main loop is never the roster`s', () => {
  const spawned = addRun([], { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', at: 1000 })
  expect(reconcile(spawned, [], 1000 + 60_000)).toBe(spawned)
  const main = addRun([], { id: MAIN_ID, agentId: MAIN_ID, type: 'main', description: 'Ask', model: 'm', at: 1000 }).map(a => ({ ...a, isMain: true }))
  expect(reconcile(main, [], 1000 + 20 * HOUR)).toBe(main)
})

test('a running helper silent for long is not live: its silence is measured from when it was last heard', () => {
  const run = { ...noriAnswered()[0]!, status: 'running' as const, endedAt: undefined }
  const heardAt = run.heardAt ?? 0
  expect(isLive(run, heardAt + 30_000)).toBe(true)
  expect(silenceOf(run, heardAt + 30_000)).toBe(0)
  expect(isLive(run, heardAt + 13 * HOUR)).toBe(false)
  expect(silenceOf(run, heardAt + 13 * HOUR)).toBe(13 * HOUR)
  expect(isLive({ ...run, status: 'done' }, heardAt)).toBe(false)
})

test('the card of a helper silent for long has no live line and a still crab; a heard one is live', () => {
  setLang('tr')
  const run = { ...noriAnswered()[0]!, status: 'running' as const, endedAt: undefined, answer: undefined, lastKind: 'other' as const }
  const heardAt = run.heardAt ?? 0
  const silent = agentCard(run, { at: heardAt + 13 * HOUR })
  expect(silent.lines.map(line => `${line.state}:${line.text}`)).toEqual(['quiet:sessiz 13 sa'])
  expect(silent.crab.alt).toContain('sessiz 13 sa')
  expect(silent.crab.source).not.toContain('class="once mv-')
  const live = agentCard(run, { at: heardAt + 30_000 })
  expect(live.lines.map(line => line.state)).toEqual(['live'])
  expect(live.crab.source).toContain('class="once mv-other"')
})
