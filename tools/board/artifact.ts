// Makes the projects board one file that can be published as a private page (an "artifact"): the board, every
// project's request page, the figures and the data, with nothing beside it to load.
//   bun tools/board/artifact.ts [--data ~/.claude/modz-projects] [--out <dir>] [--check <file>]
// What leaves the machine is less than what the pages on disk show: the words of his messages and of the replies
// are left out, home paths are shortened, anything shaped like a key or an address is masked, and the file is not
// written at all while a scan still finds one. `--check <file>` only counts what the scan finds in a file.
import { homedir } from 'node:os'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { resolveLinks } from '../../mods/projects/hooks/ledger-links'
import { type Json, maskDeep, publicPage, publicProject, scanDeep } from '../../mods/projects/hooks/published'

const PAGE_DIR = new URL('../../mods/projects/page/', import.meta.url).pathname
const BOARD_FILES = ['words.js', 'live.js', 'figures.js', 'project-trade.js', 'projects-view.js', 'page.js']
// As long as the board's own page trusts a live mark (BOARD_LIVE_MS in page/live.js).
const LIVE_MS = 180_000
const PROJECT_FILES = ['project-words.js', 'project-model.js', 'project-trade.js', 'project-view.js', 'project-detail.js', 'project.js']
const short = (path: string): string => (path.startsWith(homedir()) ? `~${path.slice(homedir().length)}` : path)
// The object a data file assigns: `window.NAME={…};…`.
const objectOf = (script: string): Json => JSON.parse(script.slice(script.indexOf('{'), script.lastIndexOf('}') + 1))
// A line or paragraph separator inside a string would end the script's line in an old browser.
const inline = (json: unknown): string => JSON.stringify(json).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')

const body = (html: string): string => html.slice(html.indexOf('<div class="wrap">'), html.indexOf('<script'))
const guarded = (view: string, file: string, source: string): string =>
  `<script>if (window.BOARD_VIEW === '${view}') {\n// ${file}\n${source.replace(/<\/script/gi, '<\\/script')}\n}</script>`

export async function build(dataDir: string): Promise<{ html: string; found: number[]; projects: number; pages: number }> {
  const page = (name: string): Promise<string> => readFile(join(PAGE_DIR, name), 'utf8')
  const board = objectOf(await readFile(join(dataDir, 'data.js'), 'utf8'))
  const pages: Record<string, Json> = {}
  // `counted-only.json` is the owner's own file beside the board: the start of each page key (a project's folder name)
  // whose requests and work are published as counts, with none of their words.
  const counted: string[] = JSON.parse(await readFile(join(dataDir, 'counted-only.json'), 'utf8').catch(() => '[]'))
  const isCounted = (key: string | undefined): boolean => key !== undefined && counted.some(start => key.startsWith(start))
  for (const name of (await readdir(join(dataDir, 'p'))).filter(file => file.endsWith('.js'))) {
    const raw = objectOf(await readFile(join(dataDir, 'p', name), 'utf8'))
    // The request list as it stands now, linked to the page's messages the way the page itself links it.
    const ledgerFile = await readFile(join(dataDir, 'ledger', `${raw.key}.json`), 'utf8').catch(() => '')
    const ledger = ledgerFile === '' ? raw.ledger : resolveLinks(JSON.parse(ledgerFile), raw.asks)
    pages[raw.key] = publicPage(raw, { short, ledger, isCounted: isCounted(raw.key) })
  }
  // `links.js` is the owner's own file beside the board: `window.BOARD_LINKS=[{"label":…,"href":…}]`.
  const linksFile = await readFile(join(dataDir, 'links.js'), 'utf8').catch(() => '[]')
  const links: unknown = JSON.parse(linksFile.slice(linksFile.indexOf('['), linksFile.lastIndexOf(']') + 1))
  // A project's outside workers (ChatGPT, Antigravity) are known to its own page, read at its own time: they count
  // as at work on the board only when that page was read with the board, never from an older read.
  const liveOutside = (key: string): Json[] => {
    const page = pages[key]

    return page !== undefined && Math.abs(board.at - page.at) < LIVE_MS ? (page.outside ?? []).filter((chat: Json) => chat.isLive) : []
  }
  const publicBoard = { ...board, projects: board.projects.map((p: Json) => publicProject(p, liveOutside(p.pageKey), { short, isCounted: isCounted(p.pageKey) })) }
  const safe = maskDeep({ board: publicBoard, pages })
  const data = `window.BOARD=${inline(safe.board)};window.PAGES=${inline(safe.pages)};window.BOARD_LINKS=${inline(links)};`
  const boot = `
const key = new URLSearchParams(location.hash.slice(1)).get('p') ?? ''
window.BOARD_VIEW = key && window.PAGES[key] ? 'project' : 'board'
window.PAGE_EMBEDDED = true
window.BOARD_PAGE_HREF = one => '#p=' + encodeURIComponent(one)
window.BOARD_HOME_HREF = '#'
if (window.BOARD_VIEW === 'project') { window.PROJECT_PAGE = window.PAGES[key]; document.body.className = 'first' }
for (const view of ['board', 'project']) {
  const isShown = view === window.BOARD_VIEW
  document.getElementById('css-' + view).disabled = !isShown
  if (isShown) document.getElementById('view-' + view).hidden = false
  else document.getElementById('view-' + view).remove()
}
// The other view is a different page in the same file: it is drawn afresh.
addEventListener('hashchange', () => { if ((new URLSearchParams(location.hash.slice(1)).get('p') ?? '') !== key) location.reload() })`
  const scripts = [...BOARD_FILES.map(async file => guarded('board', file, await page(file))), ...PROJECT_FILES.map(async file => guarded('project', file, await page(file)))]
  const html = `<!doctype html>
<html lang="${board.language === 'tr' ? 'tr' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${board.language === 'tr' ? 'Projeler' : 'Projects'}</title>
<style>${await page('project-base.css')}</style>
<style id="css-board">${await page('page.css')}</style>
<style id="css-project">${await page('project.css')}</style>
</head>
<body>
<div id="view-board" hidden>${body(await page('index.html'))}</div>
<div id="view-project" hidden>${body(await page('project.html'))}</div>
<script>${data}</script>
<script>${boot}</script>
${(await Promise.all(scripts)).join('\n')}
</body>
</html>
`

  return { html, found: scanDeep(safe), projects: board.projects.length, pages: Object.keys(pages).length }
}

if (import.meta.main) {
  const arg = (name: string): string | undefined => { const at = process.argv.indexOf(name); return at < 0 ? undefined : process.argv[at + 1] }
  const check = arg('--check')
  if (check !== undefined) {
    console.log(`scan of ${check}: ${scanDeep(await readFile(check, 'utf8')).join(', ')} (keys, bearer tokens, addresses, assigned secrets)`)
    process.exit(0)
  }
  const dataDir = arg('--data') ?? join(homedir(), '.claude/modz-projects')
  const outDir = arg('--out') ?? join(dataDir, 'artifact')
  const built = await build(dataDir)
  if (built.found.some(count => count > 0)) {
    console.error(`not written: the scan still finds ${built.found.join(', ')} (keys, bearer tokens, addresses, assigned secrets) after masking`)
    process.exit(1)
  }
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'index.html'), built.html)
  console.log(`${join(outDir, 'index.html')} (${(built.html.length / 1e6).toFixed(2)} MB, ${built.projects} projects, ${built.pages} request pages, scan clean)`)
}
