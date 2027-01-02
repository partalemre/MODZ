// The panel's one sentence, read before any row: does Claude wait for the person, does it work, or is all quiet; and
// how far the plan has got. Pure: no `$`, so the tests and the drawing share it.
import type { HubCard, HubProgress } from '../types'
import type { NowRow } from './now'
import { hubWords } from './words'

/** `isAlarm`: the person is waited on, so the sentence takes the waiting colour; `isLineAlarm`: only in another chat, so
 *  the line under it does; `progress`: a plan with steps left; `canCarryOn`: Claude stopped with some of them left, so a
 *  press may send it on. */
export type Lead = { title: string; line: string; isAlarm: boolean; isLineAlarm: boolean; progress: HubProgress | null; canCarryOn: boolean }

/** What savvy-progress says of this chat (`self`), as read: questions open to the person, and whether a turn runs. */
export type Turn = { asks: number; isWorking: boolean }

// Nothing where that mod is not loaded, or its value is not in its shape: the rows alone then say what runs.
export function turnOf(self: unknown): Turn | null {
  if (typeof self !== 'object' || self === null) return null
  const { asks, isWorking } = self as { asks?: unknown; isWorking?: unknown }

  return { asks: Array.isArray(asks) ? asks.length : 0, isWorking: isWorking === true }
}

const HELPERS_PANE = 'agents'

function stateOf(now: NowRow[], turn: Turn | null, plan: HubProgress | null, ended: string): Omit<Lead, 'progress' | 'isLineAlarm' | 'canCarryOn'> {
  const words = hubWords().lead
  const waiting = now.filter(item => item.needsYou).length
  const running = now.filter(item => !item.needsYou)
  const isWorking = turn?.isWorking ?? running.length > 0
  // A question holds the turn itself, so it comes before anything else that waits.
  if (turn !== null && turn.asks > 0) return { title: words.answer, line: words.answerLine, isAlarm: true }
  if (waiting > 0) return { title: words.waiting(waiting), line: isWorking ? words.alsoWorking : '', isAlarm: true }
  if (isWorking) return { title: words.working, line: words.nothingAsked, isAlarm: false }
  if (running.some(item => item.row.entry.pane === HELPERS_PANE)) return { title: words.helpers, line: words.nothingAsked, isAlarm: false }
  if (plan !== null && plan.done >= plan.total) return { title: words.finished, line: words.finishedLine(plan.total), isAlarm: false }
  if (ended !== '') return { title: words.yourTurn, line: ended, isAlarm: false }

  return { title: words.quiet, line: words.quietLine, isAlarm: false }
}

/** `ended`: how the person's last request ended (recent.ts), '' with none. `elsewhere`: how many other chats of the project wait for the person, as the village counts them. "Nothing is needed
 *  from you" over a picture with a waiting crab would be untrue, so they take that line. */
export function leadOf(o: { now: NowRow[]; plan: HubCard | null; turn: Turn | null; elsewhere?: number; ended?: string }): Lead {
  const plan = o.plan?.progress ?? null
  const state = stateOf(o.now, o.turn, plan, o.ended ?? '')
  const elsewhere = o.elsewhere ?? 0
  const isLineAlarm = !state.isAlarm && elsewhere > 0

  const progress = plan !== null && plan.done < plan.total ? plan : null
  // Only where the chat itself says it rests: a helper still out, or a question open, means Claude is not done here.
  const isResting = o.turn !== null && !o.turn.isWorking && o.turn.asks === 0 && !o.now.some(item => item.row.entry.pane === HELPERS_PANE && !item.needsYou)

  return { ...state, ...(isLineAlarm ? { line: hubWords().lead.elsewhere(elsewhere) } : {}), isLineAlarm, progress, canCarryOn: progress !== null && isResting }
}
