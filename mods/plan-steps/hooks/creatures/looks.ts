import { familyOf } from './species'
import type { Family } from './species'

// Each agent gets a look of its own: a shell colour, a pair of eyes and a name, handed out in order of arrival so
// agents working side by side never wear the same one. What a crab is drawn from and nothing else, so other mods can
// keep a byte-identical copy (bin/creature-sync); identity.ts adds the names said in words.

export type Eyes = 'dot' | 'tall' | 'wide' | 'wink'

/** `kind`: the creature it is, by its model's family (species.ts); absent, the crab as it always was. */
export type Look = { shell: string; eyes: Eyes; name: string; kind?: Family }

// Clay first (the brand body), then colours that stay readable under every costume's hat.
const SHELLS = ['#D97757', '#4FA3C7', '#6BB26F', '#B07CC6', '#E07A9A', '#7C93B8', '#4DB6A0', '#B8977A']
const EYES: Eyes[] = ['dot', 'tall', 'wide', 'wink']
// Never Sol, Neon or Dimi: those name the workers outside Claude, and a Claude helper must not pass for one.
export const NAMES = ['Pip', 'Mako', 'Nori', 'Kiko', 'Kelp', 'Fenn', 'Coral', 'Rio', 'Zuzu', 'Moss', 'Dune', 'Juno', 'Otto', 'Lumi', 'Skip', 'Nemo']

export const CLAY = SHELLS[0] ?? '#D97757'
// An outside worker's courier wears its maker's colour everywhere it is drawn.
const OUTSIDE_SHELL = { chatgpt: '#10A37F', gemini: '#5B8DEF', dimi: '#D8A31A' } as const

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

/** The run a look is read from: its id, its arrival slot, the worker it was handed to, its model. */
export type LookSource = { id: string; look?: number; outside?: { worker: keyof typeof OUTSIDE_SHELL }; model?: string }

/** The look a run is drawn in, with its slot's pet name: its shell, eyes and creature, a courier in its maker's colour. */
export const drawnLookOf = (a: LookSource): Look => {
  // A run with no slot of its own (a picture of a made-up one) gets a first-round name.
  const slot = lookAt(a.look ?? hashOf(a.id) % NAMES.length)
  const kind = a.outside ? undefined : familyOf(a.model)
  const look: Look = kind === undefined ? slot : { ...slot, kind }

  return a.outside ? { ...look, shell: OUTSIDE_SHELL[a.outside.worker] } : look
}
