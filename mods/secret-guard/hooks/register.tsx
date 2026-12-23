import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { isGuarded, isRiskyAsIs, shellWriteHits } from './bash-writes'
import { HEADER, cardTree, described } from './card'
import { findSecrets } from './detect'
import { blockedDeny, failedDeny, isMovable, moveYourselfDeny, pendingOf, unattendedDeny } from './findings'
import type { Found } from './findings'
import { gitSteps, isEnvFile, scanStep } from './git'
import { gitHost } from './git-host'
import { homeFrom } from './kit/os-path'
import { readableLine } from './kit/powershell-unix'
import { SHELL_TOOL, isShellTool } from './kit/shell-tool'
import { maskTree } from './mask'
import { appendText, envLines, envRootOf, hasEnvIgnore, parseEnv, planEntries, rewrite, withTokens } from './move'
import { bashCommand, scrubbedContent, withNote, withTokenNote } from './placeholders'
import { maskedProps } from './rec'
import { hookSkillShell } from './skill-shell'
import { isNewStatus, statusText } from './status'
import { fileText, isFileTool, patchedFields, pathOf } from './tools'
import { clearVault, hasTokens, hide, sessionVault, tokenHits } from './vault'
import { setLang } from './lang'
import { resolveLight } from './theme'
import { words } from './words'

type On = Parameters<Register>[0]

const COMMAND = 'secret-guard'
const REC_COMMAND = 'rec'
const STORE_KEY = 'secret-guard.enabled'
const DEFAULT_COLUMNS = 100

const pendingAtom = atom({ plugin: 'secret-guard', key: 'pending' } as const, null)
const enabledAtom = atom({ plugin: 'secret-guard', key: 'isEnabled' } as const, true)
// Recording mode is the session's: off at start, kept across a reload of the mod.
const recordingAtom = atom({ plugin: 'secret-guard', key: 'isRecording' } as const, false)
// `isEnabled` mirrors the atom for the fail-closed handler, which may run where `$` calls reject.
const session = { cwd: '', isLight: false, isEnabled: true }

// `notes`: what the scan left out, told to Claude when the call runs.
async function inspect($: EngineInterface, input: Record<string, unknown>, notes: string[]): Promise<Found | null> {
  const found: Found = { secrets: [], envFiles: [], path: null, command: String(input.command ?? ''), notes }
  // The desktop starts a session in a parked folder and moves it to its project later, with no session.start: the
  // folder is asked for now, or git is started in one that is gone and every commit is refused.
  session.cwd = (await $.session.cwd().catch(() => '')) || session.cwd
  if (isFileTool(input)) {
    const path = pathOf(input)
    if (path === null || isEnvFile(path)) return null
    found.path = path
    const text = fileText(input)
    found.secrets = [...findSecrets(text, path), ...tokenHits(sessionVault, text)].map(secret => ({ ...secret, where: `${path}:${secret.line}` }))
  } else if (isShellTool(input.tool) && typeof input.command === 'string') {
    const home = await homeFrom(name => (name === 'HOME' ? $.env.get('HOME') : $.env.get('USERPROFILE'))).catch(() => '')
    found.line = readableLine(input.tool, input.command)
    for (const step of gitSteps(found.line)) await scanStep(gitHost($, { cwd: session.cwd, home }), step, found)
    found.secrets.push(...shellWriteHits(input, sessionVault))
  }
  found.envFiles = [...new Set(found.envFiles)]
  found.secrets = [...new Map(found.secrets.map(secret => [secret.token ?? secret.value, secret])).values()]

  return found.secrets.length + found.envFiles.length === 0 ? null : found
}

const HUB = { plugin: 'secret-guard', key: 'hub' } as const
const HUB_SUBJECT_CHARS = 30

// The MODZ panel's line while a write waits on the question (null: nothing waits). This mod has no pane, so the
// card says so (`isBandOnly`); telling the panel must never fail the guard.
async function tellHub($: EngineInterface, subject: string | null): Promise<void> {
  const short = subject !== null && subject.length > HUB_SUBJECT_CHARS ? `${subject.slice(0, HUB_SUBJECT_CHARS)}…` : subject
  const said = short === null ? { detail: '', tone: 'idle' as const } : { detail: words().hubWaiting(short), tone: 'warn' as const }
  try {
    await $.state.set(HUB, { pane: 'secret-guard', ...said, at: await $.clock.now().catch(() => Date.now()), title: 'Secret Guard', icon: 'key', section: 'safety', isBandOnly: true })
  } catch {
    $.ui.log('secret-guard: could not tell the MODZ panel', { to: 'debug' })
  }
}

async function askUser($: EngineInterface, found: Found): Promise<string> {
  const pending = pendingOf(found, session.cwd)
  const options = pending.options.map(option => option.label)
  await update($, pendingAtom, () => pending)
  await tellHub($, pending.subject)
  let answer = ''
  try {
    answer = await $.ui.ask(words().question, { options, header: HEADER })
  } catch {
    $.ui.log('secret-guard: question dismissed, call cancelled', { to: 'debug' })
  }
  await update($, pendingAtom, () => null)
  await tellHub($, null)

  return answer
}

async function writeEnv($: EngineInterface, found: Found) {
  const { root, isRepo } = await envRootOf({ path: found.path ?? session.cwd, cwd: session.cwd, exists: path => $.fs.exists(path) })
  const envPath = `${root}/.env`
  const existing = (await $.fs.exists(envPath)) ? await $.fs.read(envPath) : ''
  const entries = planEntries(found.secrets, parseEnv(existing))
  await $.fs.write(envPath, appendText(existing, envLines(entries)))
  if (isRepo) {
    const ignorePath = `${root}/.gitignore`
    const ignore = (await $.fs.exists(ignorePath)) ? await $.fs.read(ignorePath) : ''
    if (!hasEnvIgnore(ignore)) await $.fs.write(ignorePath, appendText(ignore, '.env\n'))
  }

  return { entries, envPath }
}

// A subagent's call, or a session nothing draws (a -p run): nobody can answer the card, so nothing is moved.
async function isUnattended($: EngineInterface, e: { agentId?: string }): Promise<boolean> {
  return e.agentId !== undefined || (await $.session.surfaces()).length === 0
}

async function showStatus($: EngineInterface): Promise<void> {
  const text = statusText({ isRecording: await read($, recordingAtom), keptCount: sessionVault.byValue.size })
  if (isNewStatus(text)) $.ui.status(text)
}

async function refreshTheme($: EngineInterface): Promise<void> {
  const rows = await $.config.list()
  const hints = { override: await $.env.get('MODZ_THEME'), theme: rows.find(row => row.key === 'theme')?.value, colorfgbg: await $.env.get('COLORFGBG') }
  if (resolveLight(hints) === resolveLight({ ...hints, systemDark: false })) {
    session.isLight = resolveLight(hints)

    return
  }
  const mac = await $.process.run(['defaults', 'read', '-g', 'AppleInterfaceStyle'], { timeoutMs: 2000 })
  session.isLight = resolveLight({ ...hints, systemDark: mac.exitCode === 0 ? mac.stdout.trim() === 'Dark' : false })
}

function hookSession(on: On): void {
  on('session.start', async ($, e, next) => {
    setLang(await $.env.get('MODZ_LANG').catch(() => undefined))
    try {
      session.cwd = e.cwd
      const saved = await $.store.get(STORE_KEY)
      session.isEnabled = saved !== false
      await update($, enabledAtom, () => session.isEnabled)
      await $.command.register({ name: COMMAND, description: words().commandLine })
      await $.command.register({ name: REC_COMMAND, description: words().recCommandLine })
      await showStatus($)
    } catch {
      $.ui.log('secret-guard: could not load settings', { to: 'debug' })
    }
    await refreshTheme($).catch(() => $.ui.log('secret-guard: could not read the theme, drawing dark', { to: 'debug' }))

    return next(e)
  })
  // A cleared chat holds no placeholder any more: the values go with it.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') {
      clearVault(sessionVault)
      await showStatus($)
    }

    return next(e)
  })
}

function hookCommand(on: On): void {
  on('command.run', { command: COMMAND }, async $ => {
    const isOn = !(await read($, enabledAtom))
    session.isEnabled = isOn
    await update($, enabledAtom, () => isOn)
    await $.store.set(STORE_KEY, isOn)

    return { text: words().toggled(isOn) }
  })
  on('command.run', { command: REC_COMMAND }, async $ => {
    const isOn = !(await read($, recordingAtom))
    await update($, recordingAtom, () => isOn)
    await showStatus($)

    return { text: words().recToggled(isOn) }
  })
}

// What the scan left out, told to Claude with the call's result.
const withNotes = <R extends { deny?: unknown; context?: readonly string[] }>(notes: string[], ran: R): R =>
  ran.deny === undefined && notes.length > 0 ? { ...ran, context: [...(ran.context ?? []), ...notes] } : ran

function hookCall(on: On): void {
  on('tool.call', async ($, e, next) => {
    if (!(await read($, enabledAtom))) return next(e)
    const input = e as unknown as Record<string, unknown>
    const notes: string[] = []
    const found = await inspect($, input, notes)
    if (found === null) return withNotes(notes, withTokenNote(input, await next(e)))
    if (await isUnattended($, e)) {
      // A placeholder alone puts no secret in the file, and only the card could offer to move the value behind it.
      if (found.envFiles.length > 0 || found.secrets.some(secret => secret.token === undefined)) return { deny: unattendedDeny(found) }

      return withTokenNote(input, await next(e))
    }

    const answer = await askUser($, found)
    if (answer === words().allow) return withTokenNote(input, await next(e))
    if (found.secrets.length === 0 || answer !== words().move(found.secrets.length)) return { deny: blockedDeny(found) }
    if (!isMovable(found)) return { deny: moveYourselfDeny(found) }
    const { entries, envPath } = await writeEnv($, found)
    const path = found.path ?? ''
    const spelled = withTokens(entries, found.secrets.map(secret => secret.token))
    const ran = await next({ ...e, ...patchedFields(input, text => rewrite(text, { path, entries: spelled })) } as typeof e)
    const note = `secret-guard moved ${entries.length} secret(s) from ${path} into ${envPath} as ${entries.map(entry => entry.name).join(', ')}; the file now reads them from the environment. Make sure the program loads .env.`

    return ran.deny === undefined ? { ...ran, context: [...(ran.context ?? []), note] } : ran
  }).catch(($, e, next) => {
    // Fail closed: a guard that threw or overran refuses the write it could not check (the engine would run it).
    const kind: string = next.error.kind // an older engine still reports 're-entry'; its types no longer list it
    if (kind !== 're-entry' && next.called) return next(e)
    const input = e as unknown as Record<string, unknown>
    let isRisky = true
    try {
      isRisky = session.isEnabled && (kind === 're-entry' ? isRiskyAsIs(input, sessionVault) : isGuarded(input))
    } catch {
      // Not even the text could be read: refuse.
    }

    return isRisky ? { deny: failedDeny(next.error.message ?? next.error.kind) } : next(e)
  })
}

// Placeholders: the prompt hides pasted secrets, a shell command gets them back, tool output hides them again.
function hookPlaceholders(on: On): void {
  on('prompt.submit', async ($, e, next) => {
    if (!(await read($, enabledAtom))) return next(e)
    const text = hide(sessionVault, e.text)
    if (text === e.text) return next(e)
    const entered = await next({ ...e, text })
    await showStatus($)

    return entered
  })
  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)

    return { ...composed, sections: withNote(composed.sections) }
  })
  on('tool.call', { tool: SHELL_TOOL }, async ($, e, next) => {
    const command = String((e as { command?: unknown }).command ?? '')
    if (!hasTokens(command)) return next(e)
    const revealed = bashCommand(command)

    return 'deny' in revealed ? revealed : next({ ...e, command: revealed.command } as typeof e)
  })
  on('session.append', async ($, e, next) => {
    const content = scrubbedContent({ door: e.door, content: e.message.content })

    return content === null ? next(e) : next({ ...e, message: { ...e.message, content } })
  })
}

function hookRender(on: On): void {
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const pending = await read($, pendingAtom)
    if (pending === null) return next(e)
    const ui = $.ui.resolve(e)
    const { Box } = ui
    const theirs = await next({ ...e, props: { ...e.props, questions: described(e.props.questions, pending) } })
    const spec = { width: e.viewport?.columns ?? DEFAULT_COLUMNS, isLight: session.isLight, surface: e.surface }

    return (
      <Box flexDirection="column" rowGap={1}>
        {cardTree(ui, pending, spec)}
        {theirs}
      </Box>
    )
  })
  // Recording mode masks the props on the way down, for the engine's own drawing, and the tree that comes
  // back, for whatever a hook beneath drew (a skin), so it holds whichever way the plugins are stacked.
  on('ui.render', { component: ['UserMessage', 'AssistantMessage', 'ToolUse', 'ToolResult'] }, async ($, e, next) => {
    if (!(await read($, recordingAtom))) return next(e)
    const known = [...sessionVault.byValue.keys()]
    const props = maskedProps(e.component, e.props, known)
    const tree = await next(props === e.props ? e : ({ ...e, props } as typeof e))

    return maskTree(tree, known)
  })
}

export const register: Register = on => {
  hookSession(on)
  hookCommand(on)
  hookCall(on)
  hookSkillShell(on)
  hookPlaceholders(on)
  hookRender(on)
}
