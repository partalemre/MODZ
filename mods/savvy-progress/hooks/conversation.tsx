import type { AgentRun, ThreadTurn } from '../types'
import { breakable, briefFold, reportFold } from './finding'
import { t } from './i18n'
import { lookOf } from './identity'
import { stuckOf } from './insight'
import type { RowContext, Ui } from './rows'
import { toggleTree } from './toggle'
import { isWorking } from './crew-state'

// The open card's conversation, in two of its sections: the task it was handed (or the person's question), folded
// to its first lines, and what came back: its report drawn as markdown, folded at its first blocks, then each
// follow-up sent from the card with its answer. A line says it is on it while it works.

/** A section of the open card: a quiet heading over its body, the same on every section. */
export function sectionTree(ui: Ui, o: { key: string; title: string; body: unknown }) {
  const { Box, Text } = ui
  return (
    <Box key={o.key} flexDirection="column" rowGap={0}>
      <Text dimColor weight="semibold" size="footnote">{o.title}</Text>
      {o.body}
    </Box>
  )
}

// A fold's press, at the start of the line under what it folds; its label never changes, the arrow says the state.
const foldPress = (ui: Ui, o: { key: string; isOpen: boolean; onPress: () => void }) =>
  toggleTree(ui, { key: o.key, label: t().showAll, isOpen: o.isOpen, onPress: o.onPress })

/** "Görev" (or "Sen", for the person's own question): its first lines, and a press to read it whole. */
export function briefTree(ui: Ui, a: AgentRun, ctx: RowContext) {
  const { Box, Text } = ui
  if (!a.brief) return null
  const s = t()
  const isWhole = ctx.briefOpen === a.id
  const fold = briefFold(a.brief)
  const text = isWhole || !fold.isFolded ? a.brief : fold.text
  const body = (
    <Box flexDirection="column" rowGap={0}>
      <Text>{ctx.isDesktop ? breakable(text) : text}</Text>
      {fold.isFolded && foldPress(ui, { key: `brief-${a.id}`, isOpen: isWhole, onPress: () => ctx.onBrief(a.id) })}
    </Box>
  )
  return sectionTree(ui, { key: `brief-box-${a.id}`, title: a.isAsked ? s.you : s.brief, body })
}

// A run kept from before the card held a conversation still shows its answer.
export const turnsOf = (a: AgentRun): ThreadTurn[] =>
  a.thread ?? (a.answer && a.status === 'done' ? [{ from: 'agent', text: a.answer, at: a.endedAt ?? a.startedAt }] : [])

// An answer as markdown where the surface draws it; the last one folds at its first blocks until opened.
function answerTree(ui: Ui, a: AgentRun, o: { turn: ThreadTurn; key: string; isLast: boolean; ctx: RowContext }) {
  const { Box, Text } = ui
  const isWhole = o.ctx.reportOpen === a.id
  const fold = o.isLast ? reportFold(o.turn.text) : { text: o.turn.text, isFolded: false }
  const text = isWhole ? o.turn.text : fold.text
  const words = ui.Markdown ? <ui.Markdown key={`${o.key}-md`} text={text} /> : <Text>{text}</Text>
  if (!fold.isFolded) return words
  return (
    <Box key={o.key} flexDirection="column" rowGap={0}>
      {words}
      {foldPress(ui, { key: `report-${a.id}`, isOpen: isWhole, onPress: () => o.ctx.onReport(a.id) })}
    </Box>
  )
}

// The person's follow-up, and the agent's answer under its name; the first answer needs no name, the heading says it.
function turnTree(ui: Ui, a: AgentRun, o: { turn: ThreadTurn; i: number; isLast: boolean; ctx: RowContext }) {
  const { Box, Text } = ui
  const key = `turn-${o.i}`
  const answer = o.turn.from === 'agent' && answerTree(ui, a, { turn: o.turn, key: `${key}-words`, isLast: o.isLast, ctx: o.ctx })
  if (o.turn.from === 'agent' && o.i === 0) return <Box key={key} flexDirection="column">{answer}</Box>
  const who = o.turn.from === 'you' ? t().you : lookOf(a).name
  return (
    <Box key={key} flexDirection="column">
      <Text bold>{who}</Text>
      {answer || <Text>{o.ctx.isDesktop ? breakable(o.turn.text) : o.turn.text}</Text>}
    </Box>
  )
}

// It is on it after a follow-up the engine has not picked up yet, and while it runs with no step to show (the "now"
// says what it does once it has one).
// A courier's worker answers outside Claude: its row says its state, never that the helper "is answering".
const isAwaited = (a: AgentRun, turns: ThreadTurn[], isNowShown: boolean): boolean =>
  turns.at(-1)?.from === 'you' || (isWorking(a) && !isNowShown && a.outside === undefined)

function tailTree(ui: Ui, a: AgentRun, o: { turns: ThreadTurn[]; isNowShown: boolean; at: number }) {
  const { turns, isNowShown } = o
  const { Text } = ui
  const s = t()
  // A helper gone quiet is not answering: its silence is said where its state is.
  const isQuiet = stuckOf(a, o.at)?.isQuiet === true
  if (a.status !== 'failed' && !isQuiet && isAwaited(a, turns, isNowShown)) return <Text key="tail" color="claude">{`● ${s.answering(lookOf(a).name)}`}</Text>
  // The now line above already says how it ended ("Başarısız · şimdi"): said once.
  if (a.status !== 'failed' || isNowShown) return null
  return <Text key="tail" color="error">{`${s.cheerFailed} · ${a.endReason === 'aborted' ? s.aborted : s.failedNow}`}</Text>
}

/** What came back: the answers and the follow-ups in order, then the line that it is on it, or how it failed. */
export function answersTree(ui: Ui, a: AgentRun, ctx: RowContext & { isNowShown: boolean }) {
  const turns = turnsOf(a)
  const lastAgent = turns.map(turn => turn.from).lastIndexOf('agent')
  return [
    ...turns.map((turn, i) => turnTree(ui, a, { turn, i, isLast: i === lastAgent, ctx })),
    tailTree(ui, a, { turns, isNowShown: ctx.isNowShown, at: ctx.at }),
  ].filter(Boolean)
}
