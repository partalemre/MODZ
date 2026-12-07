import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { AgentRun, VillageSelf } from '../types'
import { sharedOf } from './chats'
import { homeDress, sharedDressOf } from './home-dress'
import { isSame } from './same'

// This chat as the MODZ hub's village draws it: its helpers at work and its crab's dress. The hub once read `agents`
// itself, and a drawing redraws whenever a value it read is written: with helpers at work that list is written many
// times a second (every tool call, every token count), so the whole front page was drawn again under the pointer and
// its rows flickered (the owner saw it, 2026-12-07). This value is written only when what the village shows changed.

// State refs live in each file that reads them: the scan follows literals, not imports.
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const village = atom({ plugin: 'savvy-progress', key: 'village' } as const, null)

export const villageSelfOf = (list: AgentRun[]): VillageSelf => ({
  helpers: sharedOf(list).map(({ name, title }) => ({ name, title })),
  dress: sharedDressOf(homeDress(list)),
})

export async function syncVillage($: EngineInterface): Promise<void> {
  const next = villageSelfOf(await read($, agents))
  if (!isSame(await read($, village), next)) await update($, village, () => next)
}
