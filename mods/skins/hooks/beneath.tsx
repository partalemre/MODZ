import type { RenderElement } from 'claude-code'

import type { Look } from './look'

type Node = { type?: unknown; props?: { text?: unknown; key?: unknown }; children?: readonly unknown[] }

// modz's plain-words line under a call (mods/modz/hooks/plain-rows.tsx): the only part the row may stand in for.
const SAID_KEY = 'plain-0'

const isEngine = (node: unknown): boolean => typeof node === 'object' && node !== null && (node as Node).type === 'engine'

// A mod beneath that kept the engine's row beside its own drawing (a plain-words line under the row) hands up a
// Box holding both. The engine's row is the one the skin redraws, so it is taken out and the mod's part stays.
function ownOf(beneath: RenderElement): RenderElement | null {
  if (isEngine(beneath)) return null
  const node = beneath as Node
  if (node.type !== 'Box' || !Array.isArray(node.children) || !node.children.some(isEngine)) return beneath
  const kept = node.children.filter(child => !isEngine(child))

  return kept.length === 0 ? null : ({ ...beneath, children: kept } as RenderElement)
}

// The first words a part says: its markdown line (escapes undone, each link down to its name), else its first text.
function firstWords(node: unknown): { words: string; markdown: string | null } | null {
  if (typeof node === 'string') return node.trim() === '' ? null : { words: node, markdown: null }
  const el = node as Node
  if (el?.type === 'Markdown' && typeof el.props?.text === 'string') {
    const words = el.props.text.replace(/\[((?:\\.|[^\]\\])*)\]\(<[^>]*>\)/g, '$1').replace(/\\(.)/g, '$1')

    return { words, markdown: el.props.text }
  }
  for (const child of el?.children ?? []) {
    const found = firstWords(child)
    if (found !== null) return found
  }

  return null
}

const squeezed = (text: string): string => text.replace(/\s+/g, ' ').trim()

// The row's words again, alone or followed by the files they touch (modz's `sentence · [a], [b]`).
const isSaid = (words: string, lead: string): boolean => words === lead || words.startsWith(`${lead} · `)

// modz's hover card (mods/modz/hooks/plain-card.tsx): a Box drawn hidden in the flow, under the words it opens from.
const isCard = (node: unknown): boolean => (node as Node)?.type === 'Box' && (node as { props?: { display?: unknown } }).props?.display === 'none'

// The first part a line draws that `is` picks: modz's step icon, or its hover card.
function firstOf(node: unknown, is: (node: unknown) => boolean): unknown {
  if (is(node)) return node

  return ((node as Node)?.children ?? []).map(child => firstOf(child, is)).find(found => found !== undefined)
}

/**
 * A line beneath the desktop row (modz's plain words, mods/modz/hooks/plain-rows.tsx) that says the row's own words
 * goes: it would say them twice. A line holding a link to a file never vanishes: its markdown becomes the row's lead,
 * so the sentence is said once and the file still opens. A line in other words (a described call's plain sentence)
 * and every other part (the output line, another mod's card, even in the row's words) stay.
 */
export type Said = { beneath: RenderElement; linked: string | null; card?: RenderElement; icon?: RenderElement }

/**
 * From a line it takes out, also hands up modz's hover card, which the skin's row then carries under it (a keyed Box
 * around the row is its hover target), and its icon, so the row wears the step's colour.
 */
export function saidBeneath(beneath: RenderElement, lead: string): Said {
  const node = beneath as Node
  if (node.type !== 'Box' || !Array.isArray(node.children) || !node.children.some(isEngine)) return { beneath, linked: null }
  let linked: string | null = null
  let icon: unknown
  let card: unknown
  const kept = node.children.filter(child => {
    if (isEngine(child) || linked !== null || (child as Node)?.props?.key !== SAID_KEY) return true
    const said = firstWords(child)
    if (said === null || !isSaid(squeezed(said.words), squeezed(lead))) return true
    linked = said.markdown
    icon = firstOf(child, part => (part as Node)?.type === 'Svg')
    card = firstOf(child, isCard)

    return false
  })

  return { beneath: { ...beneath, children: kept } as RenderElement, linked, card: card as RenderElement | undefined, icon: icon as RenderElement | undefined }
}

// A skin redraws the engine's row, not another mod's: what a mod beneath it draws (a PR card) stays, under the row.
// A hover card goes in the flow right under the row, both in one keyed Box: resting on the row opens it.
export function withBeneath(look: Look, row: RenderElement, beneath: RenderElement, card?: RenderElement): RenderElement {
  const { Box } = look.ui
  const own = ownOf(beneath)
  if (card !== undefined) return <Box flexDirection="column" gap={1}><Box key="plain-peek" flexDirection="column">{row}{card}</Box>{own}</Box>

  return own === null ? row : <Box flexDirection="column" gap={1}>{row}{own}</Box>
}
