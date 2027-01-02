// Keeps what came of the person's last request (recent.ts) in state for the hub, and by chat in `$.store`, so a chat
// opened again still says it. Nothing here holds Claude back: the work is done once its turn has ended.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { askOf, editedIn, endOf, keptWith, readRecent, recentOf, withFiles } from './recent'
import type { Asked, Recent } from './recent'

// State refs live in each file that reads them: the engine follows literals, not imports.
const recentAtom = atom({ plugin: 'modz', key: 'recent' } as const, null as Recent | null)
const TURN = { plugin: 'filetree', key: 'turn' } as const
const KEPT = 'recent'

type On = Parameters<Register>[0]
type Ends = 'answer' | 'aborted' | 'refusal' | 'error'
const ANY_END: Ends[] = ['answer', 'aborted', 'refusal', 'error']

// The request being worked on. Module memory: after a reload the one on show stands in for it.
const live = { asked: null as Asked | null }

const askedOf = (recent: Recent | null): Asked | null => (recent === null ? null : { ask: recent.ask, askedAt: recent.askedAt, files: recent.files })

async function keepRecent($: EngineInterface, reason: unknown): Promise<void> {
  const asked = live.asked ?? askedOf(await read($, recentAtom))
  if (asked === null) return
  const [turn, endedAt, chat] = await Promise.all([$.state.get(TURN).then(got => got.value as unknown, () => undefined), $.clock.now(), $.session.id()])
  live.asked = withFiles(asked, editedIn(turn))
  const recent = recentOf(live.asked, { endedAt, end: endOf(reason) })
  await update($, recentAtom, () => recent)
  await $.store.set(KEPT, keptWith(await $.store.get(KEPT).catch(() => undefined), chat, recent))
}

/** What this chat's last request came to, as an earlier run of it kept it. */
export async function recallRecent($: EngineInterface): Promise<void> {
  const [kept, chat] = await Promise.all([$.store.get(KEPT).catch(() => undefined), $.session.id()])
  const recent = readRecent((kept as Record<string, unknown> | undefined)?.[chat])
  live.asked = null
  if (recent !== null || (await read($, recentAtom)) !== null) await update($, recentAtom, () => recent)
}

export function wireRecent(on: On): void {
  on('prompt.submit', async ($, e, next) => {
    const ask = askOf(e.text)
    if (ask !== null) live.asked = { ask, askedAt: await $.clock.now().catch(() => Date.now()), files: [] }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', { reason: ANY_END }, async ($, e, next) => {
    const done = await next(e)
    // A helper's own turn is part of the request, not its end.
    if (e.agentId === undefined) void keepRecent($, e.reason).catch(cause => $.ui.log(`modz: the last request could not be kept: ${String(cause)}`, { to: 'debug' }))

    return done
  }).catch(($, e, next) => next(e))
}
