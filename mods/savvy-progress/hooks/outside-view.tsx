import type { ThemeKey } from 'claude-code'

import type { AgentRun } from '../types'
import { fmtTokens } from './format'
import { t } from './i18n'
import { fileLinkProps, type LinkAt } from './kit/file-links'
import { filesMarkdown } from './log'
import { outsideWords } from './outside'
import type { OutsideView } from './outside'

// A courier's worker outside Claude, drawn the same way wherever its agent is shown (the Agents page row, its open
// card, its card in the conversation): one calm line under its name that says where it runs, so the person knows
// where to look ("↗ bu Mac'te, komut satırında (Codex); ChatGPT uygulamasında görünmez"), its state word at the end
// in its state colour (unless the line beside the name says it) with what else it may mean quietly under it, the
// tokens the worker itself used, and the file its
// command named as output, as a link that opens it: where the result will land while it works, the result once done.

type Ui = Record<string, any>

// Live work in the brand colour, waiting on the person in the warning colour, a failure red; the rest in the text's
// own ink (rule A: done is green only on its tick).
const TONE_KEY: Partial<Record<OutsideView['tone'], ThemeKey>> = { work: 'claude', wait: 'warning', failed: 'error' }

// The report as a link that opens it (markdown: the desktop opens a file only from a link inside markdown); where
// there is no markdown, or the path is not absolute, the path itself as text.
function reportTree(ui: Ui, view: OutsideView, at: { key: string; links?: LinkAt }) {
  const { Text } = ui
  const { key } = at
  if (view.reportPath === undefined) return null
  const link = filesMarkdown([view.reportPath])
  const text = `${view.reportLabel}: ${link}`
  // Inside the session the app opens it in Claude; outside, a press opens it by the editor rule (kit/file-links.ts).
  const press = at.links ? fileLinkProps(text, at.links) : {}
  if (ui.Markdown && link !== '') return <ui.Markdown key={key} dimColor text={text} {...press} />
  return <Text key={key} dimColor>{`${view.reportLabel}: ${view.reportName}`}</Text>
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
export type OutsideAt = { key: string; isStateSaid?: boolean; links?: LinkAt }

export function outsideTree(ui: Ui, a: AgentRun, at: OutsideAt) {
  const { Box, Text } = ui
  const { key } = at
  const isStateSaid = at.isStateSaid === true
  const view = outsideWords(a, t())
  if (view === undefined) return null
  const words = t().outside
  const tone = TONE_KEY[view.tone]
  return (
    <Box key={key} flexDirection="column">
      <Text wrap="wrap">
        <Text dimColor>{`↗ ${view.where}`}</Text>
        {isStateSaid ? null : <Text dimColor>{' · '}</Text>}
        {isStateSaid ? null : <Text {...(tone === undefined ? {} : { color: tone })}>{view.short}</Text>}
      </Text>
      {view.hint === '' ? null : <Text dimColor>{view.hint}</Text>}
      {view.tokens === undefined ? null : <Text dimColor>{words.tokens(view.app, fmtTokens(view.tokens))}</Text>}
      {reportTree(ui, view, { key: `${key}-report`, ...(at.links ? { links: at.links } : {}) })}
    </Box>
  )
}
