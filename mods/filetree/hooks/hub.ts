import type { HubCard, HubTone } from '../types'
import { words } from './words'

// The MODZ main panel's side of this mod (DESIGN.md §9): a one-line summary card it collects,
// and its "open" requests, which name a pane by key. Pure: register.tsx does the writing.

export const HUB_PANE = 'files'

export type HubShown = { detail: string; tone: HubTone }
// `edited` counts the files Claude wrote or committed in the latest turn; `sha` is that turn's commit.
export type HubInput = { isRunning: boolean; touched: number; hasRepo: boolean; changed: number; edited?: number; sha?: string }

// Live work first, then what git says is left to commit, then what the last turn did.
export function hubOf(s: HubInput): HubShown {
  const edited = s.edited ?? 0
  const w = words()
  if (s.isRunning && s.touched > 0) return { detail: w.hubLive(s.touched, edited), tone: 'live' }
  if (!s.hasRepo) return edited > 0 ? { detail: w.hubEditedLast(edited), tone: 'idle' } : { detail: w.hubNoRepo, tone: 'idle' }
  // Ordinary in the middle of any work, and nothing is asked of the person: never the tone that says "needs you".
  if (s.changed > 0) return { detail: w.hubUncommitted(s.changed), tone: 'idle' }
  if (s.sha) return { detail: w.hubCommit, tone: 'ok' }

  return { detail: w.hubClean, tone: 'ok' }
}

// Written only when what the card shows changes, so the main panel does not redraw for nothing.
export function isSameCard(card: HubCard | undefined, shown: HubShown): boolean {
  return card !== undefined && card.detail === shown.detail && card.tone === shown.tone
}

export function isOpenFor(value: unknown, pane: string): boolean {
  return typeof value === 'object' && value !== null && (value as { pane?: unknown }).pane === pane
}
