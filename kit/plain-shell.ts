// MODZ kit — a shell command line said in plain words (see plain.ts). The line is split into its steps
// (`a && b; c | d`), each step is looked up by its command's name, and the first few are joined. Rules only: no
// model, no process; an unknown command is named as it is rather than guessed at.
import type { Lang } from './lang'
import { base, callOf, dropOptions, isFlag, stepsOf } from './plain-scan'
import type { Call } from './plain-scan'
import { COMMANDS, FAMILIES, SCRIPT, SERVICE, SHELL, fill, own, textOf } from './plain-words'
import type { Entry, Family, Named } from './plain-words'

// How many steps a sentence names before it counts the rest.
const STEPS_SHOWN = 2
const NAME_MAX = 40

// A step that changes nothing a person needs told: moving folders, setting a variable, a loop's frame.
const SILENT = new Set(['cd', 'export', 'set', 'unset', 'source', '.', 'for', 'done', 'fi', 'true', 'false', ':', '[', '[[', 'test', 'local', 'shift', 'wait', 'break', 'continue'])
// In the middle of a pipe these only shape what the command before them printed.
const FILTERS = new Set(['grep', 'rg', 'sed', 'awk', 'head', 'tail', 'sort', 'uniq', 'wc', 'cut', 'tr', 'tee', 'xargs', 'jq', 'column', 'less', 'cat'])
// These fetch a tool and run it: the tool is the next word.
const FETCHERS = new Set(['npx', 'bunx', 'uvx', 'pipx'])
// `bunx -p typescript@5 tsc`: the package named after -p is fetched, the word after it is run.
const FETCH_VALUES = new Set(['-p', '--package', '--from'])
// After these the next word is the job (`npm run build`, `python -m pytest`).
const PASS_ON = new Set(['run', 'run-script', 'exec', 'x', 'dlx', '-m', 'plugin'])
const INLINE = new Set(['-c', '-e', '-'])
// A sentence that opens with one of these keeps its capital when it follows another.
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|JSON|Python|iOS|Mac)/

const clip = (text: string): string => (text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text)

const namedOf = (kind: Named | undefined, args: string[]): string => {
  const plain = args.filter(arg => !isFlag(arg) && !/^\d+$/.test(arg))
  if (kind === 'first') return clip(base(plain[0] ?? ''))
  if (kind === 'host') return /^[a-z]+:\/\/([^/?#]+)/i.exec(plain.find(arg => arg.includes('://')) ?? '')?.[1] ?? ''
  if (kind === 'file') return clip(base(plain.at(-1) ?? ''))

  return kind === 'arg' ? clip(plain[0] ?? '') : ''
}

const say = (entry: Entry, lang: Lang, x = ''): string => fill(textOf(entry, lang), x)

// A family's sentence: the word after the command picks it; `run`, `-m` and the like pass the choice on.
function familySay(family: Family, args: string[], lang: Lang): string {
  const words = args.filter(arg => !isFlag(arg) || arg === '-m')
  const at = words.findIndex(word => !PASS_ON.has(word))
  const sub = words[at] ?? words[0] ?? ''
  const entry = own(family.sub, sub) ?? own(family.sub, words[0] ?? '') ?? family.rest

  return say(entry, lang, entry === family.rest ? clip(sub) : namedOf(entry[2], words.slice(at + 1)))
}

// The cases a table cannot tell apart: a flag changes what the command does to the person's work.
function specialSay(call: Call, lang: Lang): string | null {
  const { name, args } = call
  const has = (...flags: string[]): boolean => args.some(arg => flags.includes(arg))
  const combined = (letter: string): boolean => args.some(arg => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))
  const second = args.filter(arg => !isFlag(arg))[1] ?? ''
  if (name === 'git' && (args[0] === 'checkout' || args[0] === 'switch') && has('-b', '-B', '-c')) return say(SHELL.newBranch, lang, clip(args.filter(arg => !isFlag(arg))[1] ?? ''))
  if (name === 'git' && args[0] === 'reset' && has('--hard', '--merge', '--keep')) return say(SHELL.hardReset, lang)
  if (name === 'git' && args[0] === 'checkout' && (has('--', '.') || has('-f', '--force'))) return say(SHELL.discard, lang)
  if (name === 'git' && args[0] === 'stash' && (second === 'drop' || second === 'clear')) return say(SHELL.dropStash, lang)
  if (name === 'git' && args[0] === 'branch' && (has('-D', '--delete') || combined('d'))) return say(SHELL.deleteBranch, lang, clip(args.filter(arg => !isFlag(arg))[1] ?? ''))
  if (name === 'git' && args[0] === 'push' && (has('--force', '--force-with-lease') || combined('f'))) return say(SHELL.forcePush, lang)
  if (name === 'gh' && args[0] === 'pr' && second === 'create') return say(SHELL.prCreate, lang)
  if (name === 'gh' && args[0] === 'pr' && second === 'merge') return say(SHELL.prMerge, lang)
  if (name === 'rm' && (combined('r') || combined('R') || has('--recursive'))) return say(SHELL.deleteFolder, lang, namedOf('file', args))
  if (name === 'find' && has('-delete')) return say(SHELL.findDelete, lang)
  if (name === 'sed' && (has('-i', '--in-place') || args.some(arg => arg.startsWith('-i')))) return say(SHELL.editInPlace, lang, namedOf('file', args))
  if (call.out !== '' && (name === 'echo' || name === 'printf' || name === 'cat')) return say(SHELL.writeFile, lang, clip(base(call.out)))

  return null
}

function scriptSay(call: Call, lang: Lang): string | null {
  const first = call.args[0] ?? ''
  const isRunner = own(COMMANDS, call.name) === SCRIPT
  if (isRunner && (call.args.length === 0 || INLINE.has(first) || first === '<<')) return say(SHELL.inlineScript, lang)
  if (isRunner && first === '-m') return callSay({ ...call, name: call.args[1] ?? '', args: call.args.slice(2) }, lang)
  if (FETCHERS.has(call.name)) {
    const rest = [...call.args]
    dropOptions(rest, FETCH_VALUES)
    const [tool = '', ...args] = rest
    const known = callSay({ name: tool, args, out: '' }, lang)

    return known === say(SHELL.unknown, lang, clip(base(tool))) ? say(SHELL.fetchedTool, lang, clip(tool)) : known
  }

  return null
}

/** One command said plainly; null for a step not worth telling (`cd`, `export`). */
export function callSay(call: Call, lang: Lang): string | null {
  const name = base(call.name)
  if (SILENT.has(name)) return null
  const special = specialSay({ ...call, name }, lang) ?? scriptSay({ ...call, name }, lang)
  if (special !== null) return special
  const family = own(FAMILIES, name)
  if (family !== undefined) return familySay(family, call.args, lang)
  const entry = own(COMMANDS, name)
  if (entry !== undefined) return say(entry, lang, entry === SERVICE ? name : namedOf(entry[2], call.args))
  // A path to a file of the project's own (`./bin/modz check`, `tools/build.sh`).
  if (call.name.includes('/')) return say(SHELL.ownScript, lang, clip([name, ...call.args.filter(arg => !isFlag(arg)).slice(0, 1)].join(' ')))

  // `$e plugin test`: a command held in a variable has no name worth showing.
  return name.startsWith('$') ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip(name))
}

// The command of a pipe that does the work: the first one that is not just shaping another's output.
function leadOf(pipe: string[]): Call | null {
  const calls = pipe.map(callOf).filter((call): call is Call => call !== null)

  // `echo pw | sudo -S rm x`: a printed line fed into a pipe is not its work either.
  return calls.find(call => !FILTERS.has(base(call.name)) && !SILENT.has(base(call.name)) && !(calls.length > 1 && isWait(call))) ?? calls[0] ?? null
}

// A pause between two steps (`sleep 5; gh pr merge`) is not something the line does; neither is a line printed
// between two outputs to tell them apart (`echo ---`), unless it is written into a file.
const WAITS = new Set(['sleep'])
const MARKERS = new Set(['echo', 'printf'])
const isWait = (call: Call): boolean => WAITS.has(base(call.name)) || (MARKERS.has(base(call.name)) && call.out === '')

/** Whether a command only frames the line (`cd`, `export`, a loop's `for`): it says nothing and does no work. */
export const isSilent = (call: Call): boolean => SILENT.has(base(call.name))

/** The commands of a line that do its work, one per step; a wait or a printed marker is left out when the line does anything else. */
export function leadsOf(command: string): Call[] {
  const leads = stepsOf(command).map(pipe => leadOf(pipe)).filter((call): call is Call => call !== null)
  const hasWork = leads.some(call => !isWait(call) && !SILENT.has(base(call.name)))

  return hasWork ? leads.filter(call => !isWait(call)) : leads
}

const lowerFirst = (text: string, lang: Lang): string => (PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1))

/** A whole command line in a sentence: "Yeni bir çalışma dalı (branch) açıyor: fix/x, sonra bir dosyaya yazıyor". */
export function plainShell(command: string, lang: Lang): string {
  const steps = stepsOf(command)
  const said = leadsOf(command).map(call => callSay(call, lang) ?? '')
  const unique = said.filter((text, i) => text !== '' && said.indexOf(text) === i)
  if (unique.length === 0) return say(steps.some(pipe => pipe.some(c => /^cd\b/.test(c))) ? (COMMANDS.cd as Entry) : SHELL.any, lang)
  const shown = unique.slice(0, STEPS_SHOWN).map((text, i) => (i === 0 ? text : lowerFirst(text, lang)))
  const more = unique.length - shown.length

  return shown.join(textOf(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : '')
}
