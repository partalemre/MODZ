import { LIVE_MS, leftOffStamp, spent, sumOf } from './build'
import { chatPlanOf, LIST_TOOL_NAMES } from './leftoff'
import type { ChatPlan } from './leftoff'
import { readLines } from './kit/slices'
import type { ReadRange } from './kit/slices'
import { sessionOf } from './scan'
import type { Chat, FileSum } from '../types'

// Each chat of a project with the step lists it built. A list can be set early in a long chat and ticked late, so the
// whole transcript is read, but only its lines that name a list tool: grep hands those back, many files per run.

export type ChatIo = {
  run: (argv: readonly string[], timeoutMs: number) => Promise<{ exitCode: number; stdout: string }>
  read: ReadRange
}
export type ChatCache = Record<string, { stamp: string; plan: ChatPlan }>

// shortcut: only the newest chats of a project are read; raise it if older chats are missed.
export const MAX_CHATS = 60
const BATCH = 20
// A first read of a long history is disk-bound; later reads take only the files that moved.
const GREP_MS = 120_000
// 1: no line matched; 2: a file vanished. Both still answer for the rest.
const GREP_ANSWERED = new Set([0, 1, 2])
// A call as the transcript writes it; the tool lists saved with a prompt name them too, but never with `input` next.
const CALLS = LIST_TOOL_NAMES.map(name => `"name":"${name}","input"`)

const mentions = (line: string): boolean => CALLS.some(call => line.includes(call))

// The matching lines by file, from `grep -H`, which starts each line with its file's name and a colon.
function splitGrep(stdout: string, paths: readonly string[]): Map<string, string[]> {
  const byPath = new Map<string, string[]>(paths.map(path => [path, []]))
  for (const line of stdout.split('\n')) {
    const path = paths.find(one => line.startsWith(`${one}:`))
    if (path !== undefined) byPath.get(path)?.push(line.slice(path.length + 1))
  }

  return byPath
}

// Without grep (a stock Windows) or past its time, each file is read and filtered here, a slice at a time: a long chat
// is larger than the engine reads at once. One that cannot be read gives no lines.
async function mentionsIn(io: ChatIo, path: string): Promise<string[]> {
  const found: string[] = []
  const take = (text: string) => (found.push(...text.split('\n').filter(mentions)), true)
  const rest = await readLines(io.read, path, 0, take).catch(() => '')
  take(rest)

  return found
}

async function linesOf(io: ChatIo, paths: readonly string[]): Promise<Map<string, string[]>> {
  // The C locale lets grep compare bytes, several times faster on large files.
  const argv = ['env', 'LC_ALL=C', 'grep', '-F', '-H', ...CALLS.flatMap(call => ['-e', call]), '--', ...paths]
  const done = await io.run(argv, GREP_MS).catch(() => ({ exitCode: -1, stdout: '' }))
  if (GREP_ANSWERED.has(done.exitCode)) return splitGrep(done.stdout, paths)
  const byPath = new Map<string, string[]>()
  for (const path of paths) byPath.set(path, await mentionsIn(io, path))

  return byPath
}

const newestFirst = (a: FileSum, b: FileSum): number => (Date.parse(b.last) || 0) - (Date.parse(a.last) || 0)

// Reads only the chats whose file moved since `kept`; `next` gets every entry used, so vanished files drop out.
export async function readChats(io: ChatIo, files: readonly FileSum[], ctx: { kept: ChatCache; next: ChatCache; nowMs: number }): Promise<Chat[]> {
  const shown = [...files].sort(newestFirst).slice(0, MAX_CHATS)
  const stale = shown.filter(file => ctx.kept[file.path]?.stamp !== leftOffStamp(file)).map(file => file.path)
  for (let index = 0; index < stale.length; index += BATCH) {
    for (const [path, lines] of await linesOf(io, stale.slice(index, index + BATCH))) {
      const file = shown.find(one => one.path === path)
      if (file !== undefined) ctx.kept[path] = { stamp: leftOffStamp(file), plan: chatPlanOf(lines.join('\n')) }
    }
  }

  return shown.map(file => {
    const held = ctx.kept[file.path] ?? { stamp: '', plan: { tasks: [], earlier: [], recap: '' } }
    ctx.next[file.path] = held

    return {
      id: sessionOf(file.path),
      title: file.title,
      first: file.first,
      last: file.last,
      isLive: ctx.nowMs - file.mtimeMs < LIVE_MS,
      tokens: spent(sumOf(file)),
      ...held.plan,
    }
  })
}

// The desktop app's own link to a chat: it opens the chat it already has, or takes the transcript in as a new one.
const CHAT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const chatLink = (id: string): string | null => (CHAT_ID.test(id) ? `claude://resume?session=${id}` : null)

export type ChatTotals = { chats: number; withSteps: number; steps: number; done: number; open: number }

// A project's chats as one count: every list a chat built, the earlier ones included.
export function chatTotals(chats: readonly Chat[]): ChatTotals {
  const lists = chats.flatMap(chat => [...chat.earlier, chat.tasks])
  const steps = lists.flat()
  const done = steps.filter(step => step.status === 'completed').length

  return { chats: chats.length, withSteps: chats.filter(chat => chat.tasks.length > 0).length, steps: steps.length, done, open: steps.length - done }
}

// The steps no chat finished, newest chat first: what the project still has open across its chats.
export const openSteps = (chats: readonly Chat[]): { chat: Chat; subject: string; isUnderWay: boolean }[] => chats.flatMap(chat => chat.tasks
  .filter(task => task.status !== 'completed')
  .map(task => ({ chat, subject: task.subject, isUnderWay: chat.isLive && task.status === 'in_progress' })))
