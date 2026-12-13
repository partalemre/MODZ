import { readAsks } from './asks'
import { openProjectPage, writeLauncher } from './board'
import type { Io } from './collect'
import { lang } from './kit/lang'
import { outsideChats } from './outside'
import { NO_RECORDS, homeOf, readToolRecords } from './outside-read'
import { resolveLinks } from './ledger-links'
import { readLedger } from './ledger-io'
import { filesFromCache, projectFilesOf } from './project-files'
import { paceOf } from './pace'
import { ledgerPath, pacePath, pageDataPath, pageKey } from './page-key'
import type { FileSum, Project, ProjectPage, Snapshot } from '../types'

// The project page's data: every request the owner wrote in the project's chats (measured) beside the ledger
// (stated), written as a script the page on disk loads, as data.js is for the board.

// The engine refuses a write over 4 MiB; a non-ASCII letter takes two bytes (collect.ts FILE_MAX_CHARS).
const PAGE_MAX_CHARS = 3_500_000
const KEEP_SHARE = 0.9
// Projects whose page was opened in this process: refreshed at every read of the board.
const openRoots = new Set<string>()

export async function buildProjectPage(io: Io, spec: { own: string; project: Project; files: readonly FileSum[]; nowMs: number }): Promise<ProjectPage> {
  const { own, project, files, nowMs } = spec
  const language = lang()
  const folders = [project.root, ...(project.also ?? [])]
  // Sol's and Neon's records: jobs the chats started are matched to them, and his own chats there are listed.
  const tools = await readToolRecords(io, { own, home: homeOf(own, folders), nowMs }).catch(() => NO_RECORDS)
  const read = await readAsks(io, { own, files, nowMs, lang: language, tools })
  const path = ledgerPath(own, project.root)
  const ledger = resolveLinks(await readLedger(io, path, project.root), read.asks)
  const pace = paceOf(ledger, read.asks, nowMs)

  return {
    at: nowMs, language, key: pageKey(project.root), project: { ...project, pageKey: pageKey(project.root) }, asks: read.asks, ledger, ledgerPath: path,
    unreadChats: read.unreadChats, outside: outsideChats(tools, folders), ...(pace === undefined ? {} : { pace }),
  }
}

const scriptOf = (page: ProjectPage): string =>
  `window.PROJECT_PAGE=${JSON.stringify(page).replace(/<\//g, '<\\/')};window.onProjectPage&&window.onProjectPage();`

// A page over the engine's limit leaves out its oldest asks, and says how many (`cutAsks`), never a refused write.
function fitted(page: ProjectPage): string {
  let text = scriptOf(page)
  for (let keep = page.asks.length; text.length > PAGE_MAX_CHARS && keep > 0; keep = Math.floor(keep * KEEP_SHARE)) {
    text = scriptOf({ ...page, asks: page.asks.slice(0, keep), cutAsks: page.asks.length - keep })
  }

  return text
}

export async function writeProjectPage(io: Io, own: string, page: ProjectPage): Promise<void> {
  await io.write(pageDataPath(own, page.project.root), fitted(page))
  // The board reads the pace from here: it holds no asks of its own. A page with too few measured says so with `null`.
  await io.write(pacePath(own, page.project.root), JSON.stringify(page.pace ?? null))
  await writeLauncher(io, own, page.project.root)
}

export async function filesOf(io: Io, own: string, project: Project): Promise<FileSum[]> {
  const kept = projectFilesOf(project)

  return kept.length > 0 ? kept : filesFromCache(await io.read(`${own}/cache.json`).catch(() => ''), project)
}

/** Builds (or refreshes) one project's page data and writes it. */
export async function refreshProjectPage(io: Io, spec: { own: string; project: Project; nowMs: number; files?: readonly FileSum[] }): Promise<ProjectPage> {
  const page = await buildProjectPage(io, { ...spec, files: spec.files ?? (await filesOf(io, spec.own, spec.project)) })
  await writeProjectPage(io, spec.own, page)
  openRoots.add(spec.project.root)

  return page
}

/** The pane's "project page" press: the data first (a first read of a long history takes a while), then the page. */
export async function showProjectPage(io: Io, spec: { own: string; pluginRoot: string; platform: string; project: Project; nowMs: number }): Promise<void> {
  await refreshProjectPage(io, spec)
  await openProjectPage(io, { own: spec.own, pluginRoot: spec.pluginRoot, platform: spec.platform, root: spec.project.root })
}

/** Every page opened in this process, brought up to date with the board's new read; one at a time. */
export async function refreshOpenPages(io: Io, own: string, snapshot: Snapshot): Promise<void> {
  for (const project of snapshot.projects) {
    if (openRoots.has(project.root)) await refreshProjectPage(io, { own, project, nowMs: snapshot.at }).catch((error: unknown) => io.log?.(`projects: page of ${project.root} not written (${error instanceof Error ? error.message : String(error)})`))
  }
}
