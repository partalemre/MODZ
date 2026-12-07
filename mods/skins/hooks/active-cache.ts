import type { EngineInterface, On } from 'claude-code'

import type { Active } from './look'

// The active skin, kept in module memory: every row of the conversation asked for it on each draw, three `$` round
// trips apiece, which on a long chat added up past the hooks worker's budget (2026-12-07). The rows no longer read
// the values it is made of, so a write of any of them forgets it and draws every instance again by hand.

// The resolved skin, never a load in flight: a load whose dispatch the engine cut may never settle, and every later
// row would wait on it. `writes` moves at each write, so a load that began before one cannot keep its older value.
let cached: { active: Active | null } | undefined
let writes = 0

/** The active skin, loaded once and kept until one of its values is written. */
export async function cachedActive(load: () => Promise<Active | null>): Promise<Active | null> {
  if (cached !== undefined) return cached.active
  const at = writes
  const active = await load()
  if (at === writes) cached = { active }
  return active
}

/** Forgets the active skin and draws every row again: one of its values was written. */
export function forgetActive($: EngineInterface): void {
  writes += 1
  cached = undefined
  $.ui.invalidate('ui.render')
}

// A write of what the active skin is made of (prefs-store.ts `activeSkin`). Forgotten only once the write landed:
// a load that starts after it reads the new value.
async function forget($: EngineInterface, e: any, next: any): Promise<any> {
  const done = await next(e)
  forgetActive($)
  return done
}

export function onActiveCache(on: On): void {
  on('state.set', { plugin: 'skins', key: 'prefs' }, forget)
  on('state.set', { plugin: 'skins', key: 'custom' }, forget)
  on('state.set', { plugin: 'skins', key: 'isLight' }, forget)
}
