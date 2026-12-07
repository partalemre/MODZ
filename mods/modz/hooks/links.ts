// The session's connections to outside tools (MCP servers) as the hub tells them: which answer, which wait for a
// sign-in, which failed. Pure: no `$`, so the tests and the pane share it.
import type { HubCard, LinkTag, Links } from '../types'
import { LINKS_PANE } from './hub'
import { linkWords } from './upkeep-words'

// What upkeep.tsx read, as it came: the servers whose tools the session holds, Claude Code's own list of servers
// that asked for a sign-in, and the tool search's reply (which names the failed and the still-connecting ones).
// `tools` are the session's tool names by server; `connectors` the desktop's own connector list (best effort: only
// the desktop answers it), and `known` the names an earlier look found, so a refresh that did not ask keeps them.
export type ToolFact = { name: string; serverName: string }
export type LinkFacts = {
  servers: readonly string[]
  authCache: unknown
  search: unknown
  now: number
  tools?: readonly ToolFact[]
  connectors?: unknown
  known?: Readonly<Record<string, string>>
}

// shortcut: Claude Code's sign-in list keeps a server after it is removed, so only a day's entries count; read
// each server's state from the engine once it offers that.
const WAIT_FRESH_MS = 24 * 60 * 60 * 1000
const ERROR_MAX = 80

// The tool list spells a server with `_` where its own name has any other mark.
const wireName = (name: string): string => name.replace(/[^\w-]/g, '_')

// `plugin:engineering:slack` reads as "slack (engineering)"; a server named after its plugin keeps one word.
export function linkName(name: string): string {
  const match = /^plugin([:_])(.+?)\1(.+)$/.exec(name)
  if (match === null) return name
  const [, , plugin, server] = match

  return server === plugin ? String(server) : `${server} (${plugin})`
}

const byName = (a: string, b: string): number => linkName(a).localeCompare(linkName(b))

// A claude.ai connector reaches a session named by its id alone.
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isBareId = (name: string): boolean => ID.test(name)
// A prefix names a product only when every tool carries it and there are enough tools to tell.
const MIN_PREFIX_TOOLS = 2
// Words that say what a tool does, not whose it is: `get_`, `list_` name no product, so they are no hint either.
const VERBS = new Set(
  [
    'add append apply batch cancel check close confirm copy create delete describe download edit export fetch format',
    'generate get import insert label list mark merge move open publish query read remove rename request run save',
    'search send set show start stop sync test trash unlabel untrash update upload web',
  ].join(' ').split(' '),
)

// The desktop's connector list (`session_connectors_status`), id to name; anything unreadable is no name.
export function connectorNamesOf(reply: unknown): Record<string, string> {
  const text = (reply as { content?: Array<{ text?: unknown }> } | null | undefined)?.content?.[0]?.text
  let servers: unknown
  try {
    servers = typeof text === 'string' ? (JSON.parse(text) as { servers?: unknown }).servers : undefined
  } catch {
    return {}
  }
  if (!Array.isArray(servers)) return {}
  const isNamed = (one: any): one is { id: string; name: string } => typeof one?.id === 'string' && typeof one?.name === 'string' && one.name !== ''
  const named = servers.filter(isNamed)

  return Object.fromEntries(named.map(one => [one.id, one.name]))
}

// `mcp__<server>__acme_search` → `acme_search`.
const shortTool = (tool: string, server: string): string => tool.slice(`mcp__${server}__`.length)

// The first word most of a server's tools start with, and how many do; a name only when all of them do.
export function prefixOf(tools: readonly string[]): { prefix: string; count: number; isShared: boolean } {
  const counts = new Map<string, number>()
  for (const tool of tools.filter(one => one.includes('_'))) {
    const head = tool.slice(0, tool.indexOf('_'))
    if (!VERBS.has(head.toLowerCase())) counts.set(head, (counts.get(head) ?? 0) + 1)
  }
  const [prefix, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ['', 0]
  const isShared = count === tools.length && tools.length >= MIN_PREFIX_TOOLS

  return { prefix, count, isShared }
}

// What can be told of each server named by a bare id: the desktop's name, else a prefix all its tools share.
function tagsOf(facts: LinkFacts, servers: readonly string[]): Record<string, LinkTag> {
  const names = { ...facts.known, ...connectorNamesOf(facts.connectors) }
  const tags: Record<string, LinkTag> = {}
  for (const server of [...servers].filter(isBareId).sort()) {
    const tools = (facts.tools ?? []).filter(tool => tool.serverName === server).map(tool => shortTool(tool.name, server))
    const { prefix, count, isShared } = prefixOf(tools)
    // "Most start with x_" is said only when more than half of them do.
    const hint = count * 2 > tools.length ? prefix : ''
    tags[server] = { name: names[server] ?? (isShared ? prefix : null), tools: tools.length, prefix: hint }
  }

  return tags
}

// The name a person reads: a bare id's known name, else the plugin rule; null for an id nothing names.
export function shownName(name: string, tags: Readonly<Record<string, LinkTag>>): string | null {
  return isBareId(name) ? (tags[name]?.name ?? null) : linkName(name)
}

// The names the desktop gave, to carry into a refresh that does not ask it.
export const knownNames = (links: Links | null): Record<string, string> =>
  Object.fromEntries(Object.entries(links?.tags ?? {}).flatMap(([id, tag]) => (tag.name === null ? [] : [[id, tag.name]])))

function waitingOf(cache: unknown, now: number): string[] {
  if (typeof cache !== 'object' || cache === null) return []

  return Object.entries(cache)
    .filter(([, entry]) => now - Number((entry as { timestamp?: unknown } | null)?.timestamp) <= WAIT_FRESH_MS)
    .map(([name]) => name)
}

function searchOf(search: unknown): Pick<Links, 'failed' | 'pending'> {
  const result = (search as { result?: { failed_mcp_servers?: unknown; pending_mcp_servers?: unknown } } | null | undefined)?.result
  const failed = (Array.isArray(result?.failed_mcp_servers) ? result.failed_mcp_servers : [])
    .filter((one): one is { name: string; error?: unknown } => typeof one?.name === 'string')
    .map(one => ({ name: one.name, error: typeof one.error === 'string' ? one.error.slice(0, ERROR_MAX) : '' }))
  const listed = Array.isArray(result?.pending_mcp_servers) ? result.pending_mcp_servers : []
  const pending = listed.filter((name): name is string => typeof name === 'string')

  return { failed, pending }
}

// A server is told once, by its worst state: failed, then connecting, then waiting for a sign-in, then working.
export function linksOf(facts: LinkFacts): Links {
  const { failed, pending } = searchOf(facts.search)
  const told = new Set([...failed.map(one => one.name), ...pending].map(wireName))
  const connected = [...new Set(facts.servers)].filter(name => !told.has(wireName(name))).sort(byName)
  for (const name of connected) told.add(wireName(name))
  const waiting = waitingOf(facts.authCache, facts.now).filter(name => !told.has(wireName(name))).sort(byName)
  const tags = tagsOf(facts, [...connected, ...waiting, ...failed.map(one => one.name), ...pending])

  return { connected, waiting, failed: failed.sort((a, b) => byName(a.name, b.name)), pending: pending.sort(byName), tags }
}

export const hasLinks = (links: Links): boolean => links.connected.length + links.waiting.length + links.failed.length + links.pending.length > 0

// The row's one line. Only a failure warns: a tool nobody signed in to is a standing state, not news.
export function linksCard(links: Links, at: number): HubCard {
  const say = linkWords()
  const failed = links.failed.length > 0 ? say.failedCount(links.failed.length) : ''
  const parts = [failed, links.waiting.length > 0 ? say.waitingCount(links.waiting.length) : ''].filter(part => part !== '')
  const detail = parts.length > 0 ? parts.join(' · ') : say.connectedCount(links.connected.length)

  return { pane: LINKS_PANE, detail, tone: links.failed.length > 0 ? 'warn' : 'idle', at }
}

// Why a server failed, in a word the pane can say plainly; `other` keeps the server's own text.
export type Reason = 'noUrl' | 'notFound' | 'cooling' | 'timeout' | 'denied' | 'other'
const REASONS: ReadonlyArray<[RegExp, Reason]> = [
  [/no url/i, 'noUrl'],
  [/recent failure|skipping connection/i, 'cooling'],
  [/not found|404|enotfound|getaddrinfo/i, 'notFound'],
  [/time(d)? ?out/i, 'timeout'],
  [/401|403|unauthori[sz]ed|forbidden/i, 'denied'],
]
export const reasonOf = (error: string): Reason => REASONS.find(([pattern]) => pattern.test(error))?.[1] ?? 'other'

// Where a server waiting for a sign-in is signed in to: a claude.ai connector on claude.ai, any other with /mcp.
export const isClaudeAi = (name: string): boolean => isBareId(name) || name.startsWith('claude.ai ')

// A server's own error text as it may be drawn: a link loses everything after its `?`, and anything that looks
// like a key or token is masked, so no secret a server echoed reaches the screen.
const QUERY = /(https?:\/\/[^\s?#]+)[?#][^\s]*/gi
const KEYED = /\b(key|token|secret|password|auth|sig|signature|bearer)(\s*[=:]\s*|\s+)[^\s&,;]+/gi
const LONG_RUN = /\b[A-Za-z0-9_\-]{32,}\b/g
const MASK = '•••'
export const safeError = (error: string): string =>
  error.replace(QUERY, '$1?…').replace(KEYED, (_, word: string, gap: string) => `${word}${gap}${MASK}`).replace(LONG_RUN, MASK)
