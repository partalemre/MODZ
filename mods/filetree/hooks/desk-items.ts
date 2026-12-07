// What the desktop Files page lists above the tree, as plain data (desk-lists.tsx draws it): the files Claude
// touched this turn, the files changed since the last saved version, what "Find a file" matched. Each is a file the
// person can open and hover. Also which of them get a hover card read (peekPaths) and the tree rows' card lines.
import { footOf } from './kit/file-ref'
import type { FileTree, TouchRole, TurnLog } from '../types'
import { costText } from './costtext'
import { deskWords } from './desk-words'
import { peekCard, type Peek } from './kit/file-peek'
import { baseName, relDir } from './now'
import { visibleRows } from './tree'

// `cost`: what reading it this turn took of the chat's memory, written out (costtext.ts).
export type FileItem = { id: string; name: string; dir: string; did: string; diff?: [number, number]; cost?: string }

// Lists are short by nature; past these the rest is in the tree.
export const LIST_MAX = { touched: 20, changed: 30, found: 20 } as const
// The tree's file rows that carry a hover card: the first ones shown.
const TREE_CARDS = 20

function itemOf(t: FileTree, id: string, did: string): FileItem {
  const diff = t.diff[id]
  return { id, name: baseName(id), dir: relDir(id, t.root), did, ...(diff && (diff[0] || diff[1]) ? { diff } : {}) }
}

/** This turn's files, newest first, each once with the strongest thing done to it. */
export function touchedItems(t: FileTree, turn: TurnLog): FileItem[] {
  const rank: Record<TouchRole, number> = { read: 0, edit: 1, commit: 2 }
  const best = new Map<string, TouchRole>()
  // Newest first; touches made in the same moment keep the order they came in, the later one first.
  const newest = turn.touches.map((touch, i) => ({ touch, i })).sort((a, b) => b.touch.at - a.touch.at || b.i - a.i).map(x => x.touch)
  for (const touch of newest) {
    const was = best.get(touch.id)
    if (was === undefined || rank[touch.role] > rank[was]) best.set(touch.id, touch.role)
  }
  // The file Claude is on right now is said in the present ("reading"), the rest as done.
  const liveId = turn.isRunning ? newest[0]?.id : undefined
  const w = deskWords()
  return [...best].slice(0, LIST_MAX.touched).map(([id, role]) => {
    const cost = turn.costs?.[id]
    return { ...itemOf(t, id, (id === liveId ? w.doing : w.did)[role]), ...(cost ? { cost: w.tokens(costText(cost)) } : {}) }
  })
}

/** The files git says changed since the last saved version: a mark with nothing marked under it is a file. */
export function changedItems(t: FileTree): FileItem[] {
  const marked = Object.keys(t.git).filter(id => id !== t.root && !t.untrackedDirs.includes(id) && !t.ignored.includes(id))
  const dirs = new Set(marked.flatMap(id => marked.filter(other => other.startsWith(`${id}/`)).length > 0 ? [id] : []))
  return marked.filter(id => !dirs.has(id)).sort().slice(0, LIST_MAX.changed).map(id => itemOf(t, id, ''))
}

/** The files "Find a file" matched, as the filtered tree shows them. */
export function foundItems(t: FileTree): FileItem[] {
  if (!t.query.trim()) return []
  return visibleRows(t).filter(r => r.node.kind !== 'dir').slice(0, LIST_MAX.found).map(r => itemOf(t, r.node.id, ''))
}

/** The files whose hover cards are read: the lists first, then the tree's first file rows. */
export function peekPaths(t: FileTree, turn: TurnLog): string[] {
  const listed = [...touchedItems(t, turn), ...changedItems(t), ...foundItems(t)].map(item => item.id)
  const rows = visibleRows(t).filter(r => r.node.kind !== 'dir').slice(0, TREE_CARDS).map(r => r.node.id)
  return [...new Set([...listed, ...rows])]
}

// A tree row's card is shorter than a list's: it floats over the rows beneath.
const TREE_CARD_LINES = 5
// What a tree card holds around its lines: two border rows, then the path, the facts, a note and the foot.
const TREE_CARD_FRAME = 6
// A tree card's tallest.
export const TREE_CARD_ROWS = TREE_CARD_LINES + TREE_CARD_FRAME

/** A tree row's hover card as lines of text, for the rows module, which draws only Text. */
// `cost`: what Claude's reads of the file put into context ("≈740 token"), said in its card, not on its row.
// `isInside`: the file is in the session, so the app opens it in Claude; else the editor rule does (kit/file-side.ts).
export type CardAt = { now: number; cost?: string; isInside: boolean; editor?: string }

export function cardLines(peek: Peek, at: CardAt): string[] {
  const card = peekCard(peek, at.now)
  const facts = [card.facts, at.cost ?? ''].filter(Boolean).join(' · ')
  // Where it opens, said once, at the card's foot.
  const foot = footOf(peek.path, { isInside: at.isInside, ...(at.editor ? { editor: at.editor } : {}) }) ?? ''
  return [card.path, ...(facts ? [facts] : []), ...card.lines.slice(0, TREE_CARD_LINES), ...(card.note ? [card.note] : []), ...(foot ? [foot] : [])]
}

/** The cards of the tree's rows that have one. */
// What a tree card says about one file beyond its preview: its read cost, its side of the session.
export type CardFacts = { now: number; costOf: (id: string) => string; isInside: (id: string) => boolean; editor?: string }

export function treeCards(peeks: Record<string, Peek>, at: CardFacts & { ids: readonly string[] }): Record<string, string[]> {
  const facts = (id: string): CardAt => ({ now: at.now, cost: at.costOf(id), isInside: at.isInside(id), ...(at.editor ? { editor: at.editor } : {}) })
  return Object.fromEntries(at.ids.flatMap(id => (peeks[id] ? [[id, cardLines(peeks[id], facts(id))]] : [])))
}
