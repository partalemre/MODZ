import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { BUILTIN_TYPES, blankDraft, chosenOf, describe, mergeTypes, offered, parseAgentFile, sourceWord } from '../hooks/agent-types'
import { ALL_STRINGS, setLang, t } from '../hooks/i18n'
import { reconcile } from '../hooks/roster'
import type { AgentRun } from '../types'

// These words are the Turkish ones (MODZ_LANG=tr).
setLang('tr')

// The agent-type catalogue, the roster's edge cases, the languages and the panel's drawings.

const info = (id: string, status: string, patch: Record<string, unknown> = {}) => ({ id, type: 'general-purpose', description: 'Work', status, ...patch }) as any

const run = (id: string, patch: Partial<AgentRun> = {}): AgentRun => ({
  id, agentId: id, type: 'general-purpose', description: 'Work', model: 'm', status: 'running', startedAt: 1,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, ...patch,
})

test('an agent file gives its name and description; one with no name or no front matter gives none', () => {
  expect(parseAgentFile('---\nname: reviewer\ndescription: "Reviews diffs"\n---\nbody', 'project')).toEqual({ name: 'reviewer', description: 'Reviews diffs', source: 'project' })
  expect(parseAgentFile('---\ndescription: x\n---\n', 'user')).toBeNull()
  expect(parseAgentFile('name: loose\n', 'user')).toBeNull()
})

test('types merge once by name, the first source kept; nothing new keeps the same list', () => {
  const found = [{ name: 'Explore', description: 'again', source: 'plugin' }, { name: 'reviewer', description: 'a', source: 'project' }, { name: 'reviewer', description: 'b', source: 'user' }]
  const merged = mergeTypes(BUILTIN_TYPES, found)
  expect(merged.map(type => `${type.name}:${type.source}`)).toEqual(['general-purpose:built-in', 'Explore:built-in', 'Plan:built-in', 'reviewer:project'])
  expect(mergeTypes(merged, found)).toBe(merged)
})

test('the form picks the chosen type or the first; an offer keeps its first line; words are local', () => {
  expect(chosenOf(BUILTIN_TYPES, { ...blankDraft(), type: 'Plan' })?.name).toBe('Plan')
  expect(chosenOf(BUILTIN_TYPES, { ...blankDraft(), type: 'gone' })?.name).toBe('general-purpose')
  expect(offered({ agent: 'x', description: 'One line\nmore', source: 'plugin' }).description).toBe('One line')
  expect(describe(BUILTIN_TYPES[1]!)).toBe('Kodu hızlıca tarar, hiçbir şeyi değiştirmez')
  expect(describe({ name: 'mine', description: '', source: 'user' })).toBe('Açıklama yok.')
  expect(sourceWord('plugin')).toBe('eklenti')
  expect(sourceWord('policySettings')).toBe('policySettings')
})

test('roster: a waiting or idle agent counts as alive; failed and completed close as such', () => {
  const added = reconcile([], [info('a1', 'pending'), info('a2', 'idle'), info('a3', 'waiting')], 4)
  expect(added.map(a => `${a.id}:${a.status}:${a.look}`)).toEqual(['a1:running:0', 'a2:running:1', 'a3:running:2'])
  const closed = reconcile([run('a1'), run('a2')], [info('a1', 'failed'), info('a2', 'completed')], 9000)
  expect(closed.map(a => `${a.status}:${a.endReason ?? ''}:${a.endedAt}`)).toEqual(['failed::1', 'done::1'])
})

test('roster: an ended run is left as it ended; another type with the same words is not adopted', () => {
  const ended = [run('a1', { status: 'done', endedAt: 3 })]
  expect(reconcile(ended, [info('a1', 'killed')], 9000)[0]).toMatchObject({ status: 'done', endedAt: 3 })
  const waiting = [run('task-1', { agentId: undefined, type: 'Explore' })]
  const next = reconcile(waiting, [info('a7', 'running')], 2)
  expect(next.map(a => a.id)).toEqual(['task-1', 'a7'])
  expect(next[0]?.agentId).toBeUndefined()
})

test('roster: a run known by its own id is matched; the roster never drops a run, the write queue caps the list', () => {
  const byId = reconcile([run('a1', { agentId: undefined })], [info('a1', 'running')], 9000)
  expect(byId).toMatchObject([{ id: 'a1', isListed: true }])
  expect(reconcile(byId, [info('a1', 'running')], 9500)).toBe(byId)
  const full = Array.from({ length: 200 }, (_, i) => run(`r${i}`))
  const next = reconcile(full, [info('new', 'running')], 5)
  expect(next).toHaveLength(201)
  expect(next.at(-1)?.id).toBe('new')
})

test('every language has every word, none empty', () => {
  const keys = Object.keys(ALL_STRINGS.tr).sort()
  for (const [lang, strings] of Object.entries(ALL_STRINGS)) {
    expect(Object.keys(strings).sort()).toEqual(keys)
    for (const [key, value] of Object.entries(strings)) if (typeof value === 'string') expect(`${lang}.${key}:${value.trim() ? 'ok' : 'empty'}`).toBe(`${lang}.${key}:ok`)
  }
})

test('Turkish names take their case by vowel harmony', () => {
  const s = ALL_STRINGS.tr
  expect(['Pip', 'Mako', 'Nori', 'Coral', 'Sol', 'Dune'].map(s.stopWho)).toEqual(["Pip'i durdur", "Mako'yu durdur", "Nori'yi durdur", "Coral'ı durdur", "Sol'u durdur", "Dune'yi durdur"])
  expect(['Pip', 'Mako', 'Nori', 'Coral'].map(name => s.messageTo(name).split(' ')[0])).toEqual(["Pip'e", "Mako'ya", "Nori'ye", "Coral'a"])
  setLang('en')
  expect(t().stopWho('Pip')).toBe('Stop Pip')
  setLang('tr')
})

test('the head says the crew once, each count with its Turkish suffix', () => {
  const s = ALL_STRINGS.tr
  const of = (running: number, done: number, failed: number) => s.crewSay({ total: running + done + failed, running, done, failed })
  expect(of(1, 1, 1)).toBe("3 yardımcı ajandan 1'i çalışıyor, 1'i bitti, 1'i başarısız")
  expect(of(2, 3, 0)).toBe("5 yardımcı ajandan 2'si çalışıyor, 3'ü bitti")
  expect(of(6, 10, 0)).toBe("16 yardımcı ajandan 6'sı çalışıyor, 10'u bitti")
  expect(of(1, 0, 0)).toBe('1 yardımcı ajan çalışıyor')
  expect(of(0, 3, 0)).toBe('3 yardımcı ajanın hepsi bitti')
  expect(ALL_STRINGS.en.crewSay({ total: 3, running: 1, done: 1, failed: 1 })).toBe('Of 3 helper agents, 1 working, 1 done, 1 failed')
  expect(ALL_STRINGS.en.crewSay({ total: 3, running: 1, done: 1, failed: 0, stopped: 1 })).toBe('Of 3 helper agents, 1 working, 1 done, 1 stopped')
  expect(ALL_STRINGS.en.crewSay({ total: 3, running: 0, done: 3, failed: 0 })).toBe('All 3 helper agents done')
})
