import type { EngineInterface, Frozen, RenderElement, RenderInput } from 'claude-code'

// A draw whose `$` waits outlast the engine's budget has its signal aborted; one that keeps waiting after that is
// counted as a runaway, and twice in a row the engine unloaded every mod (2026-12-07). At the abort the draw stops
// waiting and settles with an empty row: the engine has already gone on without it.
/** `draw`, settled with `cut()` (an empty row) as soon as the hook's signal aborts. */
export function guarded(signal: AbortSignal, draw: () => RenderElement | Promise<RenderElement>, cut: () => RenderElement): Promise<RenderElement> {
  if (signal.aborted) return Promise.resolve().then(cut)
  return new Promise<RenderElement>((resolve, reject) => {
    // Called by the signal, outside any hook: a throw here would land nowhere.
    const stop = (): void => {
      try {
        resolve(cut())
      } catch (cause) {
        reject(cause)
      }
    }
    signal.addEventListener('abort', stop, { once: true })
    Promise.resolve()
      .then(draw)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', stop))
  })
}

/** The row a draw cut at its abort settles with: never shown, the engine drew its own in its place. */
export function emptyOf($: EngineInterface, e: Frozen<RenderInput>): RenderElement {
  const { Box } = $.ui.resolve(e) as Record<string, any>
  return <Box />
}

/** A draw that failed or ran out of time leaves the row to the plugins beneath and the engine. */
export const passOn = ($: EngineInterface, e: any, next: any) => next(e)
