import { isAnyBusy } from './crew-memory'

// An idle chat's looks (the engine's agent list, its own change to say, the others, outside workers) each cost calls
// out of the hooks worker, in every open chat, all day. After a while with nothing happening here only one look in a
// few is made; the first thing that happens (a turn, a tool call, the Agents page opened) brings every one back.

/** Looks in a row, five seconds apart, before a still chat rests: five minutes. */
export const CALM_LOOKS = 60
/** At rest one look in this many is made: every half minute. */
export const REST_EVERY = 6

let stirs = 0

/** Something happened in this chat: the next look is made, and all after it until it is still again. */
export const stir = (): void => {
  stirs += 1
}

/** One timer's own count of its looks; true when this one is to be made. `isLively`: something else to keep up with. */
export function pacer(isLively: () => boolean = () => false): () => boolean {
  let seen = stirs
  let calm = 0

  return () => {
    if (seen !== stirs || isAnyBusy() || isLively()) calm = 0
    seen = stirs
    calm += 1

    return calm <= CALM_LOOKS || calm % REST_EVERY === 0
  }
}
