import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { lookOf } from '../hooks/identity'
import { setLang } from '../hooks/i18n'
import { deriveJob, jobAgents } from '../hooks/job'
import { hubCardOf } from '../hooks/hub'
import { restingCrab } from '../hooks/mood'
import { crewOf } from '../hooks/main-run'
import { crewCountOf, headOf, paneDataOf } from '../hooks/pane-data'
import { HELD_MAX_MS, lastEventOf } from '../hooks/crew-state'
import { closeAll, isExplained, isOver, isTrulyWorking, movedRuns, replay, truthOf } from './replay'
import type { EngineModel, ReplayRow, World } from './replay'
import * as eea3 from './session-eea3'
import * as s8c91 from './session-8c91'
import * as s7d9e from './session-7d9e'

// Real sessions replayed through the hooks' own updates, beat by beat (tests/replay.ts). eea3 is the session whose
// counts were wrong on screen; 8c91 and 7d9e are the review's worst (18 helpers shown done while at work, one helper's
// state changing 23 times). Moments are local time (UTC+3).

setLang('tr')

const at = (iso: string): number => Date.parse(iso)
const upTo = (iso: string): World => replay({ rows: eea3.EVENTS, start: eea3.START, model: 'A', until: at(iso) })

// What each surface says at a moment: the Agents page's first line (the whole chat) and the band's (this request).
function said(iso: string, world: World = upTo(iso)): { page: string; band: string } {
  const page = headOf(paneDataOf({ list: world.list, flow: null, now: at(iso), panel: {} as never, limit: null, types: [], crab: restingCrab(0), chats: [], gone: world.gone })).title
  const band = deriveJob({ flow: null, agents: world.list, job: world.job, tasks: [] })?.label ?? ''
  return { page, band }
}

test('eea3 12:50: none at work; the two the engine held for 15 hours since their answer count done (HELD_MAX_MS), as the rest', () => {
  const world = upTo('2026-12-06T09:50:00Z')
  expect(crewCountOf(crewOf(world.list))).toEqual({ total: 41, running: 0, waiting: 0, quiet: 0, done: 41, failed: 0, stopped: 0, ended: 0 })
  expect(said('2026-12-06T09:50:00Z', world).page).toBe('Bu sohbette: 41 yardımcı ajanın hepsi bitti')
  // The request is over (nobody at work, nobody waiting): the band says Bitti, at 100 %.
  const view = deriveJob({ flow: null, agents: world.list, job: world.job, tasks: [] })
  expect(view).toMatchObject({ label: 'Bitti', done: 28, crew: 28, isFinished: true, isWorking: false, ratio: 1 })
  // The hub lists no helper at work and has no live dot for them.
  expect(hubCardOf({ flow: null, agents: world.list, job: world.job, tasks: [], chats: [] }).live).toBeUndefined()
})

test('eea3 13:17: ten at work, one of them a sub-agent; its parent waits on it, by name', () => {
  const world = upTo('2026-12-06T10:17:00Z')
  expect(crewCountOf(crewOf(world.list))).toEqual({ total: 53, running: 10, waiting: 1, quiet: 0, done: 42, failed: 0, stopped: 0, ended: 0 })
  const parent = world.list.find(a => a.id === 'a436d25a9781a2d60')
  expect(parent?.crew).toMatchObject({ kind: 'waiting', waitsOn: 'child' })
  expect(said('2026-12-06T10:17:00Z', world)).toEqual({ page: "Bu sohbette: 53 yardımcı ajandan 10'u çalışıyor, 1'i bekliyor, 42'si bitti", band: "Bu istekte: 10 yardımcı ajandan 9'u çalışıyor, 1'i bekliyor" })
})

test('eea3 13:27: four at work, six stopped; the request counts its own ten', () => {
  const world = upTo('2026-12-06T10:27:00Z')
  expect(crewCountOf(jobAgents({ agents: world.list, job: world.job, flow: null, tasks: [] }))).toEqual({ total: 10, running: 4, waiting: 0, quiet: 0, done: 0, failed: 0, stopped: 6, ended: 0 })
  expect(said('2026-12-06T10:27:00Z', world)).toEqual({ page: "Bu sohbette: 53 yardımcı ajandan 4'ü çalışıyor, 43'ü bitti, 6'sı durduruldu", band: "Bu istekte: 10 yardımcı ajandan 4'ü çalışıyor, 6'sı durduruldu" })
})

test('eea3: a stopped helper a message woke works under its own name at once, one round on; names stay unique', () => {
  const id = 'a0156166104d44a31'
  const stopped = upTo('2026-12-06T10:25:00Z').list.find(a => a.id === id)
  const woken = upTo('2026-12-06T10:25:23Z').list.find(a => a.id === id)
  expect(stopped?.crew?.kind).toBe('stopped')
  // The message landed at 10:25:22; its first reply came minutes later, and it is at work from the message on.
  expect(woken?.crew?.kind).toBe('working')
  expect(woken && lookOf(woken).name).toBe(stopped && lookOf(stopped).name)
  expect(woken?.round).toBe(2)
  const names = crewOf(upTo('2026-12-06T10:51:00Z').list).map(a => lookOf(a).name)
  expect(new Set(names).size).toBe(names.length)
})

type Check = { overWhileWorking: string[]; unexplained: number; shrank: number; maxPerHelper: number }

// The review's questions, asked of every poll: is a helper at work ever called over, does any state change with no
// event of its own (or its sub-agent's, or a new word from the engine) behind it, does the chat's total ever drop?
function checked(rows: readonly ReplayRow[], start: number, model: EngineModel): { check: Check; world: World } {
  const truth = truthOf(rows, start)
  const check: Check = { overWhileWorking: [], unexplained: 0, shrank: 0, maxPerHelper: 0 }
  const kinds = new Map<string, string>()
  const facts = new Map<string, string>()
  const changes = new Map<string, number>()
  let total = 0
  let list: World['list'] | undefined
  let over: World['list'] = []
  const onPoll = (world: World, poll: { at: number; isEvent: boolean; row?: ReplayRow }): void => {
    // Read at the beats: two events of one moment (a reply and the next request) land one poll apart.
    const compareClock = (): void => {
      if (!poll.isEvent) for (const a of over) if (isTrulyWorking(truth, a.id, poll.at)) check.overWhileWorking.push(`${a.id}@${new Date(poll.at).toISOString()}`)
    }
    // The same list as at the last poll holds the same states: only the clock is left to hold against them.
    if (world.list === list) return compareClock()
    list = world.list
    over = list.filter(a => isOver(a.crew?.kind))
    compareClock()
    const moved = movedRuns(world, facts)
    for (const a of world.list) {
      const kind = a.crew?.kind ?? ''
      const was = kinds.get(a.id)
      if (was !== undefined && was !== kind) {
        changes.set(a.id, (changes.get(a.id) ?? 0) + 1)
        // The clock's own two moves: quiet past QUIET_MS, and a hold past HELD_MAX_MS with nothing of its own heard.
        const isClock = (was === 'working' && kind === 'silent') || (was === 'waiting' && kind === 'done' && poll.at - lastEventOf(a) >= HELD_MAX_MS)
        if (!isExplained(world, a, { poll, moved }) && !isClock) check.unexplained++
      }
      kinds.set(a.id, kind)
    }
    const now = crewCountOf(crewOf(world.list), world.gone).total
    if (now < total) check.shrank++
    total = now
  }
  const world = replay({ rows, start, model, onPoll })
  closeAll(world, onPoll)
  check.maxPerHelper = Math.max(0, ...changes.values())
  return { check, world }
}

const SESSIONS = { eea3, '8c91': s8c91, '7d9e': s7d9e }

for (const [name, session] of Object.entries(SESSIONS)) {
  for (const model of ['A', 'B'] as EngineModel[]) {
    test(`${name} (engine ${model}): no helper over while at work, no unexplained change, no drop, nothing open at the end`, () => {
      const { check, world } = checked(session.EVENTS, session.START, model)
      expect(check.overWhileWorking.slice(0, 3)).toEqual([])
      expect(check.unexplained).toBe(0)
      expect(check.shrank).toBe(0)
      const end = crewCountOf(crewOf(world.list), world.gone)
      expect({ running: end.running, waiting: end.waiting, quiet: end.quiet }).toEqual({ running: 0, waiting: 0, quiet: 0 })
    })
  }
}
