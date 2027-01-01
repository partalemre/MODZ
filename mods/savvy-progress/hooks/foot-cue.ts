// The one moment the foot scene marks with more than a sign: a step of the plan ticked off bursts in sparks at its
// badge, and the whole plan done rains paper over the sand. It is played once: by the Client of what lives on the land
// (foot-life.tsx) from the moment it first hears of it, and where none runs by the hook's own beats.
/** `id`: this moment and no other; `steps`: the steps just ticked; `age`: how long ago, in ms, at this drawing. */
export type Cue = { id: string; kind: 'step' | 'done'; steps: number[]; age: number }

/** How long each plays, in milliseconds; a step's longer than its tick is told (strip-memory.ts), so it plays once. */
export const CUE_MS: Record<Cue['kind'], number> = { step: 2700, done: 6000 }

type Playing = Omit<Cue, 'age'> & { at: number }

/** The moment to play now. `last`: the one playing, if any; `ticked`: the steps seen done a moment ago (strip-memory.ts). */
export function cueNow(last: Playing | null, seen: { ticked: readonly number[]; isAllDone: boolean; now: number }): Playing | null {
  const kind = seen.isAllDone ? 'done' : 'step'
  const isOn = last !== null && seen.now - last.at < CUE_MS[last.kind]
  // The same ticks are told at every drawing for a while: only one not in the moment that plays begins another.
  const isNew = seen.ticked.some(step => last?.steps.includes(step) !== true) || (kind === 'done' && seen.ticked.length > 0 && last?.kind !== 'done')
  if (!isNew) return isOn ? last : null

  return { id: `${kind}-${seen.now}`, kind, steps: [...seen.ticked], at: seen.now }
}
