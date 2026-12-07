// The Ideas pane `/mine` fills: a head (Svg on the desktop, a label line in text elsewhere), then one
// row per idea (framed on the terminal, set apart by space on the desktop), or per local candidate when the
// model's answer was unusable. A rule row saves through reflect's own card; the other kinds copy their text.

import type { ElementConstructor, Elements, RenderElement, RenderSurface, SvgProps } from 'claude-code'

import type { Candidate, Idea, IdeasView } from '../types'
import type { Look } from './card'
import { headSvg } from './ideas-svg'
import { paneMotion } from './kit/moving'
import { mineWords, plainTool } from './mine-words'
import { MAX_CHATS } from './transcripts'
import { TERMINAL, palette } from './theme'
import type { Palette } from './theme'

export type RowState = 'waiting' | 'known' | 'saved' | undefined

export type PaneActions = { save: (i: number) => void; copy: (i: number, surface: RenderSurface) => void; again: () => void }

export type PaneInput = { view: IdeasView; states: RowState[]; copied: string | null; on: PaneActions }

// Called as a function, not through JSX, the Svg takes its `key` among its props as Box and Button do.
type Ui = Pick<Elements['terminal'], 'Box' | 'Text' | 'Button'> & { Svg?: ElementConstructor<SvgProps & { key?: string }> }
type Level = 'hi' | 'mid' | 'lo'
// A pane has no card frame of its own: its head is as wide as the body. A desktop pane reports about 9 px a
// column (a 365 px body reads 40), wider than the reply column.
const PX_PER_COLUMN = 9
const MIN_WIDTH = 300
const HEAD_KEY = 'ideas-head'
/** The pane's drawing on the desktop (kit/moving.ts): reset as `/mine` opens the pane, so it cascades in each time. */
export const motion = paneMotion()
/** How a surface colours: its words by the app's theme keys on both, the desktop's drawings by the palette. */
type Ink = { ui: Ui; p: Palette; isDesktop: boolean }

// Words take the app's own ink on both surfaces (DESIGN.md §0.1, rule A): a palette hex is one theme's neutral and
// reads wrong when the app's theme is the other one; only the drawings carry the palette.
function tone(level: Level): { dimColor?: boolean } {
  return level === 'lo' ? { dimColor: true } : {}
}

/** The kind label: quiet ink, no colour of its own. */
const tag = (ink: Ink, label: string): RenderElement => ink.ui.Text({ ...tone('lo'), children: [`${label} · `] })

function headOf(view: IdeasView): { headline: string; meta: string } {
  const says = mineWords()
  const { read, partial, skipped } = view.scan
  const meta = [says.read(read), ...(partial > 0 ? [says.partial(partial)] : []), ...(skipped > 0 ? [says.unread(skipped)] : [])].join(' · ')
  if (view.status === 'reading') return { headline: says.reading(MAX_CHATS), meta: '' }
  if (view.status === 'thinking') return { headline: says.thinking, meta }
  if (view.failure === 'read') return { headline: says.unreadable, meta: '' }
  if (!view.scan.hasFolder || view.scan.read === 0) return { headline: says.noChats, meta: view.scan.hasFolder ? meta : '' }
  if (view.ideas.length > 0) return { headline: says.ideasHead(view.ideas.length), meta }
  if (view.failure === 'model' && view.candidates.length > 0) return { headline: says.failedHead(view.candidates.length), meta }
  return { headline: says.empty(view.scan.read), meta }
}

function head(ink: Ink, view: IdeasView, columns: number): RenderElement {
  const { headline, meta } = headOf(view)
  const eyebrow = mineWords().eyebrow
  const isLoading = view.status !== 'done'
  if (ink.isDesktop && ink.ui.Svg) {
    const width = Math.max(MIN_WIDTH, columns * PX_PER_COLUMN)
    const art = headSvg(width, { eyebrow, headline, meta, isLoading }, ink.p)
    const alt = [`${eyebrow}: ${headline}`, ...(meta ? [meta] : [])].join(', ')
    return ink.ui.Svg({ key: HEAD_KEY, ...motion.pic(HEAD_KEY, { source: art.source, alt, width, height: art.height }) })
  }
  const { Box, Text } = ink.ui
  return Box({ flexDirection: 'column', children: [
    Text({ children: [Text({ bold: true, children: [eyebrow] }), Text({ dimColor: true, children: [meta ? `  ${meta}` : ''] })] }),
    Text({ bold: true, wrap: 'wrap', children: [isLoading ? `◐ ${headline}` : headline] }),
  ] })
}

function action(ink: Ink, c: PaneInput, i: number): RenderElement {
  const says = mineWords()
  const idea = c.view.ideas[i] as Idea
  const state = c.states[i]
  // Keyed by the idea's text, its identity here, and labelled the same in every state: a desktop replays a press
  // after waking only onto a button of that key whose label did not change (kit/press.tsx), and a new /mine run
  // replaces the list, so an index would land the press on another idea.
  if (idea.type !== 'rule') {
    const copy = ink.ui.Button({ key: `idea-copy:${idea.text}`, label: says.copy, plain: true, dimColor: true, onPress: press => c.on.copy(i, press.surface) })
    if (c.copied !== idea.text) return copy
    return ink.ui.Box({ flexDirection: 'row', gap: 1, alignItems: 'center', children: [ink.ui.Text({ ...tone('lo'), children: [says.copied] }), copy] })
  }
  // A verb that is the row's one action is a grey pill (DESIGN.md §0.6); Copy stays a quiet plain button.
  if (state === undefined) return ink.ui.Button({ key: `idea-save:${idea.text}`, label: says.save, variant: 'secondary', onPress: () => c.on.save(i) })
  const text = { waiting: says.waiting, known: says.known, saved: says.saved }[state]
  const check = ink.ui.Text({ color: TERMINAL.ok, children: ['✓'] }) // the result itself: the one place Moss stays
  return ink.ui.Text({ ...tone('mid'), children: [check, ` ${text}`] })
}

// The terminal frames each row; the desktop sets rows apart by space (the pane's gap), not boxes.
function frame(ink: Ink, o: { key: string; children: RenderElement[] }): RenderElement {
  if (ink.isDesktop) return ink.ui.Box({ key: o.key, flexDirection: 'column', children: o.children })
  return ink.ui.Box({ key: o.key, flexDirection: 'column', paddingX: 1, borderStyle: 'round', borderDimColor: true, children: o.children })
}

function ideaRow(ink: Ink, c: PaneInput, i: number): RenderElement {
  const { Box, Text } = ink.ui
  const idea = c.view.ideas[i] as Idea
  const says = mineWords()
  return frame(ink, { key: `idea:${idea.text}`, children: [
    Text({ wrap: 'wrap', children: [tag(ink, says.type[idea.type]), Text({ bold: true, ...tone('hi'), children: [idea.text] })] }),
    Text({ wrap: 'wrap', ...tone('mid'), children: [idea.why] }),
    Box({ flexDirection: 'row', gap: 1, flexWrap: 'wrap', alignItems: 'center', children: [
      Text({ ...tone('lo'), children: [says.seen(idea.count, idea.chats)] }), Box({ flexGrow: 1 }), action(ink, c, i),
    ] }),
  ] })
}

function candidateRow(ink: Ink, cand: Candidate, i: number): RenderElement {
  const says = mineWords()
  return frame(ink, { key: `cand:${i}`, children: [
    ink.ui.Text({ wrap: 'wrap', children: [tag(ink, says.kind[cand.kind]), ink.ui.Text({ ...tone('hi'), children: [cand.kind === 'held' ? plainTool(cand.sample) : cand.sample] })] }),
    ink.ui.Text({ ...tone('lo'), children: [says.seen(cand.count, cand.chats)] }),
  ] })
}

function body(ink: Ink, c: PaneInput): RenderElement[] {
  const { view } = c
  if (view.status !== 'done') return []
  const says = mineWords()
  if (view.ideas.length > 0) return view.ideas.map((_, i) => ideaRow(ink, c, i))
  const again = (label: string) => ink.ui.Box({ flexDirection: 'row', children: [ink.ui.Button({ key: 'mine-again', label, variant: 'secondary', onPress: c.on.again })] })
  if (view.failure === 'model' && view.candidates.length > 0) {
    const note = ink.ui.Text({ wrap: 'wrap', ...tone('mid'), children: [says.failed] })
    return [note, ...view.candidates.map((cand, i) => candidateRow(ink, cand, i)), again(says.tryAgain)]
  }
  return [again(view.failure === 'read' ? says.tryAgain : says.again)]
}

export function ideasPane(ui: Ui, c: PaneInput, look: Look & { surface: RenderSurface }): RenderElement {
  const ink: Ink = { ui, p: palette(look.isLight), isDesktop: look.surface === 'desktop' && ui.Svg !== undefined }
  return ui.Box({ key: 'reflect:ideas', flexDirection: 'column', gap: 1, children: [head(ink, c.view, look.columns), ...body(ink, c)] })
}
