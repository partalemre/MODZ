// A hover on a tree row, answered without drawing the page again: the tree's `Client` props as last drawn are kept
// here, in memory (state written on a hover redraws the whole page, and the owner's panel flickered on each), and a
// hover's card goes back to that `Client` alone as its next props (`{ props }` from `ui.message`). The Client keeps
// every card it was handed in its own state (rows.tsx), so the page's next ordinary drawing loses none.
import { cardLines, type CardFacts } from './desk-items'
import type { Peek } from './kit/file-peek'
import type { RowsProps } from './rows'

const last: { props: RowsProps | null; facts: Omit<CardFacts, 'now'> } = { props: null, facts: { costOf: () => '', isInside: () => false } }

/** Remembers the tree's props as drawn (and what each card says), what a hover's answer is built on; gives them back. */
export function keepRows(props: RowsProps, facts: Omit<CardFacts, 'now'>): RowsProps {
  Object.assign(last, { props, facts })
  return props
}

/**
 * The tree's next props with one card more, for the posting Client alone; nothing when there is no card to give.
 * Only a row the tree drew is read: a post naming any other path reads nothing.
 */
export async function hoverAnswer(id: string, at: { read: () => Promise<Peek | undefined>; now: number }): Promise<{ props?: RowsProps }> {
  if (last.props === null || !last.props.rows.some(row => row.id === id)) return {}
  const peek = await at.read()
  if (peek === undefined || last.props === null) return {}
  const props = { ...last.props, cards: { ...last.props.cards, [id]: cardLines(peek, { now: at.now, cost: last.facts.costOf(id), isInside: last.facts.isInside(id), ...(last.facts.editor ? { editor: last.facts.editor } : {}) }) } }
  last.props = props
  return { props }
}
