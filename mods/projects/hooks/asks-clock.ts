// The chat's working time, kept by state rather than by kind of line: time counts only while a turn runs. A turn starts
// at a line that opens one (his message, a notice, a message sent to a helper) and ends at the answer whose
// stop_reason is not `tool_use`; whatever lines lie between a turn's end and the next start (hook output, queue
// records, a notice being queued: seen 2026-12-09 in a MODZ chat, an hours-long wait ended by a queue-operation line)
// count for nothing. An answer that calls a tool while no turn runs (a stop hook sent the model on) starts one.

// A turn can also stall with nothing written: on 2026-12-08 a MODZ chat's Agent call (a launch that returns at once)
// got its result 11.5 hours later, the app asleep in between, inside a turn that never ended. The longest a call blocks
// with the transcript silent is a shell or watch call's own limit (10, at most 30 minutes); a silent gap longer than
// that is not known to be work and counts for nothing. A helper run in the foreground for longer loses that span here,
// though its own time (HelperRun.ms) keeps it.
const STALL_MS = 30 * 60_000

export type Clock = { lastMs: number; isRunning: boolean }

export const newClock = (): Clock => ({ lastMs: 0, isRunning: false })

const msOf = (iso: string): number => Date.parse(iso) || 0

/** The worked gap that ends at this line (0 when none, or no turn ran); moves the clock on. */
export function tick(clock: Clock, at: string): number {
  const atMs = msOf(at)
  if (at === '' || atMs <= clock.lastMs) return 0
  const gap = clock.isRunning && clock.lastMs > 0 && atMs - clock.lastMs <= STALL_MS ? atMs - clock.lastMs : 0
  clock.lastMs = atMs

  return gap
}

export function openTurn(clock: Clock): void {
  clock.isRunning = true
}

const isTurnEnd = (stop: string): boolean => stop !== '' && stop !== 'tool_use'

/** An answer line: true when it ends the turn that was running. */
export function answerLine(clock: Clock, stop: string): boolean {
  if (!isTurnEnd(stop)) {
    clock.isRunning = true

    return false
  }
  const wasRunning = clock.isRunning
  clock.isRunning = false

  return wasRunning
}
