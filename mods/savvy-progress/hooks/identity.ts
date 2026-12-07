import type { AgentRun } from '../types'
import { t } from './i18n'
import { drawnLookOf } from './looks'
import type { Look } from './looks'

// Each agent's look (looks.ts: shell, eyes, creature) with the name it is called by in words. The costume says the
// job (tiers.ts `dressOf`).

export type { Eyes, Look } from './looks'
export { CLAY, lookAt } from './looks'

// The session's own loop is no crab with a pet name: it is called what it is. A courier is called by the worker it
// serves, with its own name beside it: two couriers to one worker are told apart ("ChatGPT · Pip", "ChatGPT · Mako").
export const lookOf = (a: Pick<AgentRun, 'id' | 'look' | 'isMain' | 'outside'> & { model?: string }): Look => {
  const look = drawnLookOf(a)
  if (a.outside) return { ...look, name: `${t().outside.badges[a.outside.worker]} · ${look.name}` }

  return a.isMain === true ? { ...look, name: t().mainName } : look
}

// The next free slot: one past the highest the list holds.
export const nextLook = (list: Pick<AgentRun, 'look'>[]): number =>
  list.reduce((top, a) => Math.max(top, (a.look ?? -1) + 1), 0)
