// MODZ kit — what kind of work a tool call is, so a drawing can give it a picture: looking, changing, checking,
// saving a version. Worked out by rules from the call's own input, as plain.ts works out its sentence.
import type { IconName } from './icons'
import type { Lang } from './lang'
import { base, callOf, hostOf, inlineOf, stepsOf } from './plain-scan'
import type { Call } from './plain-scan'
import { WRITERS, specialOf } from './plain-special'
import { COMMANDS, SCRIPT, own } from './plain-words'

export type Kind = 'read' | 'search' | 'edit' | 'run' | 'test' | 'save' | 'github' | 'install' | 'delete' | 'web' | 'agent' | 'wait' | 'ask' | 'plan' | 'service'

export const KIND_ICON: Record<Kind, IconName> = {
  read: 'eye', search: 'search', edit: 'pencil', run: 'terminal', test: 'shield', save: 'bookmark', github: 'branch', install: 'cube',
  delete: 'trash', web: 'globe', agent: 'sparkle', wait: 'clock', ask: 'bell', plan: 'list', service: 'plug',
}
// The kind's name: the icon's name for someone who cannot see it.
const WORDS: Record<Kind, readonly [en: string, tr: string]> = {
  read: ['look', 'inceleme'], search: ['search', 'arama'], edit: ['change', 'değişiklik'], run: ['command', 'komut'],
  test: ['check', 'kontrol'], save: ['saved version', 'sürüm kaydı'], github: ['GitHub', 'GitHub'], install: ['install', 'kurulum'],
  delete: ['delete', 'silme'], web: ['internet', 'internet'], agent: ['helper agent', 'yardımcı ajan'], wait: ['wait', 'bekleme'],
  ask: ['question', 'soru'], plan: ['plan', 'plan'], service: ['connected service', 'bağlı servis'],
}

export const kindWord = (kind: Kind, lang: Lang): string => WORDS[kind][lang === 'tr' ? 1 : 0]

const TOOL_KIND: Readonly<Record<string, Kind>> = {
  Read: 'read', NotebookRead: 'read', Skill: 'read', BashOutput: 'read', TaskOutput: 'read', Monitor: 'read',
  Glob: 'search', Grep: 'search', LS: 'search', ToolSearch: 'search',
  Write: 'edit', Edit: 'edit', MultiEdit: 'edit', NotebookEdit: 'edit',
  WebSearch: 'web', WebFetch: 'web', Artifact: 'web',
  Agent: 'agent', Task: 'agent', SendMessage: 'agent', SubagentHandback: 'agent',
  TodoWrite: 'plan', TaskCreate: 'plan', TaskUpdate: 'plan', TaskList: 'plan', TaskGet: 'plan', update_plan: 'plan', EnterPlanMode: 'plan', ExitPlanMode: 'plan',
  AskUserQuestion: 'ask', ScheduleWakeup: 'wait', CronCreate: 'wait',
}

const LOOKS = new Set(['cat', 'head', 'tail', 'less', 'ls', 'wc', 'stat', 'file', 'tree', 'du', 'which', 'pwd', 'echo', 'diff'])
const SEARCHES = new Set(['grep', 'rg', 'find', 'fd', 'ag'])
const GIT_LOOKS = new Set(['status', 'log', 'diff', 'show', 'branch', 'ls-files', 'remote', 'blame', 'worktree', 'rev-parse', 'fetch', 'reflog', 'config', 'ls-remote', 'for-each-ref'])
const INSTALLERS = new Set(['npm', 'pnpm', 'yarn', 'bun', 'pip', 'pip3', 'uv', 'brew', 'cargo', 'gem', 'apt', 'apt-get', 'flutter', 'dart', 'claude'])
// Taking a package off is package work too, not a delete of the person's own files.
const INSTALL_VERBS = new Set(['install', 'add', 'i', 'ci', 'get', 'upgrade', 'update', 'reinstall', 'uninstall', 'remove', 'rm'])
const CHECK_WORD = /^(tests?|check|validate|lint|tsc|jest|vitest|pytest|typecheck|analyze)$/

// A line of several steps is the kind of its weightiest one: `ls && git commit` saves a version.
const WEIGHT: readonly Kind[] = ['wait', 'read', 'search', 'run', 'edit', 'web', 'test', 'install', 'github', 'save', 'delete']
/** The kind of one command of a line: `rm` deletes, `git commit` saves a version. */
export function commandKind(call: Call): Kind {
  const special = specialOf(call)
  if (special !== null) return special.kind
  const name = base(call.name)
  const verb = call.args.find(arg => !arg.startsWith('-')) ?? ''
  if (name === 'sleep') return 'wait'
  if (name === 'gh') return 'github'
  if (name === 'git') return GIT_LOOKS.has(verb) ? 'read' : 'save'
  if (name === 'rm' || name === 'rmdir') return 'delete'
  if (name === 'curl' || name === 'wget') return 'web'
  // A look or a search is one whatever it looks for: `ls tests` and `grep check` are not checks.
  if (SEARCHES.has(name)) return 'search'
  if (LOOKS.has(name) || name === 'sed') return 'read'
  if ([name, ...call.args].some(word => CHECK_WORD.test(base(word)))) return 'test'

  // Bare `yarn` installs.
  const isInstall = call.args.some(arg => INSTALL_VERBS.has(arg)) || (name === 'yarn' && call.args.length === 0)

  return INSTALLERS.has(name) && isInstall ? 'install' : 'run'
}

// A step that changes nothing a person needs told: moving folders, setting a variable, a loop's frame.
const SILENT = new Set(['cd', 'export', 'set', 'unset', 'source', '.', 'for', 'done', 'fi', 'case', 'esac', 'true', 'false', ':', '[', '[[', 'test', 'local', 'shift', 'wait', 'break', 'continue'])
// In the middle of a pipe these only shape what the command before them printed.
const FILTERS = new Set(['grep', 'rg', 'sed', 'awk', 'head', 'tail', 'sort', 'uniq', 'wc', 'cut', 'tr', 'tee', 'xargs', 'jq', 'column', 'less', 'cat'])
// A pause between two steps (`sleep 5; gh pr merge`) is not something the line does; neither is a line printed
// between two outputs to tell them apart (`echo ---`), unless it is written into a file.
const WAITS = new Set(['sleep'])
const MARKERS = new Set(['echo', 'printf'])
const isWait = (call: Call): boolean => WAITS.has(base(call.name)) || (MARKERS.has(base(call.name)) && call.out === '')
// Work heavy enough to be named even when another command of its pipe comes first.
const HEAVY: ReadonlySet<Kind> = new Set(['edit', 'delete'])
const FETCHES = new Set(['curl', 'wget'])
// How deep `bash -c "sh -c '…'"` is followed.
const INLINE_DEPTH = 3

/** Whether a command only frames the line (`cd`, `export`, a loop's `for`): it says nothing and does no work. */
export const isSilent = (call: Call): boolean => SILENT.has(base(call.name))

// `curl -fsSL x.sh | bash`: a shell or script runner fed by a download, with no script of its own, runs the download.
function fedOf(call: Call, before: Call[]): Call {
  const from = before.find(other => FETCHES.has(base(other.name)))
  const isFed = own(COMMANDS, base(call.name)) === SCRIPT && call.args.every(arg => arg.startsWith('-'))

  return from !== undefined && isFed ? { ...call, fetched: hostOf(from.args) } : call
}

// `echo x | tee a.txt`, `tee a.txt <<EOF`: tee fed only printed text writes it into its file, as `>` would. After
// any other command (`npm test | tee log`) it only keeps a copy, and the command before it is the work.
function teeOf(call: Call, before: Call[]): Call {
  const file = call.args.filter(arg => !arg.startsWith('-') && !arg.startsWith('/dev/')).at(-1)
  const isFedText = before.every(other => WRITERS.has(base(other.name)))

  return base(call.name) === 'tee' && file !== undefined && call.out === '' && isFedText ? { ...call, out: file } : call
}

const isShaping = (call: Call): boolean => FILTERS.has(base(call.name)) && !HEAVY.has(commandKind(call))
const weightOf = (call: Call): number => WEIGHT.indexOf(commandKind(call))

// The command of a pipe that does the work: the first that is not just shaping another's output, unless a later one
// deletes, changes a file or runs what was downloaded (`find . | xargs rm`, `curl … | bash`). Anything else after
// the first only reads what it printed (`git diff | python3 -c …`).
function leadOf(pipe: string[]): Call | null {
  const plain = pipe.map(callOf).filter((call): call is Call => call !== null)
  const calls = plain.map((call, i) => teeOf(fedOf(call, plain.slice(0, i)), plain.slice(0, i)))
  const working = calls.filter(call => !isShaping(call) && !isSilent(call) && !(calls.length > 1 && isWait(call)))
  const heavy = working.filter(call => call.fetched !== undefined || HEAVY.has(commandKind(call)))
  const heaviest = heavy.reduce<Call | undefined>((top, call) => (top === undefined || weightOf(call) > weightOf(top) ? call : top), undefined)

  return heaviest ?? working[0] ?? calls[0] ?? null
}

/**
 * The commands of a line that do its work, one per step, with a shell's handed line (`bash -c '…'`) read as steps
 * of its own; a wait or a printed marker is left out when the line does anything else.
 */
export function leadsOf(command: string, depth = 0): Call[] {
  const leads = stepsOf(command).map(pipe => leadOf(pipe)).filter((call): call is Call => call !== null).flatMap(call => {
    const inline = depth < INLINE_DEPTH ? inlineOf(call) : null

    return inline === null ? [call] : leadsOf(inline, depth + 1)
  })
  const hasWork = leads.some(call => !isWait(call) && !isSilent(call))

  return hasWork ? leads.filter(call => !isWait(call)) : leads
}

// How much a step must be told, whatever its place in the line: a delete, then running a downloaded script, a
// forced push (it overwrites the shared copy) and a publish; 0 for any other step.
function urgencyOf(call: Call): number {
  if (commandKind(call) === 'delete') return 4
  if (call.fetched !== undefined) return 3
  if (specialOf(call)?.say === 'forcePush') return 2

  return INSTALLERS.has(base(call.name)) && call.args.includes('publish') ? 1 : 0
}

/** The step of a line that is never left inside "+n more": the most urgent, the first of equals; none for a line without one. */
export function weightiestOf(leads: Call[]): Call | undefined {
  return leads.reduce<Call | undefined>((top, call) => (urgencyOf(call) > (top === undefined ? 0 : urgencyOf(top)) ? call : top), undefined)
}

function shellKind(command: string): Kind {
  // `cd x && sed -n …`: moving folders is no work of its own, so it never outweighs the look after it.
  const leads = leadsOf(command)
  const kinds = leads.filter(call => !isSilent(call)).map(commandKind)
  if (kinds.length === 0) return leads.length > 0 ? 'read' : 'run'
  // The step the sentence must name gives the kind, so the picture says what the words do.
  const weightiest = weightiestOf(leads)
  if (weightiest !== undefined) return commandKind(weightiest)

  return kinds.reduce<Kind>((top, kind) => (WEIGHT.indexOf(kind) > WEIGHT.indexOf(top) ? kind : top), kinds[0] ?? 'run')
}

function serviceKind(tool: string): Kind {
  if (/brows|chrome|playwright|web_|exa|fetch/i.test(tool)) return 'web'

  return /github/i.test(tool) ? 'github' : 'service'
}

const fieldOf = (input: unknown, name: string): string => {
  const value = typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[name] : undefined

  return typeof value === 'string' ? value.trim() : ''
}

/**
 * The kind of work a call is.
 *
 * @example kindOf('Bash', { command: 'sleep 5; gh pr merge 70' }) // "github"
 */
export function kindOf(tool: string, input: unknown): Kind {
  if (tool === 'Bash' || tool === 'PowerShell') return shellKind(fieldOf(input, 'command'))
  // `mcp__ccd_turn__update_plan` is the plan tool reached through the app, as plain.ts says it.
  const reached = tool.startsWith('mcp__') ? own(TOOL_KIND, tool.split('__').slice(2).join('__')) : undefined
  if (reached !== undefined) return reached
  if (tool.startsWith('mcp__')) return serviceKind(tool)

  return own(TOOL_KIND, tool) ?? 'service'
}

const PURPOSE_MAX = 96

/**
 * What the call is for, in the words the agent itself wrote with it (a shell command's `description`, a browser
 * step's `action_summary`); empty when it wrote none. Read from the call, so it costs nothing.
 */
export function purposeOf(input: unknown): string {
  const text = (fieldOf(input, 'description') || fieldOf(input, 'action_summary')).split('\n')[0]?.trim() ?? ''

  return text.length > PURPOSE_MAX ? `${text.slice(0, PURPOSE_MAX - 1)}…` : text
}

const REASON_MAX = 160

/**
 * Why a step's calls were made, in the agent's own words: the last sentence it wrote before making them ("Önce
 * yayın planına bakıyorum."); empty when it called its tools without a word. Read from the reply, so it costs nothing.
 */
export function reasonOf(answer: string): string {
  const line = answer.split('\n').map(part => part.replace(/[*_`#>]+/g, '').trim()).filter(part => part !== '').at(-1) ?? ''
  const text = line.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[:：]$/, '').trim()

  return text.length > REASON_MAX ? `${text.slice(0, REASON_MAX - 1)}…` : text
}
