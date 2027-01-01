import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { openBoard, openLink, writeData } from './board'
import { chatLink } from './chats'
import { withLiveNow } from './build'
import { EstimateFailure, failKindOf, kindOfError } from './fail'
import { boardGate } from './fresh'
import { collect, estimateOne, hiddenOf, needsEstimate, pathsOf, saveEstimate, setHidden } from './collect'
import type { Io, Paths } from './collect'
import { HomeButton } from './kit/home'
import { setLang } from './kit/lang'
import { paneMotion } from './kit/moving'
import { pinned } from './kit/pin'
import { isOffStage, shownOf } from './kit/stage'
import { isTextSurface } from './kit/ui'
import { paneTree } from './pane'
import { platformFrom } from './platform'
import { requestsHeld } from './requests-block'
import { loadOnce, wireRequests } from './requests-hooks'
import type { PaneActions } from './view'
import { words } from './words'
import type { HubCard, Snapshot } from '../types'

const snapshotAtom = atom({ plugin: 'projects', key: 'snapshot' } as const, null)
const selectedAtom = atom({ plugin: 'projects', key: 'selected' } as const, '')
const openPlanAtom = atom({ plugin: 'projects', key: 'openPlan' } as const, '')
const unfoldedAtom = atom({ plugin: 'projects', key: 'unfolded' } as const, [])
const busyAtom = atom({ plugin: 'projects', key: 'busy' } as const, null)
const errorAtom = atom({ plugin: 'projects', key: 'error' } as const, '')

const PANE = 'projects'
const HUB_PANE = 'projects'
// Below build.ts's LIVE_MS, so a project still working stays live between two reads.
const REFRESH_MS = 120_000
const DEFAULT_COLUMNS = 48
// The board's read time on disk tells every chat how old it is (fresh.ts reads it again past ten minutes), so an
// unchanged board is still written this often.
const REWRITE_MS = 5 * 60_000

type Timer = { cancel: () => void }
const kept = { paths: null as Paths | null, writtenAt: 0, isReading: false, waitingEstimate: null as readonly string[] | null, hasReadError: false, timer: null as Timer | null, platform: 'darwin', written: '', wasDrawn: false, ticket: 0, isEnded: false, hasAskedPaths: false }
const motion = paneMotion()
const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))

function ioOf($: EngineInterface): Io {
  return {
    list: dir => $.fs.list(dir),
    read: (path, range) => (range === undefined ? $.fs.read(path) : $.fs.read(path, range)),
    write: (path, text) => $.fs.write(path, text),
    log: text => $.ui.log(text, { to: 'debug' }),
    exists: path => $.fs.exists(path),
    isDir: async path => (await $.fs.stat(path)).kind === 'dir',
    spawn: argv => $.process.spawn({ argv, env: { LC_ALL: 'C' } }),
    run: (argv, timeoutMs) => $.process.run(argv, { timeoutMs }),
    now: () => $.clock.now(),
    storeGet: key => $.store.get(key),
    storeSet: (key, value) => $.store.set(key, value),
    complete: async request => {
      const reply = await $.model.complete({ model: 'haiku', effort: 'low', ...request })

      if (!reply.isAnswered) throw new EstimateFailure(failKindOf(reply), `model: ${reply.reason === 'api-error' ? reply.error ?? reply.reason : reply.reason}`)

      return reply.text
    },
  }
}

// Before the first read there is no snapshot, and still a row: it is the only way to the pane that does that first read.
async function writeHub($: EngineInterface, snapshot: Snapshot | null): Promise<void> {
  const say = words()
  const at = await $.clock.now()
  const live = snapshot === null ? 0 : withLiveNow(snapshot, at).projects.filter(project => project.isLive).length
  const detail = snapshot === null ? say.hubHint : say.hubDetail(snapshot.projects.length, live)
  const tone = live > 0 ? 'live' : 'idle'
  // A fresh `at` alone would redraw the hub on every timed read.
  const { value } = await $.state.get({ plugin: 'projects', key: 'hub' })
  if (value?.detail === detail && value?.tone === tone) return
  const card: HubCard = { pane: HUB_PANE, detail, tone, at, title: say.hubTitle, hint: say.hubHint, icon: 'layers', section: 'work' }
  await $.state.set({ plugin: 'projects', key: 'hub' }, card)
}

async function publish($: EngineInterface, snapshot: Snapshot, paths: Paths): Promise<void> {
  await update($, snapshotAtom, () => snapshot)
  await writeHub($, snapshot)
  // The read time alone changing is no reason to rewrite two 100 KB files, until the board on disk looks old.
  const written = JSON.stringify({ ...snapshot, at: 0 })
  if (written === kept.written && snapshot.at - kept.writtenAt < REWRITE_MS) return
  await $.fs.write(`${paths.own}/snapshot.json`, JSON.stringify(snapshot))
  await writeData(ioOf($), paths.own, snapshot)
  kept.written = written
  kept.writtenAt = snapshot.at
}

// One read at a time; a failure keeps the last good list on screen and says what went wrong. A timed read is quiet:
// no "scanning" line every two minutes.
async function refresh($: EngineInterface, isQuiet = false): Promise<void> {
  const { paths } = kept
  // A turn end's full read in this process counts as a read too: the next timed one comes soon enough.
  if (paths === null || kept.isReading || boardGate.isReading) return
  kept.isReading = true
  boardGate.isReading = true
  try {
    if (!isQuiet) await update($, busyAtom, () => ({ label: 'scan', done: 0, total: 1 }))
    await publish($, await collect(ioOf($), paths, () => undefined), paths)
    // Only the read's own failure: an estimate's, shown until the next estimate, stays.
    if (kept.hasReadError) await update($, errorAtom, () => '')
    kept.hasReadError = false
  } catch (error) {
    kept.hasReadError = true
    await update($, errorAtom, () => words().failed(why(error)))
    $.ui.log(`projects: read failed (${why(error)})`, { to: 'debug' })
  } finally {
    kept.isReading = false
    boardGate.isReading = false
    if (!isQuiet) await update($, busyAtom, () => null)
  }
  const waiting = kept.waitingEstimate
  kept.waitingEstimate = null
  if (waiting !== null) await estimate($, waiting)
}

async function estimate($: EngineInterface, roots: readonly string[]): Promise<void> {
  const snapshot = await read($, snapshotAtom)
  if (snapshot === null || kept.paths === null) return
  // A press during the timed read is kept for when it ends, not dropped with the button still showing.
  if (kept.isReading) {
    kept.waitingEstimate = roots
    return
  }
  kept.isReading = true
  const failed: string[] = []
  try {
    for (const [index, root] of roots.entries()) {
      await update($, busyAtom, () => ({ label: 'estimate', done: index, total: roots.length }))
      const project = snapshot.projects.find(one => one.root === root)
      if (project === undefined) continue
      try {
        const made = await estimateOne(ioOf($), project)
        if (made === null) throw new EstimateFailure('empty', 'the model gave no usable answer')
        await saveEstimate(ioOf($), root, made)
      } catch (error) {
        // One project's failure must not stop the rest, nor be wiped by the next one's success.
        failed.push(`${project.name} (${words().why[kindOfError(error)]})`)
        $.ui.log(`projects: estimate failed for ${project.name} (${why(error)})`, { to: 'debug' })
      }
    }
    await update($, errorAtom, () => (failed.length === 0 ? '' : words().noEstimate(failed.join(', '))))
  } finally {
    kept.isReading = false
    await update($, busyAtom, () => null)
  }
  await refresh($)
}

// An open still on its way when the pane closes or the session ends starts nothing: each close takes a new ticket.
async function openPane($: EngineInterface): Promise<void> {
  if (kept.isEnded) return
  const ticket = kept.ticket
  motion.reset()
  const opened = await $.ui.open({ id: PANE, title: words().title, focus: true })
  if (ticket !== kept.ticket || kept.isEnded) return
  if (opened.isPlaced && (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true) {
    await $.state.set({ plugin: 'projects', key: 'shown' }, shownOf(HUB_PANE, await $.clock.now()))
  }
  if (ticket !== kept.ticket || kept.isEnded) return
  void refresh($)
  kept.timer ??= $.clock.every(REFRESH_MS, () => void timedRefresh($))
}

// A pane can go without this mod hearing a close (the app restarted, the engine's own close): the timed read that
// finds it neither listed nor drawn since the last one stops, and the next open starts it again. A tab the desktop
// kept draws while the engine no longer lists it, so a drawing counts as up.
async function timedRefresh($: EngineInterface): Promise<void> {
  const isListed = await $.ui.panes().then(panes => panes.some(pane => pane.id === PANE), () => true)
  const isUp = isListed || kept.wasDrawn
  kept.wasDrawn = false
  if (isUp) return refresh($, true)
  stopTimer()
}

// Where the transcripts and this mod's own files are, the platform, and the last snapshot when none is held, so the
// list is there before any read.
async function settle($: EngineInterface, transcript: string): Promise<void> {
  // A stock Windows names the home folder only in USERPROFILE.
  const home = (await $.env.get('HOME').catch(() => undefined)) || (await $.env.get('USERPROFILE').catch(() => undefined))
  kept.platform = await platformFrom({
    os: () => $.env.get('OS'),
    told: async () => (await $.session.info()).platform,
    uname: async () => (await $.process.run(['uname', '-s'], { timeoutMs: 3000 })).stdout,
  })
  kept.paths = pathsOf(transcript, home ?? '')
  if (kept.paths !== null && (await read($, snapshotAtom)) === null) {
    const saved = await $.fs.read(`${kept.paths.own}/snapshot.json`).catch(() => '')
    if (saved !== '') await update($, snapshotAtom, () => JSON.parse(saved) as Snapshot)
  }
}

// A pane drawn by a load of the mod that never heard the chat start: left as an open leaves it, with the folders
// known, a read under way and the timed read going.
async function wake($: EngineInterface): Promise<void> {
  await settle($, (await $.session.info().catch(() => null))?.transcriptPath ?? '')
  if (kept.paths === null || kept.isEnded) return
  void refresh($, true)
  kept.timer ??= $.clock.every(REFRESH_MS, () => void timedRefresh($))
}

function actionsOf($: EngineInterface, snapshot: Snapshot | null): PaneActions {
  const all = snapshot?.projects ?? []

  return {
    // The project's ledger is read here too: the pane's own write of `selected` does not reach this mod's state.set
    // hook (an event raised beneath a plugin's own call skips its hooks), so only the chat's own project had its list.
    select: root => {
      void update($, unfoldedAtom, () => []).then(() => update($, selectedAtom, () => root))
      if (root !== '') requestsHeld.acts?.load(root)
    },
    togglePlan: path => void update($, openPlanAtom, open => (open === path ? '' : path)),
    openChat: id => {
      const link = chatLink(id)
      if (link !== null) void openLink(ioOf($), { link, platform: kept.platform }).catch((error: unknown) => update($, errorAtom, () => words().failed(why(error))))
    },
    toggleFold: name => void update($, unfoldedAtom, open => (open.includes(name) ? open.filter(one => one !== name) : [...open, name])),
    openBoard: () => {
      if (kept.paths === null || snapshot === null) return
      const { own } = kept.paths
      void writeData(ioOf($), own, snapshot).then(() => openBoard(ioOf($), { own, pluginRoot: $.plugin.root, platform: kept.platform })).catch((error: unknown) => update($, errorAtom, () => words().failed(why(error))))
    },
    estimate: () => void estimate($, all.filter(needsEstimate).map(project => project.root)),
    estimateOne: root => void estimate($, [root]),
    hide: root => {
      void hiddenOf(ioOf($)).then(roots => setHidden(ioOf($), [...roots, root])).then(() => update($, selectedAtom, () => '')).then(() => refresh($))
    },
    showHidden: () => void setHidden(ioOf($), []).then(() => refresh($)),
  }
}

function stopTimer(): void {
  kept.ticket += 1
  kept.timer?.cancel()
  kept.timer = null
}

const goHome = async ($: EngineInterface): Promise<void> => {
  await $.state.set({ plugin: 'projects', key: 'home' }, { at: await $.clock.now() })
}

export const register: Register = on => {
  wireRequests(on)
  on('session.start', async ($, e, next) => {
    // /clear ends a session and starts the next in the same engine.
    kept.isEnded = false
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    await $.command.register({ name: 'projects', description: words().command }).catch(() => undefined)

    return next(e)
  })

  // The transcripts' folder and the last snapshot, so the list and the hub's line are there before any read.
  on('classic.SessionStart', async ($, e, next) => {
    // This hook writes the hub's line, and on the desktop it can run before session.start has read the language.
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    // A stock Windows names the home folder only in USERPROFILE.
    await settle($, typeof e.transcript_path === 'string' ? e.transcript_path : '')
    await writeHub($, await read($, snapshotAtom))

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'projects' }, async $ => {
    await openPane($)

    return {}
  })

  on('state.set', { plugin: 'modz', key: 'open' }, async ($, e, next) => {
    const done = await next(e)
    if ((e.value as { pane?: unknown } | undefined)?.pane === HUB_PANE) await openPane($)

    return done
  }).catch(($, e, next) => next(e))

  on('state.set', { plugin: 'modz', key: 'stage' }, async ($, e, next) => {
    const done = await next(e)
    if (isOffStage(e.value, HUB_PANE)) {
      // The ui.close this raises is beneath this hook's own call, so this mod's ui.close hook never sees it.
      stopTimer()
      await $.ui.close({ id: PANE })
    }

    return done
  }).catch(($, e, next) => next(e))

  on('session.end', ($, e, next) => {
    kept.isEnded = true
    stopTimer()

    return next(e)
  })

  on('ui.close', { id: PANE }, ($, e, next) => {
    stopTimer()

    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    kept.wasDrawn = true
    // A chat already running when the mod loaded (a new build, a reload) never tells this load its start, and its kept
    // tab hears no open: without the folders the list is never read again and the page buttons do nothing. Asked once,
    // and outside the draw, which may write nothing.
    if (kept.paths === null && !kept.hasAskedPaths) {
      kept.hasAskedPaths = true
      $.clock.after(0, () => void wake($))
    }
    const ui = $.ui.resolve(e)
    const nowMs = await $.clock.now()
    const held = await read($, snapshotAtom)
    const snapshot = held === null ? null : withLiveNow(held, nowMs)
    const isHubOn = (await $.state.get({ plugin: 'modz', key: 'isOn' })).value === true
    const selected = await read($, selectedAtom)
    loadOnce($, selected)
    const tree = paneTree(ui, {
      isText: isTextSurface(ui, e.surface),
      snapshot,
      selected,
      openPlan: await read($, openPlanAtom),
      unfolded: await read($, unfoldedAtom),
      busy: await read($, busyAtom),
      error: await read($, errorAtom),
      nowMs,
      columns: e.props.bodyColumns || e.viewport?.columns || DEFAULT_COLUMNS,
      motion,
      acts: actionsOf($, snapshot),
      missing: (snapshot?.projects ?? []).filter(needsEstimate).length,
      home: isHubOn ? HomeButton(ui, () => void goHome($), words().title) : null,
      homeDir: kept.paths?.home ?? '',
    })

    return pinned(e, tree)
  })
}
