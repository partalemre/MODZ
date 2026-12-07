import type { AgentRun } from '../types'
import { t } from './i18n'
import { familyOf } from './species'
import type { Family } from './species'

// Each agent gets a look of its own: a shell colour, a pair of eyes and a name, handed out in order
// of arrival so agents working side by side never wear the same one. The costume says the job (tiers.ts `dressOf`).

export type Eyes = 'dot' | 'tall' | 'wide' | 'wink'

/** `kind`: the creature it is, by its model's family (species.ts); absent, the crab as it always was. */
export type Look = { shell: string; eyes: Eyes; name: string; kind?: Family }

// Clay first (the brand body), then colours that stay readable under every costume's hat.
const SHELLS = ['#D97757', '#4FA3C7', '#6BB26F', '#B07CC6', '#E07A9A', '#7C93B8', '#4DB6A0', '#B8977A']
const EYES: Eyes[] = ['dot', 'tall', 'wide', 'wink']
// Never Sol or Neon: those name the workers outside Claude, and a Claude helper must not pass for one.
const NAMES = ['Pip', 'Mako', 'Nori', 'Kiko', 'Kelp', 'Fenn', 'Coral', 'Rio', 'Zuzu', 'Moss', 'Dune', 'Juno', 'Otto', 'Lumi', 'Skip', 'Nemo']

export const CLAY = SHELLS[0] ?? '#D97757'
// An outside worker's courier wears its maker's colour everywhere it is drawn (plan-steps plan-hero.ts too).
const OUTSIDE_SHELL = { chatgpt: '#10A37F', gemini: '#5B8DEF' } as const

const hashOf = (id: string): number => [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7)

// Shells repeat every 8 agents; the eyes change at each 8, so 32 looks are all different. Names come round every 16
// with a number from the second round on ("Nori 2"): two helpers of one session never share a name.
const nameAt = (slot: number): string => {
  const name = NAMES[slot % NAMES.length] ?? 'Pip'
  const round = Math.floor(slot / NAMES.length) + 1
  return round === 1 ? name : `${name} ${round}`
}

export const lookAt = (slot: number): Look => ({
  shell: SHELLS[slot % SHELLS.length] ?? CLAY,
  eyes: EYES[Math.floor(slot / SHELLS.length) % EYES.length] ?? 'dot',
  name: nameAt(slot),
})

// The session's own loop is no crab with a pet name: it is called what it is. A courier is called by the worker it
// serves, with its own name beside it: two couriers to one worker are told apart ("ChatGPT · Pip", "ChatGPT · Mako").
export const lookOf = (a: Pick<AgentRun, 'id' | 'look' | 'isMain' | 'outside'> & { model?: string }): Look => {
  // A run with no slot of its own (a picture of a made-up one) gets a first-round name.
  const slot = lookAt(a.look ?? hashOf(a.id) % NAMES.length)
  const kind = a.outside ? undefined : familyOf(a.model)
  const look: Look = kind === undefined ? slot : { ...slot, kind }
  if (a.outside) return { ...look, shell: OUTSIDE_SHELL[a.outside.worker], name: `${t().outside.badges[a.outside.worker]} · ${look.name}` }

  return a.isMain === true ? { ...look, name: t().mainName } : look
}

// The next free slot: one past the highest the list holds.
export const nextLook = (list: Pick<AgentRun, 'look'>[]): number =>
  list.reduce((top, a) => Math.max(top, (a.look ?? -1) + 1), 0)
