// Writes this mod's card for the MODZ hub (hub.ts): at the start, at each reading, and around a summary, so the hub's
// bar, its offer and "Summarizing…" follow what is true now.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { EMPTY_HUB, HUB_PANE, askOf, hubOf, metersOf } from './hub'
import { paceOf } from './pace'
import { isSame } from './same'
import type { HudUsage } from '../types'

// State refs live in each file that reads them: the engine follows literals, not imports.
const usageAtom = atom({ plugin: 'hud-pro', key: 'usage' } as const, null)
const historyAtom = atom({ plugin: 'hud-pro', key: 'history' } as const, [])
const compactingAtom = atom({ plugin: 'hud-pro', key: 'isCompacting' } as const, false)
const hubAtom = atom({ plugin: 'hud-pro', key: 'hub' } as const, EMPTY_HUB)

/** The MODZ card: written once at the start, then only when what it shows changes. */
export async function writeHub($: EngineInterface, usage: HudUsage, isFirst = false): Promise<void> {
  const nowMs = await $.clock.now()
  const fresh = hubOf(usage, { pace: paceOf({ usage, history: await read($, historyAtom), nowMs }), nowMs })
  const meters = metersOf(usage)
  const ask = askOf(usage, await read($, compactingAtom))
  const current = await read($, hubAtom)
  if (!isFirst && current.detail === fresh.detail && current.tone === fresh.tone && isSame(current.meters ?? [], meters) && isSame(current.ask ?? null, ask ?? null)) return
  await update($, hubAtom, () => ({ pane: HUB_PANE, ...fresh, ...(meters.length === 0 ? {} : { meters }), ...(ask === undefined ? {} : { ask }), at: nowMs }))
}

/** The card again from the last reading: a summary started or ended. */
export async function rewriteHub($: EngineInterface): Promise<void> {
  const usage = await read($, usageAtom)
  if (usage !== null) await writeHub($, usage)
}
