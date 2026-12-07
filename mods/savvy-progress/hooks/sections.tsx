import { crewedOf } from './chats'
import { t } from './i18n'
import { HOME_LOOK } from './mood-svg'
import type { HomeMark } from './mood-svg'
import { HERO_CRAB, heroCrabSvg } from './pane-svg'
import { headOf } from './pane-data'
import type { PaneData } from './pane-data'
import { picture } from './pane-motion'
import type { Ui } from './rows'
import type { FileRefs } from './rows'

// The panel's parts around the rows: the head that answers "who is doing what" in one sentence, the attention line,
// the group labels and the empty state. Every word is native text on both surfaces; the only drawing is the crab.

/** The pane's room: px across on the desktop (`W`, and `inner` inside a card), cells on the terminal. */
export type Layout = { isDesktop: boolean; W: number; inner: number; cols: number }

export type PaneHandlers = {
  onToggle: (id: string) => void
  /** Opens one agent's card (never closes it). */
  onLook: (id: string) => void
  /** Shows one agent's task text whole, or cut short again. */
  onBrief: (id: string) => void
  /** Shows one agent's report whole, or folds it again. */
  onReport: (id: string) => void
  onSend: (id: string, text: string) => void
  onStop: (id: string) => void
  /** Opens one agent's whole step-by-step log, or folds it back to its latest steps. */
  onLog: (id: string) => void
  /** Touched files as names that open and preview (kit/file-ref.tsx); absent, as links. */
  files?: FileRefs
  /** Opens or folds the quiet list of other chats. */
  onChats: () => void
  onNewTask: () => void
  onCancelTask: () => void
  onPickType: (name: string) => void
  onStartTask: (text: string) => void
}

/** What a part of the panel draws from: the data, the room and the handlers, in one. */
export type PaneView = { d: PaneData; layout: Layout; on: PaneHandlers }

/** The home crab in words, for a drawing's alt text: "Pip, napping". */
const homeAlt = (home: HomeMark): string => `${HOME_LOOK.name}, ${t().crab.moods[home.mood]}`

/**
 * The first lines: how many helpers there are and what they do, said once; the plan step they serve; what they
 * used, each number with its word. "New task" sits at the right of the first line.
 */
export function headTree(ui: Ui, view: PaneView) {
  const { Box, Button, Text } = ui
  const { d, on } = view
  const head = headOf(d)
  const isDrafting = d.panel.draft?.isOpen === true
  return (
    <Box key="head" flexDirection="column" rowGap={view.layout.isDesktop ? 1 : 0}>
      {/* In a narrow pane "New task" wraps under the sentence rather than squeezing it into a thin column. */}
      <Box flexDirection="row" flexWrap="wrap" justifyContent="space-between" alignItems="flex-start" columnGap={2} rowGap={1}>
        <Box flexShrink={1}><Text size="heading" weight="semibold">{head.title}</Text></Box>
        <Box flexShrink={0}><Button key="new-task" plain dimColor={isDrafting} label={`＋ ${t().newTask}`} onPress={on.onNewTask} /></Box>
      </Box>
      {head.why ? <Text>{head.why}</Text> : null}
      {head.handed ? <Text dimColor>{head.handed}</Text> : null}
      {head.spent ? factsRow(ui, { key: 'spent', lead: head.spent.lead, facts: head.spent.facts }) : null}
    </Box>
  )
}

/** One agent that needs a look, under the head: its name and why, then "Bak" to open its card. */
export function attentionTree(ui: Ui, view: PaneView) {
  const { Box, Button, Text } = ui
  const att = view.d.attention
  if (!att) return null
  return (
    <Box key="attention" flexDirection="row" justifyContent="space-between" alignItems="flex-start" columnGap={2}>
      <Box flexShrink={1}>
        {/* Rule A: the name strong, the state word alone in its colour, the task quiet. */}
        <Text>
          <Text bold>{att.name}</Text>
          <Text color={att.role === 'warn' ? 'warning' : 'error'}>{` ${att.reason}`}</Text>
          <Text dimColor>{` · ${att.title}`}</Text>
        </Text>
      </Box>
      <Box flexShrink={0}><Button key={`look-${att.agentId}`} plain label={t().look} onPress={() => view.on.onLook(att.agentId)} /></Box>
    </Box>
  )
}

/**
 * Facts as quiet labels with plain values, side by side; a narrow pane wraps them as whole facts, never mid-fact:
 * "Bu ajanlar:  süre 16:19:44  maliyet ≈$243,6  token 637,1M". A fact with no label is its value alone.
 */
export function factsRow(ui: Ui, o: { key: string; lead?: string; facts: [string, string][] }) {
  const { Box, Text } = ui
  return (
    <Box key={o.key} flexDirection="row" flexWrap="wrap" columnGap={2}>
      {o.lead ? <Text key="lead" dimColor>{`${o.lead}:`}</Text> : null}
      {o.facts.map(([label, value], i) => (
        <Text key={`fact-${i}`}>{label ? <Text dimColor>{`${label} `}</Text> : null}<Text>{value}</Text></Text>
      ))}
    </Box>
  )
}

/** A group's label: quiet, sentence case, no count (the head said the counts once). */
export function sectionHead(ui: Ui, label: string) {
  const { Text } = ui
  return <Text key={`h-${label}`} dimColor weight="semibold">{label}</Text>
}

/** Nothing launched yet: the home crab, a title, one sentence and one action (DESIGN.md §4). */
export function emptyTree(ui: Ui, view: PaneView) {
  const { Box, Button, Text } = ui
  const { layout, on } = view
  const home = view.d.home
  const s = t()
  const crab = layout.isDesktop && picture(ui, { key: 'crab', at: 'hero-crab', pic: { source: heroCrabSvg(home), alt: homeAlt(home), width: HERO_CRAB.w, height: HERO_CRAB.h } })
  return (
    <Box key="empty" flexDirection="row" columnGap={2} alignItems="center">
      {crab}
      <Box flexDirection="column" rowGap={1} flexShrink={1}>
        <Text size="heading" weight="semibold">{crewedOf(view.d.chats).length > 0 ? s.chats.emptyHere : s.emptyTitle}</Text>
        <Text dimColor>{s.empty}</Text>
        <Box flexDirection="row"><Button key="new-task" variant="primary" label={`＋ ${s.newTask}`} onPress={on.onNewTask} /></Box>
      </Box>
    </Box>
  )
}
