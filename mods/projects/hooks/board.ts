import { withRequests } from './board-requests'
import type { Io } from './collect'
import { lang } from './kit/lang'
import { pageKey } from './page-key'
import type { RequestCounts, Snapshot } from '../types'

// The full board: a plain page on the person's own disk, opened in their browser. No server: the page re-reads
// `data.js` by a script tag, which a file:// page may do, so it follows every new snapshot by itself.

const OPEN_MS = 8000
const PAGE_FILES = ['index.html', 'page.css', 'words.js', 'live.js', 'figures.js', 'page.js']
const PROJECT_PREFIX = 'project'
const OPENERS: Record<string, readonly string[]> = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''], linux: ['xdg-open'] }

// `</` could close a script tag in the odd case a prompt holds one; this file is only ever read as a script.
const BOARD_START = 'window.BOARD='
const BOARD_END = ';window.onBoard&&window.onBoard();'

export const dataScript = (snapshot: Snapshot, language: string): string =>
  `${BOARD_START}${JSON.stringify({ ...snapshot, language }).replace(/<\//g, '<\\/')}${BOARD_END}`

export const dataPath = (own: string): string => `${own}/data.js`

// Each project's requests are read from its ledger at every write, whatever the snapshot held.
export async function writeData(io: Pick<Io, 'read' | 'write'>, own: string, snapshot: Snapshot): Promise<void> {
  await io.write(dataPath(own), dataScript(await withRequests(io, own, snapshot), lang()))
}

/** The board as `data.js` holds it; null when there is none or it cannot be read. */
export function boardOfScript(script: string): Snapshot | null {
  const start = script.indexOf(BOARD_START)
  const end = script.lastIndexOf(BOARD_END)
  if (start < 0 || end < start) return null
  try {
    const { language: _language, ...board } = JSON.parse(script.slice(start + BOARD_START.length, end)) as Snapshot & { language?: string }

    return Array.isArray(board.projects) ? board : null
  } catch {
    return null
  }
}

type Patch = { root: string; requests: RequestCounts | undefined }

/** The board's script with one project's requests put in; null when it is no board or has no such project. */
export function patchedScript(script: string, spec: Patch): string | null {
  const board = boardOfScript(script)
  if (board === null || !board.projects.some(project => project.root === spec.root)) return null
  const projects = board.projects.map(project => {
    if (project.root !== spec.root) return project
    const { requests: _old, ...rest } = project

    return spec.requests === undefined ? rest : { ...rest, requests: spec.requests }
  })

  return dataScript({ ...board, projects }, lang())
}

/** The board on disk with one project's requests put in, written only when that changes it; false when there is no
 * board or no such project on it. */
export async function patchRequests(io: Pick<Io, 'read' | 'write'>, own: string, spec: Patch): Promise<boolean> {
  const script = await io.read(dataPath(own)).catch(() => '')
  const patched = patchedScript(script, spec)
  if (patched !== null && patched !== script) await io.write(dataPath(own), patched)

  return patched !== null
}

// Hands the link to the system, which passes it to the desktop app.
export async function openLink(io: Pick<Io, 'run'>, spec: { link: string; platform: string }): Promise<void> {
  const opener = OPENERS[spec.platform] ?? OPENERS.linux ?? []
  await io.run([...opener, spec.link], OPEN_MS)
}

const pageNames = async (io: Pick<Io, 'list'>, pluginRoot: string): Promise<string[]> => {
  const projectFiles = (await io.list(`${pluginRoot}/page`)).filter(entry => entry.kind === 'file' && entry.name.startsWith(PROJECT_PREFIX)).map(entry => entry.name)

  return [...PAGE_FILES, ...projectFiles]
}

// The board's files and every `page/project*` file of the project page, copied beside the data they read.
async function copyPages(io: Io, spec: { own: string; pluginRoot: string }): Promise<void> {
  for (const name of await pageNames(io, spec.pluginRoot)) await io.write(`${spec.own}/${name}`, await io.read(`${spec.pluginRoot}/page/${name}`))
}

let isSynced = false

/** Once per process, before its first write: each page file the plugin holds and the owner's folder holds otherwise,
 * copied over, so a new page design reaches the pages he keeps open without a press. Returns how many it copied. */
export async function syncPages(io: Pick<Io, 'list' | 'read' | 'write'>, spec: { own: string; pluginRoot: string }): Promise<number> {
  if (isSynced || spec.pluginRoot === '') return 0
  isSynced = true
  let copied = 0
  for (const name of await pageNames(io, spec.pluginRoot)) {
    const text = await io.read(`${spec.pluginRoot}/page/${name}`)
    if ((await io.read(`${spec.own}/${name}`).catch(() => '')) === text) continue
    await io.write(`${spec.own}/${name}`, text)
    copied += 1
  }

  return copied
}

/** For tests: the next syncPages copies again. */
export const resetPageSync = (): void => {
  isSynced = false
}

export async function openBoard(io: Io, spec: { own: string; pluginRoot: string; platform: string }): Promise<void> {
  await copyPages(io, spec)
  const opener = OPENERS[spec.platform] ?? OPENERS.linux ?? []
  await io.run([...opener, `${spec.own}/index.html`], OPEN_MS)
}

// A system opener may drop a file link's `?` or `#` part, so each project gets a small page of its own that moves
// to the shared one with its key: the link opened is a plain file.
const launcher = (key: string): string =>
  `<!doctype html><meta charset="utf-8"><title>${key}</title><script>location.replace('../project.html?p=' + encodeURIComponent(${JSON.stringify(key)}))</script>`

/** `<own>/p/<key>.html`, the link the pane and the full board open for a project's page. */
export async function writeLauncher(io: Io, own: string, root: string): Promise<string> {
  const key = pageKey(root)
  const path = `${own}/p/${key}.html`
  await io.write(path, launcher(key))

  return path
}

export async function openProjectPage(io: Io, spec: { own: string; pluginRoot: string; platform: string; root: string }): Promise<void> {
  await copyPages(io, spec)
  const path = await writeLauncher(io, spec.own, spec.root)
  const opener = OPENERS[spec.platform] ?? OPENERS.linux ?? []
  await io.run([...opener, path], OPEN_MS)
}
