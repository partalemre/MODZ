// MODZ kit — a turn's name for the person, from the text that started it. When the app itself starts a turn (a
// helper or a background command finished, a scheduled check-in, a CI event, a slash command) that text is the
// engine's markup, never words to show: it becomes a plain name. A person's own words come back as they are, so a
// name already made plain reads the same when it is named again (rows kept from before are named as they are drawn).
import type { Lang } from './lang'

// The engine's tags all join two words (task-notification, system-reminder, ide_opened_file), and its first line
// holds the tag alone or the whole element; "<div> is off" or "<router-link> is broken" goes on in prose and stays
// the person's. A row kept from before may hold that first line only, or a cut one ("<task-notif…").
const ENGINE_OPEN = /^<([a-z]+[-_][\w-]*)([^>]*>)?/
const NOTICE = /^\[SYSTEM NOTIFICATION\b/i
const SUMMARY = /<summary>([\s\S]*?)<\/summary>/
const COMMAND = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/
// `Agent "Köy adları dalının denetimi" finished`, `Background command "…" completed (exit code 0)`; the greedy name
// keeps a quote inside the description.
const HELPER = /^Agent "(.+)" (\w+)/
const JOB = /^Background command "(.+)" (\w+)/
const EXIT = /exit code (\d+)/
const FAILED = /^(failed|killed|stopped|errored|crashed|timed)$/
const DONE = /^(finished|completed|done)$/

const SAID = {
  helperDone: ['Helper finished: {x}', 'Yardımcı bitti: {x}'],
  helperFailed: ['Helper failed: {x}', 'Yardımcı başarısız oldu: {x}'],
  helperNews: ['News from a helper: {x}', 'Yardımcıdan haber: {x}'],
  jobDone: ['Background job finished: {x}', 'Arka plan işi bitti: {x}'],
  jobFailed: ['Background job failed: {x}', 'Arka plan işi başarısız oldu: {x}'],
  command: ['{x} command', '{x} komutu'],
  automatic: ['Automatic turn', 'Otomatik tur'],
} as const

const say = (entry: readonly [string, string], lang: Lang, name = ''): string => entry[lang === 'tr' ? 1 : 0].replace('{x}', name.trim())

/** Whether the app, not the person, wrote this text (its markup, or a system notice). */
export function isMachineText(text: string): boolean {
  const first = text.trimStart().split('\n')[0]?.trim() ?? ''
  if (NOTICE.test(first)) return true
  const open = first.match(ENGINE_OPEN)
  if (open === null) return false
  const rest = first.slice(open[0].length).trim()

  return open[2] === undefined || rest === '' || rest.includes(`</${open[1]}>`)
}

// A helper that has not finished ("is waiting on its own background work") is news, not an ending.
function helperEntry(verb: string): readonly [string, string] {
  if (FAILED.test(verb)) return SAID.helperFailed

  return DONE.test(verb) ? SAID.helperDone : SAID.helperNews
}

// A finished helper or background command, from the notification's one-line summary; null for any other summary.
function summaryName(summary: string, lang: Lang): string | null {
  const helper = summary.match(HELPER)
  if (helper !== null) return say(helperEntry(helper[2] as string), lang, helper[1])
  const job = summary.match(JOB)
  if (job === null) return null
  const code = summary.match(EXIT)?.[1]
  const isFailed = FAILED.test(job[2] as string) || (code !== undefined && code !== '0')

  return say(isFailed ? SAID.jobFailed : SAID.jobDone, lang, job[1])
}

/** The plain name of a turn: "Helper finished: …", "/skin command", "Automatic turn", or the person's own text. */
export function turnName(text: string, lang: Lang): string {
  if (!isMachineText(text)) return text
  const command = text.match(COMMAND)
  if (command !== null) return say(SAID.command, lang, `/${command[1]}`)
  const summary = text.match(SUMMARY)?.[1]
  const named = summary === undefined ? null : summaryName(summary.trim(), lang)

  return named ?? say(SAID.automatic, lang)
}
