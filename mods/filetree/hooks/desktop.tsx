import type { ElementTable } from 'claude-code'

import type { FileTree } from '../types'
import { type CostRow, type Drawn, type GitRow, heroCard, type LegendItem, sectionLine, touchedCard } from './cards'
import { activityChip, footer } from './chrome'
import { costText, turnCost } from './costtext'
import { paneMotion } from './kit/moving'
import { heroOf, touchedRows } from './now'
import type { RowsProps } from './rows'
import { desktopRow, PX_PER_COL } from './rowspec'
import { heroInput, type Room, rowCtx, type Scene, treeWindow } from './scene'
import { mix, paletteOf, ROLE_INK, roleOfTone, shimmerTones } from './theme'
import { drawActions, drawFind, drawMore, type FilesActs } from './toolbar'
import { unsized } from './tree'
import { words } from './words'

type Ui = ElementTable<'desktop'>

const ROW_PX = 18
const MIN_SVG_W = 240
const MAX_SVG_W = 900
// Rows the desktop toolbar takes: its one line, and with "More" open the extra buttons and hint.
const TOOLBAR_ROWS = 3
const TOOLBAR_OPEN_ROWS = 9
const FOOTER_ROWS = 2
const MIN_BODY = 5
// What the tree header's three actions take, in either language, so the folder's name fits beside them; short of room they wrap under it.
const ACTIONS_PX = 260
const MIN_NAME_W = 90

function gitRowOf(t: FileTree): GitRow | null {
  if (!t.top || !t.branch) return null
  const [add, del] = t.diff[t.root] ?? [0, 0]
  const changed = (t.counts[t.root] ?? [0, 0, 0]).reduce((a, b) => a + b, 0)
  return { branch: t.branch.head, upstream: t.branch.upstream, ahead: t.branch.ahead, behind: t.branch.behind, changed, add, del }
}

// Saved versions not yet sent to the shared copy, or there and not yet brought in: a sentence, not "↑1".
function syncNote(ui: Ui, t: FileTree) {
  const b = t.top ? t.branch : null
  if (!b || (b.ahead === 0 && b.behind === 0)) return null
  const said = words()
  const parts = [b.ahead > 0 ? said.notSent(b.ahead, b.upstream) : '', b.behind > 0 ? said.notHere(b.behind) : '']
  return <ui.Text key="ft-sync" wrap="wrap">{parts.filter(Boolean).join(' · ')}</ui.Text>
}

// The note's rows and the gap above it, kept off the tree's room; a narrow pane may wrap it to a second line.
const syncRows = (t: FileTree): number => (t.top && t.branch && (t.branch.ahead > 0 || t.branch.behind > 0) ? 3 : 0)

// Shown once the session has read: this turn's count, and the session's when earlier turns read too.
function costRowOf(s: Scene): CostRow | null {
  const total = s.readTotal
  if (!total || total.reads === 0) return null
  const turn = turnCost(s.turn)
  return { turn: turn ? costText(turn) : null, session: total.reads > (turn?.reads ?? 0) ? costText(total) : null }
}

// Only the colors the view shows right now get a legend entry.
function legendOf(s: Scene, git: GitRow | null): LegendItem[] {
  const tones = s.t.flashOn ? Object.values(s.t.flashTones).map(roleOfTone) : []
  // Once the turn ends and its lights fade, no row carries the read or edit colour: the legend stops naming them.
  // While it runs the entry stays, so the card does not grow and shrink with every read's 2.7 s light.
  const has = (role: 'read' | 'edit') => tones.includes(role) || (s.turn.isRunning && s.turn.touches.some(x => x.role === role))
  const { legend } = words()
  return [
    ...(has('read') ? [{ role: 'read' as const, label: legend.read }] : []),
    ...(has('edit') ? [{ role: 'edit' as const, label: legend.edit }] : []),
    ...(git?.changed ? [{ role: 'warn' as const, label: legend.warn }] : []),
  ]
}

// A saved version the card on top already names by its code (once the turn is over) is not said again in the
// footer (DESIGN.md §10.5); mid-turn the card moves on to the next step and the footer is where it stays said.
export const isSaidAbove = (s: Scene): boolean =>
  !s.turn.isRunning && s.latest?.kind === 'git commit' && s.latest.state === 'done' && s.turn.sha !== '' && s.latest.detail === s.turn.sha

// The pane's drawings on the desktop (kit/moving.ts): reset as the pane opens, so they cascade in each time.
export const motion = paneMotion()

// Opens the pane anew: its drawings cascade in again.
export function opening<T>(open: () => T): T {
  motion.reset()

  return open()
}

// The drawings above the tree, drawn at the pane's width. Each one's `shows` leaves out what reads put into
// context: that count climbs with every read, so it redraws the card without the sweep a real change gets.
function cardsOf(s: Scene, w: number) {
  const { t, look } = s
  const input = heroInput(s)
  const git = gitRowOf(t)
  const cost = costRowOf(s)
  const hero = heroOf(input)
  const legend = legendOf(s, git)
  const touchedList = touchedRows(input)
  const section = sectionLine({ label: words().allFiles, name: (t.top ? t.top : t.root).split('/').pop() ?? '' }, { look, w: w - ACTIONS_PX >= MIN_NAME_W ? w - ACTIONS_PX : w })
  return {
    hero: { drawn: heroCard(hero, { git, cost, legend }, { look, w }), shows: { hero, git, legend, isCounted: Boolean(cost?.turn), isSummed: Boolean(cost?.session), look, w } },
    touched: touchedList.length ? { drawn: touchedCard(touchedList, look, w), shows: { rows: touchedList.map(({ cost: c, ...row }) => ({ ...row, isCounted: c !== undefined })), look, w } } : null,
    section: { drawn: section },
  }
}

export function drawDesktop(ui: Ui, frame: { s: Scene; room: Room; home: JSX.Element | null }, act: FilesActs) {
  const { Box, Client, Svg } = ui
  const { s, room, home } = frame
  const { t, look } = s
  const pal = paletteOf(look.isLight)
  const { hero, touched, section } = cardsOf(s, Math.max(MIN_SVG_W, Math.min(MAX_SVG_W, room.width * PX_PER_COL)))
  const lines = (px: number) => Math.ceil(px / ROW_PX) + 1
  const toolRows = t.showTools ? TOOLBAR_OPEN_ROWS : TOOLBAR_ROWS
  const fixed = lines(hero.drawn.height) + syncRows(t) + (touched ? lines(touched.drawn.height) : 0) + lines(section.drawn.height) + toolRows + FOOTER_ROWS
  const ctx = rowCtx(s, room.width - 1, true)
  const win = treeWindow(s, Math.max(MIN_BODY, room.bodyRows - fixed), { toSpec: r => desktopRow(ctx, r), colors: { thumb: pal.lineStrong, track: pal.line, note: pal.lo } })
  const bar = win.bar ? { ...win.bar, isOverlay: true } : null
  if (t.showSize) act.sizes(unsized(t, win.rows))
  const chip = s.latest && !isSaidAbove(s) ? activityChip(ui, s.latest, { unicode: true, colorOf: tone => ROLE_INK[roleOfTone(tone)] }) : null
  // The full body width, so the cards end where the tree's right column does. A frame needs its box, so the
  // drawing's size goes with it; a narrower slot than the columns promise caps the frame's width, and the
  // drawing's viewBox scales it down inside instead of cutting it.
  const svg = (key: string, card: { drawn: Drawn; shows?: unknown }) => <Svg key={key} {...motion.pic(key, card.drawn, { shows: card.shows })} />
  const find = { onInput: act.find, onSubmit: act.jump }
  const rows = { rows: win.specs, active: t.cursor, activeBg: pal.line, hoverBg: mix(pal.line, pal.sheet, 0.5), tones: shimmerTones(pal, look.isLight), pointer: s.feel.pointer, ...(bar ? { bar } : {}) } satisfies RowsProps
  const tools = { t, act: act.tool, search: find }
  return (
    <Box flexDirection="column" gap={1} minHeight={Math.max(1, room.bodyRows)}>
      {home}
      {svg('ft-hero', hero)}{syncNote(ui, t)}
      {drawFind(ui, tools)}
      {touched ? svg('ft-touched', touched) : null}
      <Box flexDirection="column">
        <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="space-between">
          {svg('ft-section', section)}
          {drawActions(ui, tools)}
        </Box>
        {drawMore(ui, tools)}
        <Client key="rows" module="./rows.tsx" props={rows} />
      </Box>
      <Box flexGrow={1} />
      {footer(ui, s, chip) ?? <Box height={1} />}
    </Box>
  )
}
