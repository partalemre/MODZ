// MODZ kit — a shell command line said in plain words (see plain.ts). The line is split into its steps
// (`a && b; c | d`), each step is looked up by its command's name, and the first few are joined. Rules only: no
// model, no process; an unknown command is named as it is rather than guessed at.
import type { Lang } from './lang'
import { commandKind, isSilent, leadsOf } from './plain-kind'
import { base, dropOptions, hostOf, isFlag, stepsOf } from './plain-scan'
import type { Call } from './plain-scan'
import { SHELL, specialOf } from './plain-special'
import { COMMANDS, FAMILIES, SCRIPT, SERVICE, VERSION, fill, own, textOf } from './plain-words'
import type { Entry, Family, Named } from './plain-words'

// How many steps a sentence names before it counts the rest.
const STEPS_SHOWN = 2
const NAME_MAX = 40

// These fetch a tool and run it: the tool is the next word.
const FETCHERS = new Set(['npx', 'bunx', 'uvx', 'pipx'])
// `bunx -p typescript@5 tsc`: the package named after -p is fetched, the word after it is run.
const FETCH_VALUES = new Set(['-p', '--package', '--from'])
const MANAGERS = new Set(['npm', 'pnpm', 'yarn', 'bun'])
const MANAGER_FETCH = new Set(['x', 'dlx', 'exec'])
// After these the next word is the job (`npm run build`, `python -m pytest`).
const PASS_ON = new Set(['run', 'run-script', 'exec', 'x', 'dlx', '-m', 'plugin'])
const INLINE = new Set(['-c', '-e', '-'])
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/
// A sentence that opens with one of these keeps its capital when it follows another.
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/

const clip = (text: string): string => (text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text)

const namedOf = (kind: Named | undefined, args: string[]): string => {
  const plain = args.filter(arg => !isFlag(arg) && !/^\d+$/.test(arg))
  if (kind === 'first') return clip(base(plain[0] ?? ''))
  if (kind === 'host') return hostOf(plain)
  if (kind === 'file') return clip(base(plain.at(-1) ?? ''))

  return kind === 'arg' ? clip(plain[0] ?? '') : ''
}

const say = (entry: Entry, lang: Lang, x = ''): string => fill(textOf(entry, lang), x)

// A family's sentence: the word after the command picks it; `run`, `-m` and the like pass the choice on.
function familySay(family: Family, args: string[], lang: Lang): string {
  const words = args.filter(arg => !isFlag(arg) || arg === '-m')
  const at = words.findIndex(word => !PASS_ON.has(word))
  // `bun --version`: options alone ask the tool about itself; only a bare `yarn` is the family's '' job.
  if (words.length === 0 && args.some(arg => /^(--version|-v|-V)$/.test(arg))) return say(VERSION, lang)
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? '' : '-')
  // `bun real.ts`, `go run main.go`: a file of code named there is a script run, not one of the project's jobs.
  if (SCRIPT_FILE.test(sub)) return say(SCRIPT, lang, clip(base(sub)))
  // `xcodebuild -scheme App test`: the job may follow an option's value, so any known word of the line stands in.
  const known = own(family.sub, sub) ?? own(family.sub, words[0] ?? '') ?? words.map(word => own(family.sub, word)).find(Boolean)
  const entry = known ?? family.rest

  return say(entry, lang, entry === family.rest ? clip(sub) : namedOf(entry[2], words.slice(at + 1)))
}

function scriptSay(call: Call, lang: Lang): string | null {
  const first = call.args[0] ?? ''
  const isRunner = own(COMMANDS, call.name) === SCRIPT
  // `python3 -c '…'`, `perl -pe '…'`: the script is the text handed to it.
  const isInline = call.args.length === 0 || INLINE.has(first) || first === '<<' || call.args.some(arg => /^-[a-zA-Z]*[ce]$/.test(arg))
  if (isRunner && isInline) return say(SHELL.inlineScript, lang)
  if (isRunner && first === '-m') return callSay({ ...call, name: call.args[1] ?? '', args: call.args.slice(2) }, lang)
  // `bun x tsc`, `pnpm dlx x`, `npm exec x` fetch a tool and run it, as `bunx` does.
  const isFetched = FETCHERS.has(call.name) || (MANAGERS.has(call.name) && MANAGER_FETCH.has(first))
  if (isFetched) {
    const rest = FETCHERS.has(call.name) ? [...call.args] : call.args.slice(1)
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
  if (isSilent(call)) return null
  const special = specialOf(call)
  if (special?.say !== undefined) return say(SHELL[special.say], lang, clip(special.x ?? ''))
  const script = scriptSay({ ...call, name }, lang)
  if (script !== null) return script
  const family = own(FAMILIES, name)
  if (family !== undefined) return familySay(family, call.args, lang)
  const entry = own(COMMANDS, name)
  if (entry !== undefined) return say(entry, lang, entry === SERVICE ? name : namedOf(entry[2], call.args))
  // A path to a file of the project's own (`./bin/modz check`, `tools/build.sh`).
  if (call.name.includes('/')) return say(SHELL.ownScript, lang, clip([name, ...call.args.filter(arg => !isFlag(arg)).slice(0, 1)].join(' ')))

  // `$e plugin test`: a command held in a variable has no name worth showing.
  return name.startsWith('$') ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip(name))
}

const lowerFirst = (text: string, lang: Lang): string => (PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1))

/** A whole command line in a sentence: "Yeni bir çalışma dalı (branch) açıyor: fix/x, sonra bir dosyaya yazıyor". */
export function plainShell(command: string, lang: Lang): string {
  const steps = stepsOf(command)
  const leads = leadsOf(command)
  const said = leads.map(call => callSay(call, lang) ?? '')
  const unique = said.filter((text, i) => text !== '' && said.indexOf(text) === i)
  if (unique.length === 0) return say(steps.some(pipe => pipe.some(c => /^cd\b/.test(c))) ? (COMMANDS.cd as Entry) : SHELL.any, lang)
  // A delete or a downloaded script further on is never left inside "+n more": it takes the last place shown.
  const isWeighty = (call: Call): boolean => call.fetched !== undefined || commandKind(call) === 'delete'
  const deletes = said.filter((text, i) => text !== '' && isWeighty(leads[i] as Call))
  const first = unique.slice(0, STEPS_SHOWN)
  const hidden = first.some(text => deletes.includes(text)) ? undefined : deletes[0]
  const picked = hidden === undefined || first.length < STEPS_SHOWN ? first : [...first.slice(0, -1), hidden]
  const shown = picked.map((text, i) => (i === 0 ? text : lowerFirst(text, lang)))
  const more = unique.length - shown.length

  return shown.join(textOf(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : '')
}
