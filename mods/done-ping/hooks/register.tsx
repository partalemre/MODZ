import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import { othersRow, pingRow } from './band'
import { othersWatcher, POLL_MS } from './others'
import type { OtherNeed, PingNotice } from '../types'
import { configFrom, donePing, editedPath, endPing, isTestCommand, parseSeconds, permissionPing, projectOf, questionPing } from './ping'
import type { Ping, PingConfig, TestsSeen, TurnEnd } from './ping'
import { AUTO, themeFrom } from './tidemark'
import { isDesktop, ring } from './ring'
import type { RingIo, Rung } from './ring'
import { packAsset } from './pack'
import { pinned } from './pin'
import { setLang } from './lang'
import { isShellTool } from './kit/shell-tool'
import { words } from './words'

const COMMAND = 'done-ping'
const ENABLED_KEY = `${COMMAND}.enabled`
const THRESHOLD_KEY = `${COMMAND}.thresholdSeconds`
const MS_PER_SECOND = 1_000
// One "waiting on you" ping per stretch: a burst of permission asks rings once.
const WAIT_GAP_MS = 15_000
// Any two pings stand at least this far apart, so a question right before the end rings once.
const PING_GAP_MS = 10_000
const DISMISS_AFTER_MS = 20_000
// What `/done-ping test` shows: a turn of 2 dk 14 sn that changed 3 files and passed its tests.
const SAMPLE = { durationMs: 134_000, files: 3, tests: 'pass' as const }
// Notices that outrank this one on the shared line above the prompt.
const cacheTaxNotice = { plugin: 'cache-tax', key: 'notice' } as const
const knowNotice = { plugin: 'you-should-know', key: 'notice' } as const
const reflectNotice = { plugin: 'reflect', key: 'notice' } as const
const budgetNotice = { plugin: 'session-budget', key: 'notice' } as const
const testBadgeNotice = { plugin: 'test-badge', key: 'notice' } as const
const handoffNotice = { plugin: 'handoff', key: 'notice' } as const
const planNotice = { plugin: 'plan-steps', key: 'notice' } as const

const enabledAtom = atom({ plugin: 'done-ping', key: 'isEnabled' } as const, true)
const thresholdAtom = atom({ plugin: 'done-ping', key: 'thresholdSeconds' } as const, null)
const noticeAtom = atom({ plugin: 'done-ping', key: 'notice' } as const, null)
const themeAtom = atom({ plugin: 'done-ping', key: 'theme' } as const, AUTO)
const othersAtom = atom({ plugin: 'done-ping', key: 'others' } as const, [] as readonly OtherNeed[])

const session = {
  project: 'Claude', lastWaitAt: -WAIT_GAP_MS, lastPingAt: -PING_GAP_MS, files: new Set<string>(), tests: null as TestsSeen, noticeId: 0, isBannersOffSaid: false,
}

async function showNotice($: EngineInterface, ping: Ping): Promise<void> {
  session.noticeId += 1
  const id = session.noticeId
  const expiresAt = (await $.clock.now()) + DISMISS_AFTER_MS
  await update($, noticeAtom, () => ({ id, kind: ping.kind, title: ping.title, detail: ping.detail, expiresAt }))
  $.clock.after(DISMISS_AFTER_MS, () => {
    void update($, noticeAtom, current => (current !== null && current.id === id ? null : current))
  })
}

const others = { watcher: null as ReturnType<typeof othersWatcher> | null }

async function lookAtOthers($: EngineInterface): Promise<void> {
  // Off, or nothing attached to draw the row on (a background or -p engine): the sessions folder and `ps` are left alone.
  // Unknown surfaces count as attached: looking, as before, beats never showing the row.
  const surfaces = await $.session.surfaces().catch(() => null)
  if (!(await read($, enabledAtom)) || surfaces?.length === 0) return
  const shown = await others.watcher?.look()
  if (shown == null) return
  await update($, othersAtom, current => (JSON.stringify(current) === JSON.stringify(shown) ? current : shown))
}

// Other sessions that wait on you, looked at every POLL_MS.
async function watchOthers($: EngineInterface): Promise<void> {
  others.watcher = othersWatcher({
    configDir: async () => (await $.env.get('CLAUDE_CONFIG_DIR')) || `${(await $.env.get('HOME')) || (await $.env.get('USERPROFILE')) || ''}/.claude`,
    list: path => $.fs.list(path),
    read: path => $.fs.read(path),
    run: (argv, init) => $.process.run(argv, init),
    sessionId: () => $.session.id(),
  })
  const look = () => lookAtOthers($).catch(() => $.ui.log('done-ping: could not read other sessions', { to: 'debug' }))
  // The timer first: a first look that fails must not leave the session without looks.
  $.clock.every(POLL_MS, () => void look())
  await look()
}

function ioOf($: EngineInterface): RingIo {
  return {
    surfaces: () => $.session.surfaces(),
    toolNames: async () => (await $.tool.list()).map(tool => tool.name),
    checkTool: async (tool, input) => (await $.tool.check({ tool, input } as never)).decision,
    callTool: (tool, input) => $.tool.call({ tool, ...input } as never),
    // The bundle id macOS gives the app that launched this session (Claude, Terminal, Ghostty).
    hostBundle: () => $.env.get('__CFBundleIdentifier'),
    run: (argv, init) => $.process.run(argv, init),
    exists: path => $.fs.exists(path),
    log: text => $.ui.log(text, { to: 'debug' }),
    notifierOff: () => {
      if (session.isBannersOffSaid) return
      session.isBannersOffSaid = true
      $.ui.log(words().bannersOff, { to: 'transcript' })
    },
  }
}

// The pack's clip for this ping; where the surface has no player it plays nothing, said in the debug log alone.
async function playPack($: EngineInterface, ping: Ping, config: PingConfig): Promise<void> {
  const asset = packAsset(config.soundPack, ping.kind)
  if (asset === null) return
  try {
    await $.audio.play({ asset })
  } catch (error) {
    $.ui.log(`done-ping: sound did not play (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
}

// The app's notification or a macOS banner; where neither can show, the shared notice line says it.
// The pack sounds with whatever showed, and stays quiet with it while you are looking.
type Delivery = { config: PingConfig; isForced: boolean; at: number; before: number }

async function deliver($: EngineInterface, ping: Ping, spec: Delivery): Promise<void> {
  let rung: Rung = 'failed'
  try {
    rung = await ring(ioOf($), { ping, ...spec })
  } catch (error) {
    $.ui.log(`done-ping: ping failed (${error instanceof Error ? error.message : 'unknown'})`, { to: 'debug' })
  }
  // Nothing showed, so the gap this ping reserved goes back: the next real ping is not swallowed.
  if (rung === 'quiet' && session.lastPingAt === spec.at) session.lastPingAt = spec.before
  if (rung === 'failed') await showNotice($, ping)
  if (rung !== 'quiet') await playPack($, ping, spec.config)
}

// Rung after the hook's own dispatch so the notification never delays the turn.
async function later($: EngineInterface, ping: Ping, spec: { config: PingConfig; isForced: boolean }): Promise<void> {
  const nowMs = await $.clock.now()
  if (!spec.isForced && nowMs - session.lastPingAt < PING_GAP_MS) return
  const before = session.lastPingAt
  session.lastPingAt = nowMs
  $.clock.after(1, () => void deliver($, ping, { ...spec, at: nowMs, before }))
}

// The desktop app already notifies when a session waits on the person, so a second ping there is noise.
async function waitingOnUser($: EngineInterface, ping: Ping, config: PingConfig): Promise<void> {
  if (!config.isPermissionPing || !(await read($, enabledAtom))) return
  if (await isDesktop(ioOf($))) return
  const nowMs = await $.clock.now()
  if (nowMs - session.lastWaitAt < WAIT_GAP_MS) return
  session.lastWaitAt = nowMs
  await later($, ping, { config, isForced: false })
}

async function thresholdOf($: EngineInterface, config: PingConfig): Promise<number> {
  return (await read($, thresholdAtom)) ?? config.thresholdSeconds
}

async function runCommand($: EngineInterface, args: string, config: PingConfig): Promise<{ text: string }> {
  const word = args.trim().toLowerCase()
  if (word === 'test') {
    const ping = donePing({ project: session.project, ...SAMPLE })
    await later($, ping, { config, isForced: true })

    return { text: words().testSent }
  }
  const seconds = word === '' ? null : parseSeconds(word)
  if (word !== '' && seconds === null) return { text: words().usage }
  if (seconds !== null) {
    await update($, thresholdAtom, () => seconds)
    await $.store.set(THRESHOLD_KEY, seconds)

    return { text: words().thresholdSet(seconds) }
  }
  const isOn = !(await read($, enabledAtom))
  await update($, enabledAtom, () => isOn)
  await $.store.set(ENABLED_KEY, isOn)

  return { text: words().switched(isOn, await thresholdOf($, config)) }
}

async function hasLouderNotice($: EngineInterface): Promise<boolean> {
  const others: { value?: unknown }[] = [
    await $.state.get(cacheTaxNotice as never), await $.state.get(knowNotice as never),
    await $.state.get(reflectNotice as never), await $.state.get(budgetNotice as never),
    await $.state.get(testBadgeNotice as never), await $.state.get(handoffNotice as never),
    await $.state.get(planNotice as never),
  ]

  return others.some(other => other.value !== undefined && other.value !== null)
}

async function loadSettings($: EngineInterface, cwd: string): Promise<void> {
  session.project = projectOf(cwd)
  const saved = await $.store.get(ENABLED_KEY)
  await update($, enabledAtom, () => saved !== false)
  const threshold = await $.store.get(THRESHOLD_KEY)
  if (typeof threshold === 'number') await update($, thresholdAtom, () => threshold)
  const pinned = await $.env.get('MODZ_THEME').catch(() => undefined)
  await update($, themeAtom, () => themeFrom(pinned))
  await $.command.register({ name: COMMAND, description: words().help })
}

async function turnEnded($: EngineInterface, e: TurnEnd, config: PingConfig): Promise<void> {
  const isLong = e.durationMs >= (await thresholdOf($, config)) * MS_PER_SECOND
  if (e.agentId !== undefined || e.isAborted || !isLong || !(await read($, enabledAtom))) return
  const ping = endPing({ ...e, project: session.project, files: session.files.size, tests: session.tests })
  // The desktop app sends its own turn-end notice; ring there only for what it lacks (failed tests, an error).
  if (ping.kind !== 'fail' && (await isDesktop(ioOf($)))) return
  await later($, ping, { config, isForced: false })
}

type On = Parameters<Register>[0]

// Asks that wait on the person (a question, a permission dialog) and the files a turn changes.
function registerWaiting(on: On, config: PingConfig): void {
  on('tool.call', async ($, e, next) => {
    if (e.tool === 'AskUserQuestion') {
      const ping = questionPing(session.project, e as unknown as Record<string, unknown>)
      await waitingOnUser($, ping, config).catch(() => $.ui.log('done-ping: question ping failed', { to: 'debug' }))
    }
    const ran = await next(e)
    const path = editedPath(e as unknown as Record<string, unknown>)
    const isRun = ran.deny === undefined
    if (path !== null && isRun && ran.isError !== true) session.files.add(path)
    if (isShellTool(e.tool) && isRun && isTestCommand((e as { command?: unknown }).command)) session.tests = ran.isError === true ? 'fail' : 'pass'

    return ran
  }).catch(async ($, e, next) => next(e))

  on('tool.check', async ($, e, next) => {
    const verdict = await next(e)
    if (verdict.decision === 'ask' && e.tool_use_id !== undefined) {
      const ping = permissionPing(session.project, String(e.tool), (e.input ?? {}) as Record<string, unknown>)
      await waitingOnUser($, ping, config).catch(() => $.ui.log('done-ping: permission ping failed', { to: 'debug' }))
    }

    return verdict
  }).catch(async ($, e, next) => next(e))
}

export const register: Register = (on, options) => {
  const config = configFrom(options)

  on('session.start', async ($, e, next) => {
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    await loadSettings($, e.cwd).catch(() => $.ui.log('done-ping: could not load settings', { to: 'debug' }))
    // The desktop app's sidebar already marks a session that waits on you.
    if (config.isPermissionPing && !(await isDesktop(ioOf($)))) await watchOthers($).catch(() => $.ui.log('done-ping: could not watch other sessions', { to: 'debug' }))

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => runCommand($, e.args, config))

  on('turn.start', async ($, e, next) => {
    session.files.clear()
    session.tests = null

    return next(e)
  })

  registerWaiting(on, config)

  on('turn.complete', async ($, e, next) => {
    await turnEnded($, e, config).catch(() => $.ui.log('done-ping: done ping failed', { to: 'debug' }))

    return next(e)
  })

  registerBand(on)
}

// The fallback row: drawn above the others, and stepping aside once the person writes again.
function registerBand(on: On): void {
  on('prompt.submit', async ($, e, next) => {
    if ((await read($, noticeAtom)) !== null) await update($, noticeAtom, () => null)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const theirs = await next(e)
    const notice: PingNotice | null = await read($, noticeAtom)
    if (e.props.hasSurvey || (await hasLouderNotice($))) return theirs
    if (notice === null) return othersBand($, e, theirs)
    const band = {
      notice, columns: e.props.bodyColumns, theme: await read($, themeAtom), isRich: e.surface !== 'terminal',
      onDismiss: () => update($, noticeAtom, () => null),
    }

    const ui = $.ui.resolve(e)

    return pinned(e, pingRow(ui, band, theirs))
  })
}

// Another session's wait takes the line only while this one has no notice of its own and the ping is on.
async function othersBand($: EngineInterface, e: Parameters<EngineInterface['ui']['resolve']>[0], theirs: RenderElement) {
  const list = await read($, othersAtom)
  if (list.length === 0 || !(await read($, enabledAtom))) return theirs
  const onDismiss = () => {
    others.watcher?.hide(list)
    void update($, othersAtom, () => [])
  }

  return pinned(e, othersRow($.ui.resolve(e), { list, onDismiss }, theirs))
}
