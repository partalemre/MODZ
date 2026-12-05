import type { ThemeKey } from 'claude-code'

import type { AgentRun } from '../types'
import { fmtTokens } from './format'
import { t } from './i18n'
import { filesMarkdown } from './log'
import { outsideWords } from './outside'
import type { OutsideView } from './outside'

// A courier's worker outside Claude, drawn the same way wherever its agent is shown (the Agents page row, its open
// card, its card in the conversation): a line under its name that says it is no Claude helper and where it runs
// ("↗ Claude dışında · Codex"), then its state in one sentence (unless the line beside the name says it), the tokens
// the worker itself used, and once it is done the file its command named as output, as a link that opens it.

type Ui = Record<string, any>

// Waiting on the person in the warning colour, a failure red; the rest in the text's own colour.
const TONE_KEY: Partial<Record<OutsideView['tone'], ThemeKey>> = { wait: 'warning', failed: 'error' }

// The report as a link that opens it (markdown: the desktop opens a file only from a link inside markdown); where
// there is no markdown, or the path is not absolute, the path itself as text.
function reportTree(ui: Ui, view: OutsideView, key: string) {
  const { Text } = ui
  if (view.report === undefined) return null
  const words = t().outside
  const link = filesMarkdown([view.report])
  if (ui.Markdown && link !== '') return <ui.Markdown key={key} dimColor text={`${view.reportLabel}: ${link}`} />
  return <Text key={key} dimColor>{`${view.reportLabel}: ${view.report}`}</Text>
}

/** The worker's state for the line beside a courier's name (the row says it there, not twice). */
export function outsideState(ui: Ui, a: AgentRun) {
  const { Text } = ui
  const view = outsideWords(a, t())
  if (view === undefined) return null
  const tone = TONE_KEY[view.tone]
  return <Text {...(tone === undefined ? {} : { color: tone })}>{view.short}</Text>
}

/**
 * Its state, its tokens and its report, one line each; null for an agent that is no courier. `isStateSaid`: the
 * line beside its name already says the state (an Agents page row), so it is not said again here.
 */
export function outsideTree(ui: Ui, a: AgentRun, key: string, isStateSaid = false) {
  const { Box, Text } = ui
  const view = outsideWords(a, t())
  if (view === undefined) return null
  const words = t().outside
  const tone = TONE_KEY[view.tone]
  return (
    <Box key={key} flexDirection="column">
      <Text dimColor>{`↗ ${words.mark} · ${view.app}`}</Text>
      {isStateSaid ? null : (
        <Text>
          <Text dimColor>{`${words.lead}: `}</Text>
          <Text {...(tone === undefined ? {} : { color: tone })}>{view.state}</Text>
        </Text>
      )}
      {isStateSaid && view.hint !== '' ? <Text dimColor>{view.hint}</Text> : null}
      {view.tokens === undefined ? null : <Text dimColor>{words.tokens(view.app, fmtTokens(view.tokens))}</Text>}
      {reportTree(ui, view, `${key}-report`)}
    </Box>
  )
}
