import type { AgentRun, SharedDress } from '../types'
import type { CrabOptions } from './crabs'
import { isWorking } from './crew-state'
import { lookAt, lookOf } from './identity'
import type { Eyes } from './identity'
import { familyOf } from './species'
import type { Family } from './species'
import { dressOf } from './tiers'

// What the session's own crab looks like, decided in one place: its scene on the message box, the hub's village and
// the other chats' villages all draw it from here, so a chat's crab is the same crab wherever it is seen.

export type HomeDress = Pick<CrabOptions, 'costume' | 'accent' | 'look'>

const EYES: readonly Eyes[] = ['dot', 'tall', 'wide', 'wink']
const FAMILIES: readonly Family[] = ['fable', 'mythos', 'opus', 'sonnet', 'haiku']
const HEX = /^#[0-9a-f]{6}$/i
const COSTUME = /^[a-z-]{1,24}$/

/** The session's model family, from its own loop's row, at work or ended; none before its first request. */
export const homeKind = (all: readonly Pick<AgentRun, 'isMain' | 'model'>[]): Family | undefined => familyOf(all.find(a => a.isMain === true)?.model)

/** The session crab at rest: the everyday outfit on the brand's shell, as its model family's creature. */
export const restingDress = (kind: Family | undefined): HomeDress => ({ costume: 'other', look: kind === undefined ? lookAt(0) : { ...lookAt(0), kind } })

/** What the session's own crab wears: its work's outfit while its loop works, the everyday one at rest. */
export function homeDress(all: readonly AgentRun[]): HomeDress {
  const main = all.find(a => a.isMain === true)

  return main === undefined || !isWorking(main) ? restingDress(homeKind(all)) : { ...dressOf(main), look: lookOf(main) }
}

/** A dress as its session tells the other chats. */
export const sharedDressOf = ({ costume, accent, look }: HomeDress): SharedDress => ({
  costume,
  ...(accent === undefined ? {} : { accent }),
  shell: (look ?? lookAt(0)).shell,
  eyes: (look ?? lookAt(0)).eyes,
  ...(look?.kind === undefined ? {} : { kind: look.kind }),
})

/** Another session's word for its crab's dress, with `name` to call it by: an older session says none, a malformed one is left out. */
export function dressIn(value: unknown, name: string): HomeDress | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const v = value as Record<string, unknown>
  const eyes = EYES.find(one => one === v.eyes)
  if (typeof v.costume !== 'string' || !COSTUME.test(v.costume) || typeof v.shell !== 'string' || !HEX.test(v.shell) || eyes === undefined) return undefined
  const kind = FAMILIES.find(one => one === v.kind)
  const accent = typeof v.accent === 'string' && HEX.test(v.accent) ? v.accent : undefined

  return { costume: v.costume, ...(accent === undefined ? {} : { accent }), look: { shell: v.shell, eyes, name, ...(kind === undefined ? {} : { kind }) } }
}
