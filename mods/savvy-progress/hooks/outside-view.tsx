import type { ThemeKey } from 'claude-code'

import type { AgentRun } from '../types'
import { fmtTokens } from './format'
import { t } from './i18n'
import { filesMarkdown } from './log'
import { outsideWords } from './outside'
import type { OutsideView } from './outside'

// A courier's worker outside Claude, drawn the same way wherever its agent is shown (the Agents page row, its open
// card, its card in the conversation): a mark beside the name that says it is no Claude helper, then its state in
// one sentence, the tokens the worker itself used, and its report as a link that opens the file.

type Ui = Record<string, any>

// Waiting on the person in the warning colour, a failure red; the rest in the text's own colour.
const TONE_KEY: Partial<Record<OutsideView['tone'], ThemeKey>> = { wait: 'warning', failed: 'error' }

/** The mark beside a courier's name: an arrow out and the words, so it never passes for a Claude helper. */
export function outsideMark(ui: Ui, a: AgentRun) {
  const { Text } = ui
  if (!a.outside) return null
  return <Text key="outside-mark" dimColor>{`↗ ${t().outside.mark}`}</Text>
}

// The report as a link that opens it (markdown: the desktop opens a file only from a link inside markdown); where
// there is no markdown, or the path is not absolute, the path itself as text.
function reportTree(ui: Ui, view: OutsideView, key: string) {
  const { Text } = ui
  if (view.report === undefined) return null
  const words = t().outside
  const link = filesMarkdown([view.report])
  if (ui.Markdown && link !== '') return <ui.Markdown key={key} dimColor text={`${words.report}: ${link}`} />
  return <Text key={key} dimColor>{`${words.report}: ${view.report}`}</Text>
}

/** Its state, its tokens and its report, one line each; null for an agent that is no courier. */
export function outsideTree(ui: Ui, a: AgentRun, key: string) {
  const { Box, Text } = ui
  const view = outsideWords(a, t())
  if (view === undefined) return null
  const words = t().outside
  const tone = TONE_KEY[view.tone]
  return (
    <Box key={key} flexDirection="column">
      <Text>
        <Text dimColor>{`${words.lead}: `}</Text>
        <Text {...(tone === undefined ? {} : { color: tone })}>{view.state}</Text>
      </Text>
      {view.tokens === undefined ? null : <Text dimColor>{words.tokens(view.app, fmtTokens(view.tokens))}</Text>}
      {reportTree(ui, view, `${key}-report`)}
    </Box>
  )
}
