import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { pathsOf } from './collect'
import type { Io, Paths } from './collect'
import { asksOfPageScript, compileAll, itemsFor, uncompiledCount } from './compile'
import { EstimateFailure, failKindOf } from './fail'
import { compileGate, compileLocked, wanted } from './fresh'
import type { FreshCtx } from './fresh'
import { record } from './ledger'
import type { Entry } from './ledger'
import { adoptSpellings } from './ledger-adopt'
import { changeLedger, freshLedger, LedgerBroken, projectRootOf, readLedger } from './ledger-io'
import { resolveLinks } from './ledger-links'
import { LedgerBusy } from './ledger-lock'
import type { LedgerIo } from './ledger-io'
import { ledgerPath, pageDataPath } from './page-key'
import { refreshProjectPage, showProjectPage } from './project-page'
import { requestsHeld } from './requests-block'
import type { RequestActs } from './requests-block'
import { changedLine, stampOf, startText } from './requests-context'
import { MESSAGES_LAST, readText, recordAll, REQUESTS_SPEC } from './requests-tool'
import type { Message } from './requests-tool'
import { words } from './words'
import type { Ask, Ledger, RequestCounts, Snapshot } from '../types'

// The requests' engine side: the `requests` tool, the context lines a chat gets, and the presses of the pane's
// requests block. Its own handlers and its own io: `$` never crosses a module.

// The engine reads each module's use of the mod's values from that module's own source.
const snapshotAtom = atom({ plugin: 'projects', key: 'snapshot' } as const, null)
const busyAtom = atom({ plugin: 'projects', key: 'busy' } as const, null)
const errorAtom = atom({ plugin: 'projects', key: 'error' } as const, '')

const TOOL_MATCH = /^mcp__projects__requests$/
// register.tsx hooks these events too; a second hook on an event needs a matcher, and these admit every one.
const ANY_SESSION = { isInteractive: [true, false] }
const ANY_CHAT = { session_id: /^/ }
// $.tool.register waits up to 8 s for the tool to be listed, never so under an allowlist that leaves it out.
const REGISTER_WAIT_MS = 1000
const RUN_MS = 3000

// This chat's project: its ledger file, and what it last saw of it (so a later prompt is told only of a change).
const chat = { paths: null as Paths | null, root: '', path: '', stamp: '', platform: 'darwin', transcript: '', session: '' }

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))
// What the pane says of a failed change: a busy or unreadable list in plain words, anything else as it came.
const saidOf = (error: unknown): string =>
  error instanceof LedgerBusy ? words().ledgerBusy : error instanceof LedgerBroken ? words().ledgerBroken : words().failed(why(error))

// Asked once by renaming a name that is not there: a missing file is an ordinary refusal, a missing call a TypeError.
let renames: boolean | null = null
async function canRename($: EngineInterface, path: string): Promise<boolean> {
  if (renames !== null) return renames
  try {
    await $.fs.rename(`${path}.probe`, `${path}.probe`)
    renames = true
  } catch (error) {
    renames = !(error instanceof TypeError)
  }

  return renames
}

function ioOf($: EngineInterface): Io & LedgerIo {
  return {
    list: dir => $.fs.list(dir),
    read: (path, range) => (range === undefined ? $.fs.read(path) : $.fs.read(path, range)),
    write: (path, text) => $.fs.write(path, text),
    log: text => $.ui.log(text, { to: 'debug' }),
    exists: path => $.fs.exists(path),
    isDir: async path => (await $.fs.stat(path)).kind === 'dir',
    spawn: argv => $.process.spawn({ argv, env: { LC_ALL: 'C' } }),
    run: (argv, timeoutMs) => $.process.run(argv, { timeoutMs }),
    platform: chat.platform,
    now: () => $.clock.now(),
    // An engine without rename (the CLI before 2.1.335) writes in place; the lock still keeps writers apart.
    replace: async (path, text) => {
      if (!(await canRename($, path))) return $.fs.write(path, text)
      const temp = `${path}.${await $.clock.now()}.tmp`
      await $.fs.write(temp, text)
      await $.fs.rename(temp, path)
    },
    wait: ms => new Promise<void>(resolve => void $.clock.after(ms, resolve)),
    storeGet: key => $.store.get(key),
    storeSet: (key, value) => $.store.set(key, value),
    complete: async request => {
      const reply = await $.model.complete({ model: 'haiku', effort: 'low', ...request })
      if (!reply.isAnswered) throw new EstimateFailure(failKindOf(reply), `model: ${reply.reason}`)

      return reply.text
    },
  }
}

const isoNow = async ($: EngineInterface): Promise<string> => new Date(await $.clock.now()).toISOString()

async function snapshotOf($: EngineInterface, own: string): Promise<Snapshot | null> {
  const held = await read($, snapshotAtom)
  if (held !== null) return held
  const saved = await $.fs.read(`${own}/snapshot.json`).catch(() => '')
  try {
    return saved === '' ? null : (JSON.parse(saved) as Snapshot)
  } catch {
    return null
  }
}

// Keeps the pane's copy and asks it to draw again. What the chat has seen moves only where the chat is told (its
// start, a prompt, its own tool call), so the owner's answers in the pane reach it at its next prompt.
function hold($: EngineInterface, root: string, ledger: Ledger): void {
  requestsHeld.ledgers.set(root, ledger)
  $.ui.invalidate('ui.render')
}

function told($: EngineInterface, ledger: Ledger): void {
  chat.stamp = stampOf(ledger)
  hold($, chat.root, ledger)
}

// Each project's asks as its page data has them now: read fresh on every look, since the page data is renewed by a
// compile, the page's own press and the board's timed reads while the page is open.
async function asksOf($: EngineInterface, own: string, root: string): Promise<readonly Ask[] | null> {
  return asksOfPageScript(await $.fs.read(pageDataPath(own, root)).catch(() => ''))
}

async function loadHeld($: EngineInterface, root: string): Promise<void> {
  if (chat.paths === null || root === '') return
  await adoptSpellings(ioOf($), chat.paths.own, root)
  const ledger = await readLedger(ioOf($), ledgerPath(chat.paths.own, root), root)
  const asks = await asksOf($, chat.paths.own, root)
  if (asks !== null) requestsHeld.uncompiled.set(root, uncompiledCount(asks, resolveLinks(ledger, asks)))
  hold($, root, ledger)
}

// The owner's own answer from the pane: written as his, never a chat's.
async function answer($: EngineInterface, root: string, entry: Entry): Promise<void> {
  if (chat.paths === null) return
  const spec = { path: ledgerPath(chat.paths.own, root), project: root }
  const at = await isoNow($)
  const done = await changeLedger(ioOf($), spec, ledger => record(ledger, entry, { by: 'owner', chat: '', at }))
  hold($, root, done.ledger)
  bringUpToDate($, root)
}

// The pane's copy of the board with one project's requests put in, so it shows what the ledger holds now.
async function holdCounts($: EngineInterface, root: string, counts: RequestCounts | undefined): Promise<void> {
  const withCounts = (project: Snapshot['projects'][number]) => {
    const { requests: _old, ...rest } = project

    return counts === undefined ? rest : { ...rest, requests: counts }
  }
  await update($, snapshotAtom, held => (held === null || !held.projects.some(one => one.root === root) ? held : { ...held, projects: held.projects.map(one => (one.root === root ? withCounts(one) : one)) }))
}

// The work that keeps the owner's pages up to date, for the project `root` (this chat's unless the pane named another).
function freshCtx($: EngineInterface, root = chat.root): FreshCtx | null {
  const paths = chat.paths
  if (paths === null || root === '') return null

  return {
    paths, root, pluginRoot: $.plugin.root, chat: chat.session, transcript: root === chat.root ? chat.transcript : '',
    snapshot: () => snapshotOf($, paths.own),
    onBoard: async snapshot => void (await update($, snapshotAtom, () => snapshot)),
    onCounts: (at, counts) => holdCounts($, at, counts),
  }
}

// After a ledger change: never awaited, so the tool's answer or the press is not kept waiting on the pages.
function bringUpToDate($: EngineInterface, root: string, kind: 'refresh' | 'turn' = 'refresh'): void {
  const ctx = freshCtx($, root)
  if (ctx !== null) void wanted(ioOf($), ctx, kind).catch((error: unknown) => $.ui.log(`projects: pages not brought up to date (${why(error)})`, { to: 'debug' }))
}

// One compile at a time, whatever the presses or a turn's end: a second would send the same messages again.
async function compile($: EngineInterface, root: string): Promise<void> {
  const paths = chat.paths
  if (paths === null || compileGate.isBusy) return
  compileGate.isBusy = true
  const path = ledgerPath(paths.own, root)
  try {
    const project = (await snapshotOf($, paths.own))?.projects.find(one => one.root === root)
    if (project === undefined) return
    await update($, busyAtom, () => ({ label: 'compile', done: 0, total: 1 }))
    const { asks } = await refreshProjectPage(ioOf($), { own: paths.own, project, nowMs: await $.clock.now() })
    const items = itemsFor(asks, resolveLinks(await freshLedger(ioOf($), path, root), asks))
    if (items.length === 0) return void (await update($, errorAtom, () => words().compileNothing))
    const onChunk = (done: number, total: number) => update($, busyAtom, () => ({ label: 'compile', done, total })).then(() => undefined)
    // Another chat's compile of this project may be running: one at a time across processes too.
    const out = await compileLocked(ioOf($), path, async () => compileAll(ioOf($), { items, path, project: root, at: await isoNow($), onChunk }))
    if (out === null) throw new LedgerBusy(`a compile of ${root} is running in another chat`)
    await update($, errorAtom, () => (out.failed === 0 ? '' : words().compileFailed(out.failed)))
  } catch (error) {
    await update($, errorAtom, () => saidOf(error))
  } finally {
    compileGate.isBusy = false
    await update($, busyAtom, () => null)
    await loadHeld($, root)
    bringUpToDate($, root)
  }
}

async function openPage($: EngineInterface, root: string): Promise<void> {
  const paths = chat.paths
  const project = (await snapshotOf($, paths?.own ?? ''))?.projects.find(one => one.root === root)
  if (paths === null || project === undefined) return
  await showProjectPage(ioOf($), { own: paths.own, pluginRoot: $.plugin.root, platform: chat.platform, project, nowMs: await $.clock.now() })
}

function actsOf($: EngineInterface): RequestActs {
  const failed = (error: unknown) => update($, errorAtom, () => saidOf(error))

  return {
    see: (root, id) => void answer($, root, { id, text: '', state: 'seen' }).catch(failed),
    drop: (root, id) => void answer($, root, { id, text: '', state: 'dropped', note: words().droppedNote }).catch(failed),
    openPage: root => void openPage($, root).catch(failed),
    compile: root => void compile($, root),
    load: root => void ensureChat($).then(() => loadHeld($, root)).catch(failed),
  }
}

// A draw may come before the chat can say where its files are: the read is tried again on later draws, a few times.
const LOAD_TRIES = 3
const loading = { now: new Set<string>(), tries: new Map<string, number>() }

/** Reads the open project's ledger when this load of the mod has not read it: a project left open by an earlier load
 * (a new build, a restart) is drawn with no press, and the chat may never have told this load where it runs. Without
 * this the pane said the project's list was never made. A press on its row reads it again whatever happened here. */
export function loadOnce($: EngineInterface, root: string): void {
  const tries = loading.tries.get(root) ?? 0
  if (root === '' || requestsHeld.ledgers.has(root) || loading.now.has(root) || tries >= LOAD_TRIES) return
  loading.now.add(root)
  loading.tries.set(root, tries + 1)
  requestsHeld.acts = actsOf($)
  void ensureChat($)
    .then(() => loadHeld($, root))
    .catch((error: unknown) => $.ui.log(`projects: the open project's list was not read (${why(error)})`, { to: 'debug' }))
    .finally(() => loading.now.delete(root))
}

async function platformOf($: EngineInterface): Promise<string> {
  if ((await $.env.get('OS').catch(() => undefined)) === 'Windows_NT') return 'win32'
  const uname = await $.process.run(['uname', '-s'], { timeoutMs: RUN_MS }).catch(() => ({ stdout: '' }))

  return uname.stdout.trim() === 'Darwin' ? 'darwin' : 'linux'
}

// Where this chat's project and its ledger are; '' root when the chat runs in no project's folder.
async function settle($: EngineInterface, e: { transcript_path?: unknown; cwd?: unknown }): Promise<void> {
  const home = (await $.env.get('HOME').catch(() => undefined)) || (await $.env.get('USERPROFILE').catch(() => undefined)) || ''
  chat.transcript = typeof e.transcript_path === 'string' ? e.transcript_path : ''
  chat.session = await $.session.id().catch(() => '')
  chat.paths = pathsOf(chat.transcript, home)
  chat.platform = await platformOf($)
  requestsHeld.acts = actsOf($)
  const cwd = typeof e.cwd === 'string' && e.cwd !== '' ? e.cwd : await $.session.cwd()
  if (chat.paths === null) return
  // A folder that cannot be looked at still names a project: itself.
  chat.root = await projectRootOf(ioOf($), { cwd, home, snapshot: await snapshotOf($, chat.paths.own) }).catch(() => cwd)
  await adoptSpellings(ioOf($), chat.paths.own, chat.root)
  chat.path = ledgerPath(chat.paths.own, chat.root)
}

// A chat already running when the mod loaded (a reload, a new build) never heard its SessionStart: it settles on first
// use instead, from the session's own transcript and folder. True when it settled now.
async function ensureChat($: EngineInterface, e: { transcript_path?: unknown; cwd?: unknown } = {}): Promise<boolean> {
  if (chat.path !== '') return false
  const transcript = typeof e.transcript_path === 'string' && e.transcript_path !== '' ? e.transcript_path : (await $.session.info().catch(() => null))?.transcriptPath
  await settle($, { transcript_path: transcript, cwd: e.cwd })

  return chat.path !== ''
}

const withContext = <T extends { additionalContext?: string[] }>(done: T, text: string): T =>
  text === '' ? done : { ...done, additionalContext: [...(done.additionalContext ?? []), text] }

async function toolCall($: EngineInterface, e: { action?: unknown; requests?: unknown }): Promise<{ result: string } | { deny: string }> {
  await ensureChat($)
  if (chat.path === '') return { deny: "this chat's saved conversation cannot be found yet, so its project's request list is unknown; nothing was read or recorded" }
  if (e.action === 'read') {
    const ledger = await readLedger(ioOf($), chat.path, chat.root)
    told($, ledger)

    return { result: readText(ledger, chat.path) }
  }
  if (e.action !== 'record') return { deny: 'action is "read" or "record"' }
  const found = await $.session.messages({ last: MESSAGES_LAST })
  const messages: readonly Message[] = 'deny' in found ? [] : (found as readonly Message[])
  const at = { chat: await $.session.id(), at: await isoNow($), messages }
  const done = await changeLedger(ioOf($), { path: chat.path, project: chat.root }, ledger => recordAll(ledger, e, at))
  told($, done.ledger)
  bringUpToDate($, chat.root)

  return { result: done.text }
}

// register.tsx calls this first, so these hooks stand outermost: each awaits the rest (which reads the language) first.
export function wireRequests(on: On): void {
  on('session.start', ANY_SESSION, async ($, e, next) => {
    const started = await next(e)
    const listed = $.tool.register(REQUESTS_SPEC).catch((error: unknown) => $.ui.log(`projects: requests tool: ${why(error)}`, { to: 'debug' }))
    await new Promise<void>(resolve => {
      const cap = $.clock.after(REGISTER_WAIT_MS, resolve)
      void listed.then(() => (cap.cancel(), resolve()))
    })

    return started
  })

  // The main loop only: a helper's start is not the chat's.
  on('classic.SessionStart', ANY_CHAT, async ($, e, next) => {
    const done = await next(e)
    if (e.agent_id !== undefined) return done
    await settle($, e)
    if (chat.path === '') return done
    const ledger = await readLedger(ioOf($), chat.path, chat.root)
    told($, ledger)

    return withContext(done, startText(ledger, chat.path))
  }).catch(($, e, next) => next(e))

  on('classic.UserPromptSubmit', ANY_CHAT, async ($, e, next) => {
    const done = await next(e)
    if (e.agent_id !== undefined) return done
    const isNew = await ensureChat($, e)
    if (chat.path === '') return done
    const ledger = await readLedger(ioOf($), chat.path, chat.root)
    // A chat that settled only now never had the start lines: it gets them here, once.
    const line = isNew ? startText(ledger, chat.path) : changedLine(ledger, chat.stamp)
    told($, ledger)

    return withContext(done, line)
  }).catch(($, e, next) => next(e))

  // The end of each turn of the chat itself (a helper's ends are not its turns): its project's pages brought up to date,
  // after the hook has returned.
  on('classic.Stop', ANY_CHAT, async ($, e, next) => {
    const done = await next(e)
    if (e.agent_id !== undefined) return done
    void ensureChat($, e)
      .then(() => bringUpToDate($, chat.root, 'turn'))
      .catch((error: unknown) => $.ui.log(`projects: turn end (${why(error)})`, { to: 'debug' }))

    return done
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: TOOL_MATCH }, async ($, e) => toolCall($, e as unknown as { action?: unknown; requests?: unknown }).catch((error: unknown) => ({ deny: why(error) })))

  // A project opened in the pane: its ledger read fresh, then drawn.
  on('state.set', { plugin: 'projects', key: 'selected' }, async ($, e, next) => {
    const done = await next(e)
    requestsHeld.acts = actsOf($)
    await ensureChat($)
    if (typeof e.value === 'string' && e.value !== '') await loadHeld($, e.value)

    return done
  }).catch(($, e, next) => next(e))
}
