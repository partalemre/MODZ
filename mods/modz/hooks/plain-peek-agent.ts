// A detail card for a helper agent's call (Agent, Task): who it was (its kind, its model and thinking level in plain
// words), its task, how it ended and with what words, how long it took, how many steps and what it cost. The cost
// and the thinking level are what savvy-progress keeps of the run, when it keeps one; the rest is the call's own.
import type { Lang } from './kit/lang'
import type { Kind } from './kit/plain-kind'
import { cut, fieldsOf, linesOf, outputOf, textOf, wrapped } from './plain-peek-util'
import type { Peek, PeekEnd, PeekLine } from './plain-peek'

/** What savvy-progress keeps of a helper's run, as far as the card reads it. */
export type AgentFacts = { model?: string; effort?: string; costUsd?: number }

const TASK_ROWS = 2
const REPORT_ROWS = 3
const MINUTE = 60_000

const WORDS = {
  en: {
    task: 'Task', report: 'It said', time: 'Time', steps: 'Steps', cost: 'Cost',
    efforts: { low: 'light thinking', medium: 'medium thinking', high: 'deep thinking', xhigh: 'very deep thinking', max: 'deepest thinking' } as Record<string, string>,
    minutes: (n: number) => (n < 1 ? 'under a minute' : `${n} min`),
  },
  tr: {
    task: 'Görevi', report: 'Söyledikleri', time: 'Süre', steps: 'Adım', cost: 'Maliyet',
    efforts: { low: 'az düşünme', medium: 'orta düşünme', high: 'derin düşünme', xhigh: 'çok derin düşünme', max: 'en derin düşünme' } as Record<string, string>,
    minutes: (n: number) => (n < 1 ? 'bir dakikadan az' : `${n} dk`),
  },
}

// "claude-opus-5-5" → "Opus 5.5", "sonnet" → "Sonnet": the family and its version, never the engine's id.
export function modelWords(id: string): string {
  const named = /(fable|mythos|opus|sonnet|haiku)(?:[-_ ](\d+)(?:[-_.](\d+))?)?/i.exec(id)
  if (named === null) return ''
  const family = `${(named[1] ?? '')[0]?.toUpperCase() ?? ''}${(named[1] ?? '').slice(1).toLowerCase()}`

  return [family, [named[2], named[3]].filter(Boolean).join('.')].filter(Boolean).join(' ')
}

const money = (usd: number, lang: Lang): string => `$${usd.toFixed(2).replace('.', lang === 'tr' ? ',' : '.')}`

// A fact as a labelled line: the label quiet, the words plain.
const fact = (label: string, text: string): PeekLine => ({ label, text, tone: 'plain' })

export function agentPeek(call: { input: unknown; output?: unknown }, lang: Lang, at: { kind: Kind; head: string; mark: string; end: PeekEnd; agent?: AgentFacts }): Peek {
  const words = WORDS[lang]
  const input = fieldsOf(call.input)
  const output = fieldsOf(call.output)
  const model = modelWords(textOf(output.resolvedModel) || at.agent?.model || textOf(input.model))
  const effort = words.efforts[at.agent?.effort ?? textOf(input.effort)] ?? ''
  const kind = textOf(input.subagent_type)
  const who = [kind === '' || kind === 'general-purpose' ? '' : kind, model, effort].filter(Boolean).join(' · ')
  const task = wrapped(textOf(input.description) || textOf(input.prompt).split('\n')[0] || '', TASK_ROWS).map((text): PeekLine => ({ text, tone: 'plain' }))
  const report = linesOf(outputOf(call.output).trim()).filter(line => line.trim() !== '').slice(0, REPORT_ROWS).map((text): PeekLine => ({ text: cut(text), tone: at.end === 'failed' ? 'error' : 'plain' }))
  const ms = typeof output.totalDurationMs === 'number' ? output.totalDurationMs : undefined
  const facts = [
    ms === undefined ? null : fact(words.time, words.minutes(Math.round(ms / MINUTE))),
    typeof output.totalToolUseCount === 'number' ? fact(words.steps, String(output.totalToolUseCount)) : null,
    at.agent?.costUsd === undefined ? null : fact(words.cost, money(at.agent.costUsd, lang)),
  ].filter((line): line is PeekLine => line !== null)
  const parts = [{ title: words.task, lines: task }, ...(report.length === 0 ? [] : [{ title: words.report, lines: report }]), ...(facts.length === 0 ? [] : [{ title: '', lines: facts }])]

  return { kind: at.kind, head: at.head, mark: at.mark, fact: who, end: at.end, parts }
}
