import type { Cues } from './plan-hero'

// What the Plan page's picture moves on this draw, found by comparing the plan with the one drawn before
// (plan-hero.ts). The same plan drawn again keeps the cues it had, so the source stays byte-identical and the frame
// is kept; the next change of any kind drops them, so a walk or a tick never plays twice. The first draw after the
// pane opens moves nothing: the picture is shown settled.

/** What the picture shows: which plan, where the crab stands, which steps are done, how many helpers work. */
export type Seen = { plan: string; stand: number; done: boolean[]; helpers: number }

const NONE: Cues = { fresh: [], arrived: 0 }

export function cueKeeper() {
  let last: { sig: string; seen: Seen; cues: Cues } | null = null

  return {
    reset: () => {
      last = null
    },
    // `sig` names everything the picture is drawn from: its width and words as well as the plan's state.
    cuesOf: (sig: string, seen: Seen): Cues => {
      if (last !== null && last.sig === sig) return last.cues
      const before = last?.seen.plan === seen.plan ? last.seen : null
      const cues: Cues = before === null ? NONE : {
        ...(before.stand !== seen.stand ? { from: before.stand } : {}),
        fresh: seen.done.flatMap((isDone, i) => (isDone && before.done[i] !== true ? [i] : [])),
        arrived: before.stand === seen.stand ? Math.max(0, seen.helpers - before.helpers) : 0,
      }
      last = { sig, seen, cues }

      return cues
    },
  }
}
