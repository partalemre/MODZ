// What a copy of the pages that leaves the machine keeps, and what it leaves out. The pages on disk show his
// messages and the replies in full; a published copy keeps the counts, the request list and who worked on what, and
// drops the words of the messages and replies. Anything shaped like a key or an address is masked, and the same
// list that masks is the scan that gates the file, so nothing it can find is left in.

const MASK = '•••'
// What a secret or an address looks like.
const SECRETS: readonly RegExp[] = [
  /(?<![A-Za-z0-9_])(?:ghp_|gho_|ghs_|ghu_|github_pat_|sk-ant-|sk-|AKIA|AIza|xox[abposr]-|monid_(?:live|test)_)[A-Za-z0-9_-]{6,}/g,
  /Bearer\s+[A-Za-z0-9._~+/-]{12,}/gi,
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
]
// `token = …`, `api_key: …` and the like, written out in a step's name or a commit's subject: the value is masked.
const ASSIGNED = /((?:api[_-]?key|token|secret|password|passwd|pwd)["']?\s*[=:]\s*["']?)[A-Za-z0-9_./+-]{12,}/gi
const HIDDEN = { tr: 'İçeriği bu yayımlanan sayfaya alınmaz; bilgisayarındaki sayfada durur.', en: 'Its words are not put on this published page; the page on your computer has them.' }

export type Json = Record<string, any>
/** How one project is published. `isCounted`: its requests and work are counted but not worded (the owner names such
 * projects in a file of his own beside the data); `short` shortens a path under the home folder, given by the caller,
 * who knows where home is; `ledger` is the request list read now. */
export type Publish = { short?: (path: string) => string; isCounted?: boolean; ledger?: Json }

/** How many keys, bearer tokens, addresses and assigned secrets a text still holds. */
export const scan = (text: string): number[] => [...SECRETS, ASSIGNED].map(pattern => text.match(pattern)?.length ?? 0)
export const mask = (text: string): string => SECRETS.reduce((out, pattern) => out.replace(pattern, MASK), text).replace(ASSIGNED, `$1${MASK}`)

/** Every text in the data masked; the data's own names (its keys) are left as they are. */
export function maskDeep<T>(value: T): T {
  if (typeof value === 'string') return mask(value) as T
  if (Array.isArray(value)) return value.map(maskDeep) as T
  if (value === null || typeof value !== 'object') return value

  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, maskDeep(one)])) as T
}

/** What `scan` finds in the data's texts, summed. */
export function scanDeep(value: unknown): number[] {
  if (typeof value === 'string') return scan(value)
  const parts = Array.isArray(value) ? value : value !== null && typeof value === 'object' ? Object.values(value) : []

  return parts.map(scanDeep).reduce<number[]>((sum, one) => sum.map((count, at) => count + (one[at] ?? 0)), [0, 0, 0, 0])
}

// A helper's row as it is published: what it reported back is a reply, and is left out like every reply; in a
// project that is only counted, so are the words that say what it was for.
const publicHelper = (helper: Json, counted: string | null): Json => {
  const { report: _report, ...rest } = helper

  return counted === null ? { ...rest, notes: [] } : { ...rest, notes: [], description: counted, ...(Array.isArray(rest.steps) ? { steps: [] } : {}) }
}

function publicAsk(ask: Json, spec: { keepsPlans: boolean; isCounted: boolean; hidden: string }): Json {
  const { keepsPlans, isCounted, hidden } = spec
  const helpers = (ask.helpers ?? []).map((h: Json) => publicHelper(h, isCounted ? hidden : null))
  const looseHelpers = Array.isArray(ask.looseHelpers) ? ask.looseHelpers.map((h: Json) => publicHelper(h, isCounted ? hidden : null)) : ask.looseHelpers

  return { ...ask, text: hidden, reply: '', scope: '', lists: keepsPlans && !isCounted ? ask.lists : [], helpers, looseHelpers, chatTitle: isCounted ? '' : ask.chatTitle }
}

/** A project's page as it is published. `how.ledger`, when given, is the request list read now: the page's own copy
 * is as old as the page, and the board beside it counts from the list as it stands. */
export function publicPage(page: Json, how: Publish = {}): Json {
  const { short = (path: string) => path, isCounted = false, ledger = page.ledger } = how
  const lang: 'tr' | 'en' = page.language === 'tr' ? 'tr' : 'en'
  const rows: Json[] = ledger?.requests ?? []
  const open = new Set(rows.filter(row => ['open', 'doing', 'written'].includes(row.state)).flatMap(row => row.asks ?? []))
  const requests = rows.map(row => (isCounted ? { ...row, text: HIDDEN[lang], note: '', topic: '', history: [], stepNames: [] } : row))
  const outside = (page.outside ?? []).map((chat: Json) => ({ ...chat, prompt: '', reply: '', title: isCounted ? HIDDEN[lang] : chat.title, ...(isCounted && Array.isArray(chat.steps) ? { steps: [] } : {}) }))
  const asks = (page.asks ?? []).map((ask: Json) => publicAsk(ask, { keepsPlans: open.has(ask.id), isCounted, hidden: HIDDEN[lang] }))

  return { ...page, ledgerPath: short(page.ledgerPath ?? ''), project: publicProject(page.project, [], { short, isCounted }), asks, outside, ledger: { ...ledger, project: short(ledger?.project ?? ''), requests } }
}

/** A project's row on the board as it is published, with the outside workers known to be at work on it. */
export function publicProject(project: Json, outside: Json[], how: Publish = {}): Json {
  const { short = (path: string) => path, isCounted = false } = how
  const hidden = HIDDEN.tr
  const worded = (rows: Json[] | undefined): Json[] | undefined => rows?.map(row => (isCounted ? { ...row, text: hidden, note: '' } : row))
  const chats = (project.chats ?? []).map((chat: Json) => ({ ...chat, recap: '', earlier: [], title: isCounted ? hidden : chat.title, tasks: isCounted ? [] : chat.tasks }))
  const runs = (project.runs ?? []).map((run: Json) => (isCounted ? { ...run, description: hidden } : run))
  const leftOff = project.leftOff ? { ...project.leftOff, prompt: '', reply: '', recap: '', title: isCounted ? '' : project.leftOff.title, tasks: isCounted ? [] : project.leftOff.tasks } : project.leftOff
  const requests = project.requests ? { ...project.requests, next: worded(project.requests.next), done: worded(project.requests.done), waiting: worded(project.requests.waiting) } : project.requests

  return { ...project, root: short(project.root), chats, runs, leftOff, requests, log: isCounted ? [] : project.log, plans: isCounted ? [] : project.plans, estimate: null, outside }
}
