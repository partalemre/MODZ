import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { HomeCrab, SelfChat } from '../types'
import { expectTitle, forgetTitle, nameSession, sidebarTitle } from './chat-titles'
import { crewNow } from './crew-memory'
import { forgetFoot } from './foot-hook'
import { homeDress, sharedDressOf } from './home-dress'
import { HEARTBEAT_MS, IDLE_BEAT_MS, SCAN_MS, beatOf, blankSelf, bodyOf, keyOf, projectOf, settle, sharedOf, sharedPlanOf, titleOf, withAsk, withoutAsk } from './chats'
import { TURNS_KEY, ended, rested, restingCrab, started, turnsFrom } from './mood'
import type { TurnEnd } from './mood'
import { isSame } from './same'
import { syncVillage } from './village-self'
import { areOthersShown, forgetOthers, isChatBusy, readAll, readOthers } from './others'
import { hasOutside, startOutside, watchOutside } from './outside-watch'
import { pacer, stir } from './rest'

// The session as the other chats on this machine and the home crab see it, the side where `$` is.
// This session's heartbeat goes to the store when what it says changes and on each slow beat, so
// the others know it is alive; others.ts reads theirs back.
// Waiting on the person is what done-ping calls it: a permission ask (`tool.check` answered
// `ask`) or an open question. The main loop's turns move the crab; each answer adds to the count
// every session shares. A module hooks an event once without a matcher, and register.tsx and
// events.ts hold those for session.start, turn.complete and tool.call: here each has a matcher.

// State refs live in each file that reads them: the scan follows literals, not imports.
const self = atom({ plugin: 'savvy-progress', key: 'self' } as const, null)
const crab = atom({ plugin: 'savvy-progress', key: 'crab' } as const, restingCrab(0))
const asking = atom({ plugin: 'savvy-progress', key: 'asking' } as const, false)

type On = Parameters<Register>[0]

const NEVER = Number.NEGATIVE_INFINITY
let wroteAt = NEVER

const QUESTION_TOOL = 'AskUserQuestion'
// Every way a turn ends and every session start: a matcher that admits them all (see above).
const ANY_END: TurnEnd[] = ['answer', 'aborted', 'refusal', 'error']
const ANY_SESSION = [true, false]
const ANY_TOOL = /./

const log = ($: EngineInterface, what: string, error: unknown): void =>
  $.ui.log(`savvy-progress: ${what} (${String(error)})`, { to: 'debug' })

// One change to this session's side, written only when it moved; `since` follows a change of state.
async function change($: EngineInterface, fn: (prev: SelfChat) => SelfChat): Promise<boolean> {
  const prev = await read($, self)
  if (!prev) return false
  const at = await $.clock.now()
  if (isSame(settle(prev, fn(prev), at), prev)) return false
  await update($, self, current => (current ? settle(current, fn(current), at) : current))
  return true
}

// The plan as plan-steps keeps it, for the others' villages; nothing where that mod is not loaded.
const planNow = ($: EngineInterface): Promise<unknown> => $.state.get({ plugin: 'plan-steps', key: 'tasks' }).then(got => got.value, () => undefined)

// The heartbeat goes out when what it says changed, or always on a beat. A new session id
// (after /clear) takes over from the old key; an ended one is never written again.
async function publish($: EngineInterface, isBeat: boolean): Promise<void> {
  const mine = await read($, self)
  if (!mine) return
  const id = await $.session.id()
  if (id === mine.endedId) return
  const list = await crewNow($)
  const beat = beatOf(mine, await $.clock.now(), { agents: sharedOf(list), plan: sharedPlanOf(await planNow($)), dress: sharedDressOf(homeDress(list)) })
  if (!isBeat && id === mine.id && isSame(bodyOf(beat), mine.sent)) return
  if (mine.id && mine.id !== id) await $.store.delete(keyOf(mine.id))
  await $.store.set(keyOf(id), beat)
  wroteAt = beat.at
  await update($, self, current => (current ? { ...current, id, sent: bodyOf(beat) } : current))
}

async function changeAndPublish($: EngineInterface, fn: (prev: SelfChat) => SelfChat): Promise<void> {
  try {
    if (await change($, fn)) await publish($, false)
  } catch (error) {
    log($, 'heartbeat not written', error)
  }
}

// This chat by its sidebar name too, so the heartbeat carries it; turn.start's first-prompt line only fills a blank.
async function nameSelf($: EngineInterface): Promise<void> {
  const id = await $.session.id()
  await nameSession($, id)
  const title = sidebarTitle(id)
  if (title !== undefined) await change($, prev => ({ ...prev, title }))
}

async function moveCrab($: EngineInterface, fn: (prev: HomeCrab) => HomeCrab): Promise<void> {
  const prev = await read($, crab)
  if (!isSame(fn(prev), prev)) await update($, crab, fn)
}

// The first name, after the start hook: a lookup can take seconds, and the start must set its timers within its budget.
async function nameFirst($: EngineInterface): Promise<void> {
  try {
    await nameSelf($)
    await publish($, false)
  } catch (error) {
    log($, 'no chat name this time', error)
  }
}

// One slow beat: say this session is alive (an idle one every other time), let a rested crab nap.
async function beat($: EngineInterface): Promise<void> {
  try {
    await nameSelf($)
    const now = await $.clock.now()
    // Half a beat early: a write between two beats must not push the next one a whole beat further off.
    await publish($, now - wroteAt >= IDLE_BEAT_MS - HEARTBEAT_MS / 2 || (await isChatBusy($)))
    await moveCrab($, prev => rested(prev, now))
  } catch (error) {
    log($, 'no chat heartbeat this beat', error)
  }
}

// A quick look between beats: an agent that started or ended here goes out, and one elsewhere comes in. A write in
// a hook's own frame does not raise this plugin's state.set, and a timer's neither, so the agents are read here.
async function glance($: EngineInterface): Promise<void> {
  try {
    await publish($, false)
    await syncVillage($)
    await readOthers($)
  } catch (error) {
    log($, 'no look at the other chats this time', error)
  }
}

async function projectName($: EngineInterface, cwd: string): Promise<string> {
  try {
    const repo = await $.session.repo()
    return projectOf(repo?.root ?? cwd)
  } catch (error) {
    log($, 'no repository, naming the folder', error)
    return projectOf(cwd)
  }
}

// The folder the session works in now, read before each slow beat: a session the desktop starts ahead of time is
// parked in a neutral folder ("spare-…") and moved to its project later, with no session.start of its own.
async function followFolder($: EngineInterface): Promise<void> {
  try {
    const project = await projectName($, await $.session.cwd())
    await change($, prev => ({ ...prev, project }))
  } catch (error) {
    log($, 'the folder could not be read this beat', error)
  }
}

// The start's own beat: the heartbeat out and the others read, the name left for `nameFirst`.
async function firstBeat($: EngineInterface): Promise<void> {
  try {
    await publish($, true)
    await readAll($)
  } catch (error) {
    log($, 'no chat heartbeat at the start', error)
  }
}

// A reload keeps what the session and the crab were doing; a fresh session starts idle and asleep.
async function start($: EngineInterface, cwd: string): Promise<void> {
  forgetTitle()
  forgetFoot()
  forgetOthers()
  wroteAt = NEVER
  try {
    const turns = turnsFrom(await $.store.get(TURNS_KEY))
    await moveCrab($, prev => (prev.mood === 'working' ? { ...prev, turns } : { ...prev, mood: 'sleeping', turns }))
    const at = await $.clock.now()
    const project = await projectName($, cwd)
    const prev = await read($, self)
    await update($, self, () => (prev ? { ...prev, project, endedId: undefined } : { ...blankSelf(at), project }))
    await tellAsking($)
  } catch (error) {
    log($, 'other chats and the crab wait for the next beat', error)
  }
  await startOutside($)
  await firstBeat($)
  $.clock.every(HEARTBEAT_MS, () => void followFolder($).then(() => beat($)))
  // One timer for both looks, each tick made only while there is something to keep up with (rest.ts). The outside
  // workers at work on this machine: outside-watch.ts says which of these ticks look at all.
  const isDue = pacer(() => areOthersShown() || hasOutside())
  $.clock.every(SCAN_MS, () => {
    if (!isDue()) return
    void glance($)
    void watchOutside($)
  })
  $.clock.after(0, () => void nameFirst($))
}

// The store's count first, so two sessions answering one after another both count.
async function countTurn($: EngineInterface): Promise<number> {
  const turns = turnsFrom(await $.store.get(TURNS_KEY)) + 1
  await $.store.set(TURNS_KEY, turns)
  return turns
}

async function crabEnded($: EngineInterface, reason: TurnEnd): Promise<void> {
  try {
    const at = await $.clock.now()
    const turns = reason === 'answer' ? await countTurn($) : (await read($, crab)).turns
    await moveCrab($, prev => ({ ...ended(prev, { reason, at }), turns }))
  } catch (error) {
    log($, 'the crab missed a turn', error)
  }
}

// Whether this chat waits on the person, for the scene: its own value, since `self` changes with every heartbeat. An
// ask answered within a moment (by a rule, by the app's own judge) never shows.
const ASK_SHOWN_MS = 1200
async function tellAsking($: EngineInterface): Promise<void> {
  const isAsking = ((await read($, self))?.asks.length ?? 0) > 0
  if ((await read($, asking)) !== isAsking) await update($, asking, () => isAsking)
}
const askOpened = async ($: EngineInterface, id: string): Promise<void> => {
  await changeAndPublish($, prev => withAsk(prev, id))
  $.clock.after(ASK_SHOWN_MS, () => void tellAsking($).catch(error => log($, 'the scene did not hear of an ask', error)))
}

// A tool call resolved (run or refused): a permission ask or a question it opened waits no more.
async function askClosed($: EngineInterface, id: unknown): Promise<void> {
  if (typeof id !== 'string' || !(await read($, self))?.asks.includes(id)) return
  await changeAndPublish($, prev => withoutAsk(prev, id))
  await tellAsking($)
}

function onSession(on: On): void {
  on('session.start', { isInteractive: ANY_SESSION }, async ($, e, next) => {
    const result = await next(e)
    await start($, result.cwd)
    return result
  }).catch(($, e, next) => next(e))

  // The session's key goes with it; after a /clear the next write takes the new id.
  on('session.end', async ($, e, next) => {
    try {
      await $.store.delete(keyOf(e.sessionId))
      const at = await $.clock.now()
      await update($, self, prev => ({ ...blankSelf(at), project: prev?.project ?? '', endedId: e.sessionId }))
      await tellAsking($)
    } catch (error) {
      log($, 'heartbeat not removed', error)
    }
    return next(e)
  }).catch(($, e, next) => next(e))
}

// Only the main loop moves the chat and the crab; a subagent's run is its own crab's business.
function onTurns(on: On): void {
  on('turn.start', async ($, e, next) => {
    stir()
    const result = await next(e)
    await changeAndPublish($, prev => ({ ...prev, isWorking: true, title: prev.title || titleOf(e.text) }))
    await moveCrab($, started).catch(error => log($, 'the crab missed a turn', error))
    return result
  }).catch(($, e, next) => next(e))

  // Nothing waits once the turn is over: a dialog does not outlive its turn.
  on('turn.complete', { reason: ANY_END }, async ($, e, next) => {
    stir()
    const result = await next(e)
    if (e.agentId !== undefined) return result
    expectTitle()
    await changeAndPublish($, prev => ({ ...prev, isWorking: false, asks: [] }))
    await tellAsking($)
    await crabEnded($, e.reason)
    return result
  }).catch(($, e, next) => next(e))
}

// A permission ask waits from its `ask` verdict until its call resolves; a question while it is open.
function onAsks(on: On): void {
  on('tool.check', async ($, e, next) => {
    const verdict = await next(e)
    const id = e.tool_use_id
    if (verdict.decision === 'ask' && id !== undefined) await askOpened($, id)
    return verdict
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: ANY_TOOL }, async ($, e, next) => {
    stir()
    const id = (e as { tool_use_id?: unknown }).tool_use_id
    if (typeof id === 'string' && e.tool === QUESTION_TOOL) await askOpened($, id)
    try {
      return await next(e)
    } finally {
      await askClosed($, id)
    }
  }).catch(($, e, next) => next(e))
}

export function onPresence(on: On): void {
  onSession(on)
  onTurns(on)
  onAsks(on)
}
