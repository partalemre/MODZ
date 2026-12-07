import type { EngineInterface, On } from 'claude-code'

import type { Active } from './look'

// The active skin, kept in module memory: every row of the conversation asked for it on each draw, three `$` round
// trips apiece, which on a long chat added up past the hooks worker's budget (2026-12-07). The rows no longer read
// the values it is made of, so a write of any of them forgets it and draws every instance again by hand.

let cached: Promise<Active | null> | undefined

/** The active skin, loaded once and kept until one of its values is written; a failed load is tried again. */
export function cachedActive(load: () => Promise<Active | null>): Promise<Active | null> {
  cached ??= load().catch((cause: unknown) => {
    cached = undefined
    throw cause
  })
  return cached
}

// A write of what the active skin is made of (prefs-store.ts `activeSkin`). Forgotten only once the write landed:
// a load that starts after it reads the new value.
async function forget($: EngineInterface, e: any, next: any): Promise<any> {
  const done = await next(e)
  cached = undefined
  $.ui.invalidate('ui.render')
  return done
}

export function onActiveCache(on: On): void {
  on('state.set', { plugin: 'skins', key: 'prefs' }, forget)
  on('state.set', { plugin: 'skins', key: 'custom' }, forget)
  on('state.set', { plugin: 'skins', key: 'isLight' }, forget)
}
