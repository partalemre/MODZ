import type { AgentRun } from '../types'
import { t } from './i18n'
import type { Ui } from './rows'
import { isWorking } from './crew-state'
import { fileLinkProps, type LinkAt } from './kit/file-links'
import { baseName, fileUrl, slashed } from './kit/os-path'

// The open card's plain answer to three questions a person asks of a helper: what is it for, where is
// its record kept, and does it learn. Said the same for every helper, with this one's own facts.

// The main conversation's own transcript, `<project>/<session>.jsonl`; set by the classic start hook.
let mainTranscript = ''

export const setMainTranscript = (path: string): void => {
  mainTranscript = path
}

/** Where Claude Code keeps a helper's whole record: `<project>/<session>/subagents/agent-<id>.jsonl`. */
export const agentLogPath = (transcript: string, agentId: string | undefined): string =>
  transcript.endsWith('.jsonl') && agentId ? `${transcript.slice(0, -'.jsonl'.length)}/subagents/agent-${agentId}.jsonl` : ''

const linkOf = (path: string): string => `[${baseName(path)}](<${fileUrl(encodeURI(slashed(path)))}>)`

// The helper's own record as a link; a press opens it by the owner's rule where the page gives a way (kit/file-links.ts).
function logLink(ui: Ui, o: { key: string; text: string; links?: LinkAt }) {
  return <ui.Markdown key={o.key} dimColor text={o.text} {...(o.links ? fileLinkProps(o.text, o.links) : {})} />
}

/** How many files the helper wrote or changed: what outlives it. */
const writtenOf = (a: AgentRun): number => (a.files ?? []).filter(file => file.edits > 0).length

/** `planSaid`: the step the page's head already names for the helpers at work; a working one's card does not repeat it. */
export function aboutTree(ui: Ui, a: AgentRun, at: { planSaid?: string; links?: LinkAt } = {}) {
  const { planSaid } = at
  const { Box, Text, Markdown } = ui
  if (a.isMain === true) return null
  const s = t()
  const step = a.planStep
  const why = step === undefined ? s.aboutForRequest : s.rowPlan(step.at, step.of, step.subject)
  const path = agentLogPath(mainTranscript, a.agentId)
  const line = (label: string, text: string) => (
    <Text wrap="wrap"><Text dimColor>{`${label}: `}</Text><Text>{text}</Text></Text>
  )
  return (
    <Box key={`about-${a.id}`} flexDirection="column" rowGap={0}>
      {isWorking(a) && step !== undefined && step.subject === planSaid ? null : line(s.aboutWhy, why)}
      {path !== '' && Markdown ? logLink(ui, { key: `about-log-${a.id}`, text: `${s.aboutLog}: ${s.aboutLogText}: ${linkOf(path)}`, ...(at.links ? { links: at.links } : {}) }) : null}
      {line(s.aboutLearns, s.aboutLearnsText(writtenOf(a)))}
    </Box>
  )
}
