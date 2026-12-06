import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { addRun, endRun, heard } from '../hooks/agents'
import { lookOf } from '../hooks/identity'
import { joinJob, jobAgents, sealJob } from '../hooks/job'
import { crewOf } from '../hooks/main-run'
import { crewCountOf } from '../hooks/pane-data'
import { reconcile } from '../hooks/roster'
import type { AgentRun, Job } from '../types'
import { SESSION } from './session-eea3'

// The owner's session of 2026-12-06 replayed through the same updates the hooks make, beat by beat. Moments are local
// time (UTC+3): 12:50 before the morning's helpers, 13:17 with ten at work, 13:27 after six were stopped and one resumed.

type World = { list: AgentRun[]; roster: Map<string, string>; job: Job | null }

const BEAT_MS = 1000
const ms = (iso: string): number => Date.parse(iso)

function step(world: World, e: (typeof SESSION)[number]): void {
  const at = ms(e.at)
  if (e.kind === 'prompt') world.job = sealJob(world.job, world.list)
  if (e.kind === 'spawn' && e.id) {
    world.list = addRun(world.list, { id: e.id, agentId: e.id, toolUseId: e.toolUseId, parentId: e.parentId, type: 'general-purpose', description: e.description ?? '', model: 'claude-opus-5-5', at })
    world.list = world.list.map(a => (a.id === e.id ? heard(a, at) : a))
    world.roster.set(e.id, 'running')
    if (!e.parentId) world.job = joinJob(world.job, e.id, at)
  }
  if (e.kind === 'end' && e.id) {
    world.list = world.list.map(a => (a.id === e.id ? endRun(heard(a, at), { reason: e.reason ?? 'answer', at }) : a))
    world.roster.set(e.id, e.roster ?? 'completed')
  }
}

const rosterOf = (world: World) => [...world.roster].map(([id, status]) => ({ id, status, type: 'general-purpose', description: '' }) as any)

// Each event, then a beat a second later, as the one-second roster fold does.
function replayTo(until: string): World {
  const world: World = { list: [], roster: new Map(), job: null }
  for (const e of SESSION.filter(one => one.at <= until)) {
    step(world, e)
    world.list = reconcile(world.list, rosterOf(world), ms(e.at) + BEAT_MS)
  }
  world.list = reconcile(world.list, rosterOf(world), ms(until))

  return world
}

const counts = (world: World) => crewCountOf(crewOf(world.list))

test('replay 12:50: nobody works; last night`s two helpers that answered are done', () => {
  const world = replayTo('2026-12-06T09:50:00Z')
  expect(counts(world)).toEqual({ total: 41, running: 0, done: 41, failed: 0, stopped: 0 })
})

test('replay 13:17: the ten helpers started this morning work, and one of their own helpers', () => {
  const world = replayTo('2026-12-06T10:17:00Z')
  const top = crewOf(world.list).filter(a => a.parentId === undefined && a.status === 'running')
  expect(top).toHaveLength(10)
  expect(counts(world)).toEqual({ total: 53, running: 11, done: 42, failed: 0, stopped: 0 })
})

test('replay 13:27: four work, six stopped; the totals add up and never drop; this request counts its own ten', () => {
  const world = replayTo('2026-12-06T10:27:00Z')
  const c = counts(world)
  expect(c).toEqual({ total: 53, running: 4, done: 43, failed: 0, stopped: 6 })
  expect(c.running + c.done + c.failed + (c.stopped ?? 0)).toBe(c.total)
  expect(crewCountOf(jobAgents({ agents: world.list, job: world.job, flow: null, tasks: [] }))).toEqual({ total: 10, running: 4, done: 0, failed: 0, stopped: 6 })
})

test('replay: a helper`s name is its own among the session`s helpers, and a resumed one keeps it with its round', () => {
  const before = replayTo('2026-12-06T10:24:00Z').list.find(a => a.id === 'a0156166104d44a31')
  const world = replayTo('2026-12-06T10:27:00Z')
  const names = crewOf(world.list).map(a => lookOf(a).name)
  expect(new Set(names).size).toBe(names.length)
  const resumed = world.list.find(a => a.id === 'a0156166104d44a31')
  expect(resumed && lookOf(resumed).name).toBe(before && lookOf(before).name)
  expect(resumed?.round).toBe(2)
})

test('replay: the total never drops from one event to the next', () => {
  const world: World = { list: [], roster: new Map(), job: null }
  let total = 0
  for (const e of SESSION) {
    step(world, e)
    world.list = reconcile(world.list, rosterOf(world), ms(e.at) + BEAT_MS)
    const now = crewOf(world.list).length
    expect(now).toBeGreaterThanOrEqual(total)
    total = now
  }
})
