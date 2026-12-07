// The Unused add-ons page: what the unused listings cost and what the person can do, in two plain sentences, then
// the heaviest few with their cost as a small bar; the long light tail stays folded behind a labelled button.
import type { Weight, Weights } from '../types'
import { WEIGHT_PANE } from './hub'
import { headed } from './upkeep-pane'
import { idleDays, IDLE_DAYS } from './weight'
import { unbroken, weightWords } from './upkeep-words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// `weights` is null until the first measure; `open` names the folds the person opened.
export type WeightView = {
  weights: Weights | null
  now: number
  open: readonly string[]
  onHome: () => void
  onCopy: (text: string, press: unknown) => unknown
  onFold: (key: string, isOpen: boolean) => void
}

export const TAIL_FOLD = 'weight-tail'
// How many show before the fold, and the bar's length in cells for the heaviest one.
const TOP = 8
const BAR_CELLS = 10
// The bar's column with two cells of air after it; the lines under a name start at the name.
const BAR_GAP = 2
const BAR_COLUMN = BAR_CELLS + BAR_GAP

type Say = ReturnType<typeof weightWords>

// At least one cell, so a light one still shows it costs something.
const bar = (tokens: number, most: number): string => {
  const full = Math.max(1, Math.round((tokens / Math.max(most, 1)) * BAR_CELLS))

  return '▇'.repeat(full)
}

function weightRow(ui: Ui, o: { view: WeightView; item: Weight; most: number; say: Say }) {
  const { Box, Button, Text } = ui
  const { item, say } = o
  const key = `weight-${item.kind}-${item.name}`
  const kind = item.kind === 'plugin' ? `${say.kinds.plugin} · ${say.skills(item.skills)}` : say.kinds.skill
  const idle = item.lastUsedAt === null ? say.never : say.idle(idleDays(item.lastUsedAt, o.view.now))
  const { disable } = item

  return (
    <Box key={key} flexDirection="column">
      <Box flexDirection="row">
        {/* The bar keeps its own column, so the names line up beside bars of any length. */}
        <Box width={BAR_COLUMN} flexShrink={0}>
          <Text mono dimColor>{bar(item.tokens, o.most)}</Text>
        </Box>
        <Box flexShrink={1} minWidth={0}>
          <Text bold>{unbroken(item.name)}</Text>
        </Box>
        <Box flexGrow={1} minWidth={1} />
        <Text>{say.tokens(item.tokens)}</Text>
      </Box>
      <Box paddingLeft={BAR_COLUMN}>
        <Text dimColor>{`${kind} · ${idle}`}</Text>
      </Box>
      {disable === null ? null : (
        <Box flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center" paddingLeft={BAR_COLUMN}>
          <Button key={`${key}-copy`} label={say.copy} plain dimColor onPress={(press: unknown) => o.view.onCopy(disable, press)} />
          <Text mono dimColor size="footnote">{disable}</Text>
        </Box>
      )}
    </Box>
  )
}

// One button per state, each its own key; the count is a sibling Text, never in the label.
function tailFold(ui: Ui, view: WeightView, rest: number, say: Say) {
  const { Box, Button, Text } = ui
  const isOpen = view.open.includes(TAIL_FOLD)

  return (
    <Box key="tail-fold" flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
      {isOpen
        ? <Button key="weight-tail-hide" label={say.hideAll} plain dimColor onPress={() => view.onFold(TAIL_FOLD, false)} />
        : <Button key="weight-tail-show" label={say.showAll} plain dimColor onPress={() => view.onFold(TAIL_FOLD, true)} />}
      {isOpen ? null : <Text dimColor>{say.more(rest)}</Text>}
    </Box>
  )
}

function weightBody(ui: Ui, view: WeightView, weights: Weights) {
  const { Text } = ui
  const say = weightWords()
  const most = weights.items[0]?.tokens ?? 0
  const isOpen = view.open.includes(TAIL_FOLD)
  const shown = isOpen ? weights.items : weights.items.slice(0, TOP)
  const rest = weights.items.length - TOP

  return [
    <Text key="lead">{say.lead(weights.items.length, IDLE_DAYS, say.total(weights.tokens))}</Text>,
    <Text key="what" dimColor>{say.what}</Text>,
    <Text key="heaviest" bold>{say.heaviest}</Text>,
    ...shown.map(item => weightRow(ui, { view, item, most, say })),
    ...(rest > 0 ? [tailFold(ui, view, rest, say)] : []),
    <Text key="how" dimColor>{say.how}</Text>,
  ]
}

export function weightTree(ui: Ui, view: WeightView) {
  const { Box, Text } = ui
  const say = weightWords()
  const { weights } = view
  let body = [<Text key="unread">{say.unread}</Text>]
  if (weights !== null) body = weights.items.length === 0 ? [<Text key="none">{say.none}</Text>] : weightBody(ui, view, weights)

  return headed(ui, <Box flexDirection="column" rowGap={1}>{body}</Box>, { pane: WEIGHT_PANE, onHome: view.onHome })
}
