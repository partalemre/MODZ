// MODZ kit — a turn's name for the person, from the text that started it. When the app itself starts a turn (a
// helper or a background command finished, a scheduled check-in, a CI event, a slash command) that text is the
// engine's markup, never words to show: it becomes a plain name. A person's own words come back as they are, so a
// name already made plain, or a person's text cut short, reads the same when it is named again.
import type { Lang } from './lang'

/** The app's own tags: a text that opens with one of these the app wrote, never the person (pasted HTML or XML of
 * their own, `<v-app>`, `<user_profile>`, stays theirs). replay-theater's transcript reader skips the same ones. */
export const ENGINE_TAGS: readonly string[] = [
  'task-notification', 'system-reminder', 'command-name', 'command-message', 'command-args', 'local-command-stdout',
  'local-command-stderr', 'local-command-caveat', 'ci-monitor-event', 'side-sessions-event', 'scheduled-task',
  'ide_opened_file', 'ide_selection', 'bash-input', 'bash-stdout', 'bash-stderr', 'user-prompt-submit-hook',
  'persisted-output', 'tool_use_error',
]
// The exact line the app writes before a notice; "[SYSTEM NOTIFICATION] gibi bir yazı" is the person's.
const NOTICE_LINE = '[SYSTEM NOTIFICATION - NOT USER INPUT]'
const ENGINE_OPEN = new RegExp(`^<(?:${ENGINE_TAGS.join('|')})(?=[\\s>/]|$)`)
// A notification is short; only its head is searched, so a huge pasted text costs nothing.
const SCAN_CHARS = 8192
const SUMMARY = /<summary>([^<]*)<\/summary>/
const COMMAND = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/
// Real summaries: `Agent "X" finished`, `Agent "X" was stopped by Claude`, `Agent "X" is waiting on …`,
// `Background command "X" completed (exit code 0)`, `… failed with exit code 1`, `… failed: …`, `… was stopped`.
// The greedy name keeps a quote inside the description.
const HELPER = /^Agent "(.+)" (?:was )?(\w+)/
const JOB = /^Background command "(.+)" (?:was )?(\w+)/
const EXIT = /exit code (\d+)/
const FAILED = /^(failed|errored|crashed)$/
const STOPPED = /^(stopped|killed|cancelled|canceled)$/
const DONE = /^(finished|completed|done)$/
const ENTITIES: Readonly<Record<string, string>> = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'" }

type Entry = readonly [string, string]

const SAID = {
  helperDone: ['Helper finished: {x}', 'Yardımcı bitti: {x}'],
  helperFailed: ['Helper failed: {x}', 'Yardımcı başarısız oldu: {x}'],
  helperStopped: ['Helper stopped: {x}', 'Yardımcı durduruldu: {x}'],
  helperNews: ['News from a helper: {x}', 'Yardımcıdan haber: {x}'],
  jobDone: ['Background job finished: {x}', 'Arka plan işi bitti: {x}'],
  jobFailed: ['Background job failed: {x}', 'Arka plan işi başarısız oldu: {x}'],
  jobStopped: ['Background job stopped: {x}', 'Arka plan işi durduruldu: {x}'],
  command: ['{x} command', '{x} komutu'],
  automatic: ['Automatic turn', 'Otomatik tur'],
} as const satisfies Record<string, Entry>

const say = (entry: Entry, lang: Lang, name = ''): string => entry[lang === 'tr' ? 1 : 0].replace('{x}', name.trim())
const decoded = (text: string): string => text.replace(/&(lt|gt|amp|quot|#39);/g, code => ENTITIES[code] ?? code)

// Every name this file gives, in both languages, so a drawing can tell it from words the person typed.
const NAMED = new RegExp(`^(?:${Object.values(SAID).flatMap(entry => [...entry]).map(form => form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\{x\\}', '.+')).join('|')})$`)

/** Whether the text opens with one of the app's own tags. */
export const hasEngineTag = (text: string): boolean => ENGINE_OPEN.test(text.trimStart())

/** Whether the app, not the person, wrote this text: it opens with one of the app's own tags or its notice line. */
export const isMachineText = (text: string): boolean => hasEngineTag(text) || text.trimStart().startsWith(NOTICE_LINE)

/** Whether `name` is one this file gives (shown plain), not a person's words (shown quoted). */
export const isTurnName = (name: string): boolean => NAMED.test(name)

function helperEntry(verb: string): Entry {
  if (FAILED.test(verb)) return SAID.helperFailed
  if (STOPPED.test(verb)) return SAID.helperStopped

  // A helper that has not finished ("is waiting on its own background work") is news, not an ending.
  return DONE.test(verb) ? SAID.helperDone : SAID.helperNews
}

function jobEntry(verb: string, summary: string): Entry {
  const code = summary.match(EXIT)?.[1]
  if (FAILED.test(verb) || (code !== undefined && code !== '0')) return SAID.jobFailed

  return STOPPED.test(verb) ? SAID.jobStopped : SAID.jobDone
}

// A helper or background command, from the notification's one-line summary; null for any other summary.
function summaryName(summary: string, lang: Lang): string | null {
  const helper = summary.match(HELPER)
  if (helper !== null) return say(helperEntry(helper[2] as string), lang, decoded(helper[1] as string))
  const job = summary.match(JOB)

  return job === null ? null : say(jobEntry(job[2] as string, summary), lang, decoded(job[1] as string))
}

// A chat started from another chat opens with that chat's background under the app's own heading, then "Task:" and
// the request. The heading named the turn ("Background (from the session that started this one):" on the Restore
// points page, seen 2026-12-08): the request is the name.
const HANDED = /^\s*Background \(from the session that started this one\):[\s\S]*?\n\s*Task:[ \t]*\n/

// The app's own notes to Claude, wrapped around a prompt: never the person's words.
const REMINDER = /^\s*(<system-reminder>[\s\S]*?<\/system-reminder>\s*)+/

// A message from another chat arrives wrapped by the app, its opening tag on a line of its own and maybe after the
// app's own line: the wrapper named the turn on Restore points and Watch last turn (seen 2026-12-08). The rest of the
// opening line is the tag, so a label kept cut inside it ("from-name=\"Modz tanıtım fi…") has no words of the person.
const RELAYED = /^\s*(?:Another Claude session sent a message:\s*)?<cross-session-message from="[^\n]*(?:\n|$)/
// The message's own words end at the app's notice about others' Artifact content or at the closing tag.
const RELAYED_ENDS = ['<artifact-content-authored-by-others', '</cross-session-message>']

/** The words another chat sent, or null when the text is not such a message ('' when it sent none). */
export function relayedWords(text: string): string | null {
  const opening = text.match(RELAYED)?.[0]
  if (opening === undefined) return null
  const body = text.slice(opening.length)
  const end = Math.min(...RELAYED_ENDS.map(mark => body.indexOf(mark)).filter(at => at >= 0), body.length)

  return body.slice(0, end).trim()
}

/** The plain name of a turn: "Helper finished: …", "/skin command", "Automatic turn", or the person's own text. */
export function turnName(text: string, lang: Lang): string {
  // A note the app puts before the person's words (the list of linked chats, in a chat started from another) is not
  // the turn: with it in front the first turn of such a chat was named "Automatic turn" (seen 2026-12-08).
  const unreminded = text.replace(REMINDER, '')
  const relayed = relayedWords(unreminded)
  const own = relayed ?? unreminded
  if (own.trim() !== '' && !isMachineText(own)) return own.replace(HANDED, '')
  if (relayed === null && !isMachineText(text)) return text.replace(HANDED, '')
  const head = text.slice(0, SCAN_CHARS)
  const command = head.match(COMMAND)
  if (command !== null) return say(SAID.command, lang, `/${command[1]}`)
  const summary = head.match(SUMMARY)?.[1]
  const named = summary === undefined ? null : summaryName(summary.trim(), lang)

  return named ?? say(SAID.automatic, lang)
}
