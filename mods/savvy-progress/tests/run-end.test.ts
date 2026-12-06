import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { addRun, endRun, heard } from '../hooks/agents'
import { MISS_POLLS, kindOf, withStates } from '../hooks/crew-state'
import { setLang } from '../hooks/i18n'
import { MAIN_ID } from '../hooks/main-run'
import { agentCard } from '../hooks/row-crab'
import { reconcile } from '../hooks/roster'
import type { AgentRun } from '../types'

// Two helpers of one long session ("Nori", "Rio", 2026-12-05) stood as at work for 15 hours. Each answered and ended its
// turn with background work of its own still open: the engine's roster went on calling it `waiting`, the roster fold
// reopened it every beat, and once the engine dropped it nothing closed it. The times below are the transcript's.
// Now: answered and still held by the engine, it is `waiting` (on its own background work); dropped, it is `done`
// (its answer told how it ended). Never `working`.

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

// Each beat as the write queue folds it: the roster's word, then every state brought up to the clock.
const beat = (list: AgentRun[], roster: any[], when: number): AgentRun[] => withStates(reconcile(list, roster, when), when)

test('replay: a helper that answered with its own background work open waits, then is done once the engine drops it', () => {
  const answered = at('2026-12-05T18:44:07.743Z')
  let list = withStates(noriAnswered(), answered)
  expect(kindOf(list[0]!)).toBe('done')
  list = beat(list, [listed(NORI, 'waiting')], answered + 2500)
  expect(list[0]?.crew).toEqual({ kind: 'waiting', since: answered, waitsOn: 'own' })
  // Ten minutes on, still listed as waiting: still waiting, and the same list (nothing redrawn).
  expect(beat(list, [listed(NORI, 'waiting')], answered + 10 * 60_000)).toBe(list)
  // Fifteen hours later, still listed as waiting with nothing of its own heard: the hold is bounded (HELD_MAX_MS), done.
  const later = at('2026-12-06T10:01:14Z')
  expect(beat(list, [listed(NORI, 'waiting')], later)[0]?.crew).toEqual({ kind: 'done', since: answered })
  for (let n = 1; n <= MISS_POLLS; n++) list = beat(list, [], later + n * 1000)
  expect(list[0]).toMatchObject({ status: 'done', endedAt: answered, crew: { kind: 'done', since: answered } })
})

test('replay: the pair as an older build stored them (answered, reopened as running) wait, then end; never working', () => {
  const answered = at('2026-12-05T18:44:07.743Z')
  // The old roster fold reopened them: running again, the answer their conversation's last turn.
  const stale = noriAnswered().map(a => ({ ...a, status: 'running' as const, endedAt: undefined, answeredAt: undefined }))
  const later = answered + 10 * 60_000
  let list = beat(stale, [listed(NORI, 'waiting')], later)
  expect(kindOf(list[0]!)).toBe('waiting')
  // Fifteen hours on, still listed as waiting with nothing heard: the hold is bounded, done, never waiting for good.
  expect(kindOf(beat(list, [listed(NORI, 'waiting')], answered + 15 * HOUR)[0]!)).toBe('done')
  for (let n = 1; n <= MISS_POLLS; n++) {
    list = beat(list, [], later + n * 1000)
    expect(kindOf(list[0]!)).not.toBe('working')
  }
  expect(kindOf(list[0]!)).toBe('done')
})

test('a run that never answered and that the engine dropped is ended with no end seen, at its last word', () => {
  const heardAt = at('2026-12-05T20:00:54.795Z')
  const run = { ...noriAnswered()[0]!, status: 'running' as const, endedAt: undefined, answeredAt: undefined, answer: undefined, thread: undefined, heardAt }
  let list = beat([run], [listed(NORI, 'running')], heardAt + 5000)
  for (let n = 1; n <= MISS_POLLS; n++) list = beat(list, [], heardAt + 5000 + n * 1000)
  expect(list[0]).toMatchObject({ status: 'ended', endedAt: heardAt, crew: { kind: 'ended' } })
})

test('a run the roster never listed is kept while it is heard from; the main loop is never the roster`s', () => {
  const spawned = addRun([], { id: 'a1', agentId: 'a1', type: 'general-purpose', description: 'Work', model: 'm', at: 1000 })
  expect(reconcile(spawned, [], 1000 + 60_000)).toBe(spawned)
  const main = addRun([], { id: MAIN_ID, agentId: MAIN_ID, type: 'main', description: 'Ask', model: 'm', at: 1000 }).map(a => ({ ...a, isMain: true }))
  expect(reconcile(main, [], 1000 + 20 * HOUR)).toBe(main)
})

test('the card of a helper silent for long has no live line and a still crab; a heard one is live', () => {
  setLang('tr')
  const run = { ...noriAnswered()[0]!, status: 'running' as const, endedAt: undefined, answeredAt: undefined, answer: undefined, thread: undefined, lastKind: 'other' as const }
  const heardAt = run.heardAt ?? 0
  const silent = agentCard(withStates([run], heardAt + 13 * HOUR)[0]!, { at: heardAt + 13 * HOUR })
  expect(silent.lines.map(line => `${line.state}:${line.text}`)).toEqual(["quiet:13 sa'tir ses yok"])
  expect(silent.crab.alt).toContain("13 sa'tir ses yok")
  expect(silent.crab.source).not.toContain('class="once mv-')
  const live = agentCard(withStates([run], heardAt + 30_000)[0]!, { at: heardAt + 30_000 })
  expect(live.lines.map(line => line.state)).toEqual(['live'])
  expect(live.crab.source).toContain('class="once mv-other"')
})
