import { AMBER, INK, WHITE, WOOD, stamp } from './crab-parts'
import type { Arm, Fill, Worn } from './crab-parts'
import type { Eyes } from './identity'

// Which creature an agent is, by the model it runs on, and how big it stands, by how hard it thinks. All five are
// shore creatures of one family, drawn on the crab's own 30×28 grid with the same middle, face and right claw, so
// every job's outfit (crabs.ts, crabs-work.ts) fits each of them: what tells them apart is at the back, the claws and
// the legs. Fable is the crab everyone knows; Mythos, the same model unbound, an old spined one; Opus a lobster with
// its tail and whiskers; Sonnet a hermit under its spiral shell; Haiku a small shrimp with its tail curled up.

export type Family = 'fable' | 'mythos' | 'opus' | 'sonnet' | 'haiku'

const FAMILIES: readonly Family[] = ['fable', 'mythos', 'opus', 'sonnet', 'haiku']

/** The family a model id or name belongs to ("claude-opus-5-5", "Opus · high"); none for a model that is not Claude's. */
export const familyOf = (model: string | undefined): Family | undefined => FAMILIES.find(family => (model ?? '').toLowerCase().includes(family))

// How big each family stands beside the session's own crab (1): Fable and Mythos nearly its size, then Opus, Sonnet,
// Haiku. Thinking harder stands a little taller, lighter a little smaller, and never past the next rule: no helper is
// as big as the session, and none of the smaller families is bigger than any Fable.
const BASE: Record<Family, number> = { fable: 0.9, mythos: 0.9, opus: 0.78, sonnet: 0.71, haiku: 0.64 }
const BY_EFFORT: Record<string, number> = { low: -0.05, medium: -0.025, high: 0, xhigh: 0.03, max: 0.06 }
// A helper of no known family (an outside worker's courier) stands at this size.
const PLAIN = 0.8
/** The session's own crab, the biggest in its scene. */
export const LEAD_SIZE = 1.1

/** The size a helper is drawn at, the session's crab being 1. */
export const sizeOf = (who: { model?: string; effort?: string }): number => {
  const family = familyOf(who.model)

  return family === undefined ? PLAIN : Math.round((BASE[family] + (BY_EFFORT[who.effort ?? ''] ?? 0)) * 100) / 100
}

// A colour moved toward white (amount over 0) or black (under 0): a shell's lit top and its shaded foot.
const toned = (hex: string, amount: number): string => {
  const to = amount > 0 ? 255 : 0
  const part = (at: number): string => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16)

    return Math.round(value + (to - value) * Math.abs(amount)).toString(16).padStart(2, '0')
  }

  return /^#[0-9a-f]{6}$/i.test(hex) ? `#${part(1)}${part(3)}${part(5)}` : hex
}

type Tones = { c: string; hi: string; lo: string }
const tonesOf = (shell: string): Tones => ({ c: shell, hi: toned(shell, 0.24), lo: toned(shell, -0.26) })

// The middle every outfit is cut for, with its corners rounded, lit along the top and shaded along the foot.
function core(f: Fill, { c, hi, lo }: Tones): void {
  f([8, 10, 14, 1], hi)
  f([7, 11, 16, 10], c)
  f([8, 21, 14, 1], lo)
}

// The eyes a look gives, each with a glint; a mood's face stands in for them, as under any outfit.
function eyes(f: Fill, at: { kind: Eyes; face?: Worn['face']; glint: string; lid: number }): void {
  if (at.face) return at.face.forEach(box => f(box, INK))
  const isWide = at.kind === 'wide'
  const y = at.kind === 'tall' ? 11 : 12
  const h = at.kind === 'tall' ? 3 : 2
  const left = isWide ? 8 : 9
  const right = isWide ? 20 : 19
  f([left, y, 2, h], INK)
  f([left, y, at.lid, 1], at.glint)
  if (at.kind === 'wink') return f([19, 13, 3, 1], INK)
  f([right, y, 2, h], INK)
  f([right, y, at.lid, 1], at.glint)
}

// Four legs in two pairs that step in turn.
function legs(f: Fill, c: string): void {
  const pairs: [x: number, cls: string][] = [[7, 'la'], [17, 'la'], [11, 'lb'], [21, 'lb']]
  for (const [x, cls] of pairs) f([x, 22, 2, 4], c, cls)
}

// The right claw, the one that holds: `front` lifts it and `cls` lets it travel with what it holds.
function holding(f: Fill, arm: Arm, rows: string[], map: Record<string, string>): void {
  stamp(f, { x: 23, y: 12 + (arm.front ?? 0), rows, map, ...(arm.cls === undefined ? {} : { cls: arm.cls }) })
}

// An open pincer raised beside the body; the right one is cut smaller, for it carries what an outfit holds.
const PINCER = ['h.hh..', 'c..cc.', 'c..cc.', 'ccccc.', '.cccc.', '..cccc', '..cccc']
const HOLDER = ['..h.h', '..c.c', '.cccc', 'cccc.', 'cccc.']

// What a creature carries behind it (tail, shell, whiskers, the far claw) is a part of its own: it sways as it works.
const BACK = 'bk'

const BODIES: Record<Family, (f: Fill, arm: Arm, tones: Tones) => void> = {
  // The crab: an open pincer raised on each side.
  fable: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo }
    stamp(f, { x: 1, y: 10, rows: PINCER, map, cls: BACK })
    holding(f, arm, HOLDER, map)
    core(f, tones)
    legs(f, tones.c)
  },
  // The old one: a saw of lit spines down its back, a tail curled up to a lit sting.
  mythos: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, a: AMBER.m }
    stamp(f, { x: 0, y: 5, rows: ['.....aa', '....aac', '......c', '...aacc', '..aaacc', '.....cc', '..aaacc', '.aaaacc', '.....cc'], map, cls: BACK })
    stamp(f, { x: 0, y: 14, rows: ['a......', 'aa.....', 'cc.....', 'cc.....', 'ccc....', '.cccccc', '..lllll'], map, cls: BACK })
    holding(f, arm, ['.....', '...h.', '.cccc', 'cccc.', '.cc..'], map)
    core(f, tones)
    legs(f, tones.c)
  },
  // The lobster: a tail banded dark ending in a fan, two whiskers swept back, one great claw and the one that holds.
  opus: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, k: toned(tones.c, -0.6) }
    stamp(f, { x: 0, y: 15, rows: ['c......', 'cc.....', 'cchkhkh', 'ccckckc', 'ccckckc', 'ccckckc', 'cc.....', 'c......'], map, cls: BACK })
    stamp(f, { x: 0, y: 3, rows: ['c......', '.c.....', '..c....', 'c..c...', '.c..c..', '..c..c.', '...c.c.'], map, cls: BACK })
    stamp(f, { x: 0, y: 8, rows: ['.hh.h..', 'ccc.cc.', 'ccc.cc.', 'cccccc.', '.ccccc.', '...ccc.'], map, cls: BACK })
    holding(f, arm, HOLDER, map)
    core(f, tones)
    legs(f, tones.c)
  },
  // The hermit: a spiral shell on its back, a small claw under it.
  sonnet: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, s: '#EBD9B4', t: '#F6EAD0', b: WOOD.m, d: '#CDB78C' }
    const shell = ['..tttt..', '.ssssss.', 'ssbbbbss', 'sbssssbs', 'sbsbbsbs', 'sbsbssbs', 'sbsbbbbs', 'sbssssss', 'ssbbbbbs', '.ssssss.', '..dddd..']
    stamp(f, { x: 0, y: 7, rows: shell, map, cls: BACK })
    stamp(f, { x: 3, y: 18, rows: ['ccc.', 'ccc.', '.cc.'], map, cls: BACK })
    holding(f, arm, ['.....', '..hh.', 'cccc.', 'cccc.', '.cc..'], map)
    core(f, tones)
    legs(f, tones.c)
  },
  // The shrimp: a tail flicked up behind it to a white fan, thin legs, no great claws.
  haiku: (f, arm, tones) => {
    const map = { c: tones.c, h: tones.hi, l: tones.lo, w: WHITE }
    stamp(f, { x: 0, y: 5, rows: ['www....', 'www....', '.ww....', '.ccl...', '..ccc..', '...clc.', '....ccc', '....ccc', '.....cc', '......c'], map, cls: BACK })
    holding(f, arm, ['.....', '.....', 'ccc..', 'ccc..', '.....'], map)
    core(f, tones)
    const thin: [x: number, cls: string][] = [[8, 'la'], [11, 'lb'], [14, 'la'], [17, 'lb'], [20, 'la']]
    for (const [x, cls] of thin) f([x, 22, 1, 3], tones.lo, cls)
  },
}

/** The body of the creature `look.kind` names, under any outfit: its own back, claws and legs around the shared middle. */
export function creature(f: Fill, arm: Arm, look: Worn & { kind: Family }): void {
  BODIES[look.kind](f, arm, tonesOf(look.shell))
  eyes(f, { kind: look.eyes, face: arm.face ?? look.face, ...(look.kind === 'mythos' ? { glint: AMBER.m, lid: 2 } : { glint: WHITE, lid: 1 }) })
}
