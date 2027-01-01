import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { KEY_PREFIX, READ_MS, keyOf, scanOf, stateOf } from './chats'
import { crewNow, isCrewBusy } from './crew-memory'
import { hubCardOf, isShowing } from './hub'
import { isSame } from './same'
import { HUB_PANE, PANE } from './state'

// The other chats' heartbeats, read back into `chats` for the pane and the hub, as often as somebody may see them
// (READ_MS): with N chats open, one round of reads by each is N² of them. presence.ts asks on its timer.

// State refs live in each file that reads them: the scan follows literals, not imports.
const self = atom({ plugin: 'savvy-progress', key: 'self' } as const, null)
const chats = atom({ plugin: 'savvy-progress', key: 'chats' } as const, [])
const flow = atom({ plugin: 'savvy-progress', key: 'flow' } as const, null)
const job = atom({ plugin: 'savvy-progress', key: 'job' } as const, null)
const tasks = atom({ plugin: 'savvy-progress', key: 'tasks' } as const, [])
const hub = atom({ plugin: 'savvy-progress', key: 'hub' } as const, { pane: HUB_PANE, detail: '', tone: 'idle', at: 0 })

// When they were last read, and whether they were on screen then.
const UNREAD = { at: Number.NEGATIVE_INFINITY, isShown: false }
let last = UNREAD

/** A session starts: whatever was read before is due again. */
export const forgetOthers = (): void => {
  last = UNREAD
}

// The hub card says when another chat waits. Written here, not from a state.set hook: a timer's
// writes come back under this plugin's own frame, where its own hooks are not run again.
async function syncHub($: EngineInterface): Promise<void> {
  const sources = { flow: await read($, flow), agents: await crewNow($), job: await read($, job), tasks: await read($, tasks) }
  const shown = hubCardOf({ ...sources, chats: await read($, chats) })
  if (isShowing(await read($, hub), shown)) return
  const at = await $.clock.now()
  await update($, hub, () => ({ pane: HUB_PANE, ...shown, at }))
}

/** Whether the others were on screen at the last look. */
export const areOthersShown = (): boolean => last.isShown

/** Whether this chat is at something, or waits on the person: its plan and its helpers' cost then ride on every beat. */
export const isChatBusy = async ($: EngineInterface): Promise<boolean> => {
  const mine = await read($, self)
  return isCrewBusy() || (mine !== null && stateOf(mine) !== 'idle')
}

/** The others' heartbeats, read back; the gone and the unreadable are pruned for everyone. */
export async function readAll($: EngineInterface): Promise<void> {
  last = { ...last, at: await $.clock.now() }
  const own = keyOf(await $.session.id())
  const entries: [string, unknown][] = []
  for (const key of await $.store.keys()) if (key.startsWith(KEY_PREFIX) && key !== own) entries.push([key, await $.store.get(key)])
  const found = scanOf(entries, own, await $.clock.now())
  for (const key of found.gone) await $.store.delete(key)
  if (isSame(found.chats, await read($, chats))) return
  await update($, chats, () => found.chats)
  await syncHub($)
}

// Whether the other chats are on screen: the Agents pane, or the hub's stage on this mod's page.
async function isChatsShown($: EngineInterface): Promise<boolean> {
  if ((await $.ui.panes()).some(pane => pane.id === PANE)) return true
  return (await $.state.get({ plugin: 'modz', key: 'stage' })).value?.pane === HUB_PANE
}

// How long the others' last reading stands. Read even when not on screen, for the hub card's "another chat waits".
async function readEvery($: EngineInterface, isShown: boolean): Promise<number> {
  if (isShown) return READ_MS.shown
  // Unknown surfaces count as attached: reading too often beats a card that lags.
  if ((await $.session.surfaces().catch(() => null))?.length === 0) return READ_MS.unseen
  return (await isChatBusy($)) ? READ_MS.busy : READ_MS.idle
}

/** The others are read when that is due, and at once when they come on screen. */
export async function readOthers($: EngineInterface): Promise<void> {
  const isShown = await isChatsShown($)
  const hasAppeared = isShown && !last.isShown
  last = { ...last, isShown }
  if (hasAppeared || (await $.clock.now()) - last.at >= (await readEvery($, isShown))) await readAll($)
}
