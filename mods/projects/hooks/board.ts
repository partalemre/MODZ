import type { Io } from './collect'
import { lang } from './kit/lang'
import { pageKey } from './page-key'
import type { Snapshot } from '../types'

// The full board: a plain page on the person's own disk, opened in their browser. No server: the page re-reads
// `data.js` by a script tag, which a file:// page may do, so it follows every new snapshot by itself.

const OPEN_MS = 8000
const PAGE_FILES = ['index.html', 'page.css', 'words.js', 'live.js', 'page.js']
const PROJECT_PREFIX = 'project'
const OPENERS: Record<string, readonly string[]> = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''], linux: ['xdg-open'] }

// `</` could close a script tag in the odd case a prompt holds one; this file is only ever read as a script.
export const dataScript = (snapshot: Snapshot, language: string): string =>
  `window.BOARD=${JSON.stringify({ ...snapshot, language }).replace(/<\//g, '<\\/')};window.onBoard&&window.onBoard();`

export async function writeData(io: Io, own: string, snapshot: Snapshot): Promise<void> {
  await io.write(`${own}/data.js`, dataScript(snapshot, lang()))
}

// Hands the link to the system, which passes it to the desktop app.
export async function openLink(io: Io, spec: { link: string; platform: string }): Promise<void> {
  const opener = OPENERS[spec.platform] ?? OPENERS.linux ?? []
  await io.run([...opener, spec.link], OPEN_MS)
}

// The board's files and every `page/project*` file of the project page, copied beside the data they read.
async function copyPages(io: Io, spec: { own: string; pluginRoot: string }): Promise<void> {
  const projectFiles = (await io.list(`${spec.pluginRoot}/page`)).filter(entry => entry.kind === 'file' && entry.name.startsWith(PROJECT_PREFIX)).map(entry => entry.name)
  for (const name of [...PAGE_FILES, ...projectFiles]) await io.write(`${spec.own}/${name}`, await io.read(`${spec.pluginRoot}/page/${name}`))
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
