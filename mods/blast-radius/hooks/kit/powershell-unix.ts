// MODZ kit — a PowerShell or cmd line said again as the bash line that would do the same, one command per line, so a
// guard that reads bash needs no second set of rules: `Remove-Item C:\a -Recurse` reads `rm -r 'C:/a'`. For reading
// only, never run. What only PowerShell can work out (a variable, `( … )`) stays a `$` word, which every guard
// already takes as "known only when it runs"; a command that only reads becomes `echo`. Pure text.

import { cmdToUnix } from './cmd-unix'
import { baseName } from './os-path'
import { allCommands, psCommands, signAt, targetOf } from './powershell'
import type { PsCommand, PsWord } from './powershell'
import { argsOf, isOn, pathsOf, valuesOf } from './powershell-args'
import type { PsArgs } from './powershell-args'
import { bashWord } from './shell-word'

// What only the running shell knows, as a word no guard takes for a path.
const UNKNOWN = '$(…)'
const VARIABLE = /^\$(?:env:)?\w+$/i
// `$x.Name`, `$x[0]`: a piece of the variable, never its text with `.Name` after it.
const MEMBER = /^\$[\w:]+[.[]/
// A cast, a list or a number: a value, no command.
const EXPRESSION = /^(?:[[(@{]|-?\d[\d.]*$)/
const PIPED_ITEM = /^\$(?:_|PSItem)\b/i
const DOWNLOADS = /\b(?:DownloadString|Invoke-WebRequest|Invoke-RestMethod|iwr|irm|curl|wget)\b/i
// Drives of settings, not files: nothing on the disk goes with them.
const NOT_FILES = /^(?:env|function|variable|alias):/i
const DOTNET_IO = /^\[(?:System\.)?IO\.(File|Directory)\]::(\w+)$/i
const KEYWORDS = new Set(['if', 'elseif', 'else', 'foreach', 'for', 'while', 'do', 'until', 'switch', 'try', 'catch', 'finally', 'function', 'filter', 'param', 'begin', 'process', 'end', 'trap', 'throw', 'break', 'continue', 'exit', 'foreach-object', '%', 'where-object', 'where', '?'])
// Commands that only read or print, with the aliases that start no cmdlet's name.
// A script's own function may be named with any verb (`Write-Files`, `Test-Everything`): the verbs that sound like work
// are taken with PowerShell's own names alone.
const READS = /^(?:(?:get|select|sort|measure|group|compare|convertfrom|convertto|join|split|resolve)-\w+|test-(?:path|connection|netconnection|json|modulemanifest|wsman)|write-(?:host|output|error|warning|verbose|debug|information|progress)|read-host|convert-path|format-(?:table|list|wide|custom|hex)|out-(?:null|host|string|default)|start-sleep|clear-host)$/
const READ_ALIASES = new Set(['echo', 'write', 'select', 'sort', 'measure', 'group', 'compare', 'diff', 'pwd', 'gl', 'gi', 'gp', 'gcm', 'gps', 'ps', 'ft', 'fl', 'cls', 'clear', 'sleep', 'h', 'history'])
const WIPES_DISK = /^(?:format-volume|clear-disk|initialize-disk|remove-partition)$/
// What a script sets for its own run, no file touched.
const SETTINGS = /^(?:set-(?:strictmode|variable|psdebug|alias)|clear-variable)$/

type Say = (args: PsArgs, command: Seen) => string
type Seen = PsCommand & { isFed: boolean }

/** `$env:TEMP` as `/tmp`, Git Bash's name for the same folder; other names in one case, since PowerShell's have none. */
const variables = (text: string): string =>
  text
    .replace(/\$\{([\w:]+)\}/g, '$$$1')
    .replace(/\$env:userprofile\b|\$home\b/gi, '$$HOME')
    .replace(/\$env:te?mp\b/gi, '/tmp')
    .replace(/\$pwd\b/gi, '.')
    .replace(/\$(env:)?(\w+)/gi, (_, isEnv: string | undefined, name: string) => (isEnv || name === 'HOME' ? `$${name.toUpperCase()}` : `$${name.toLowerCase()}`))

function textOf(word: PsWord): string {
  if (word.isKnown) return word.text
  if (/^\$null$/i.test(word.text)) return '/dev/null'

  return word.groups.length > 0 || (!word.isQuoted && MEMBER.test(word.text)) ? UNKNOWN : variables(word.text)
}

const said = (word: PsWord): string => bashWord(textOf(word))
const list = (words: PsWord[]): string => words.map(said).join(' ')
const line = (...parts: string[]): string => parts.filter(part => part !== '').join(' ')

function sayRemove(args: PsArgs, command: Seen): string {
  // `rd /s /q dir` is cmd's spelling, `-rf` is bash's: neither works in PowerShell, but both say what is meant.
  const flags = args.free.filter(word => /^(?:\/[a-z]|-[rf]+)$/i.test(word.text)).map(word => word.text).join('')
  const letters = `${isOn(args, 'recurse') || /[sr]/i.test(flags) ? 'r' : ''}${isOn(args, 'force') || /[qf]/i.test(flags) ? 'f' : ''}`
  const rm = letters === '' ? 'rm' : `rm -${letters}`
  const named = pathsOf(args).filter(word => !/^(?:\/[a-z]|-[rf]+)$/i.test(word.text))
  const paths = named.filter(word => !NOT_FILES.test(word.text))
  if (isOn(args, 'whatif') || (named.length > 0 && paths.length === 0)) return 'echo'
  // Which of the files a pipe or a filter picks is known only as it runs.
  const isPicked = command.isFed || paths.some(word => PIPED_ITEM.test(word.text)) || ['include', 'exclude', 'filter'].some(name => args.named.has(name))

  return isPicked ? `xargs ${rm}` : line(rm, list(paths))
}

/** What a cmdlet writes over (or adds to) its paths: a text it is given, or what a pipe feeds it. */
function sayWrite(args: PsArgs, command: Seen): string {
  if (isOn(args, 'whatif') || isOn(args, 'noclobber')) return 'echo'
  const paths = pathsOf(args, true)
  // `gci | Clear-Content`: the files come down the pipe, as they do to `xargs`.
  if (command.isFed && paths.length === 0) return isOn(args, 'append') ? 'xargs tee -a' : 'xargs rm -f'
  const sign = isOn(args, 'append') ? '>>' : '>'
  const values = valuesOf(args, 'value', 'inputobject')
  const source = command.isFed ? 'cat' : line('echo', values.every(word => word.isKnown) ? '' : bashWord(UNKNOWN))

  return line(source, ...paths.map(path => `${sign} ${said(path)}`))
}

function sayCopy(tool: 'cp' | 'mv'): Say {
  return args => {
    if (isOn(args, 'whatif')) return 'echo'
    const target = valuesOf(args, 'destination')
    const paths = pathsOf(args, target.length > 0 ? false : 'but last')
    const flag = tool === 'cp' ? (isOn(args, 'recurse') ? '-r' : '') : isOn(args, 'force') ? '' : '-n'

    return line(tool, flag, list(paths), list(target.length > 0 ? target : args.free.slice(-1)))
  }
}

function sayNew(args: PsArgs): string {
  const kind = valuesOf(args, 'itemtype')[0]?.text.toLowerCase() ?? 'file'
  const name = valuesOf(args, 'name')[0]
  const paths = pathsOf(args)
  const folder = paths[0]
  const own = name === undefined ? paths : [{ ...name, text: folder === undefined ? name.text : `${folder.text}/${name.text}`, isKnown: name.isKnown && folder?.isKnown !== false }]
  if (kind.startsWith('d')) return line('mkdir -p', list(own))
  if (!kind.startsWith('f')) return line('ln -s', list(own))

  return isOn(args, 'force') ? line('echo', ...own.map(path => `> ${said(path)}`)) : line('touch', list(own))
}

function sayInvoke(args: PsArgs, command: Seen): string {
  const code = command.words[1]
  if (command.isFed) return 'bash'
  if (code === undefined) return 'echo'
  if (DOWNLOADS.test(code.text) && !code.isKnown) return 'curl | bash'

  return code.isKnown ? psToUnix(code.text) : line('eval', said(code))
}

const sayFetch: Say = args => line('curl', args.named.has('outfile') ? line('-o', list(valuesOf(args, 'outfile'))) : '', list([...valuesOf(args, 'uri'), ...args.free]))
const sayStart: Say = args => {
  const [file, ...rest] = [...valuesOf(args, 'filepath'), ...args.free, ...valuesOf(args, 'argumentlist')].flatMap(word => (word.isKnown ? psCommands(`& ${word.text}`)[0]?.words ?? [] : [word]))

  return file === undefined ? 'echo' : sayNative([file, ...rest])
}

const SAYS: [names: string[], say: Say][] = [
  [['remove-item', 'ri', 'rm', 'rmdir', 'rd', 'del', 'erase'], sayRemove],
  [['clear-content', 'clc', 'set-content', 'sc', 'out-file', 'export-csv', 'epcsv', 'export-clixml'], sayWrite],
  [['add-content', 'ac'], (args, command) => sayWrite({ ...args, named: new Map([...args.named, ['append', []]]) }, command)],
  [['tee-object', 'tee'], args => line(isOn(args, 'append') ? 'tee -a' : 'tee', list(pathsOf(args)))],
  [['copy-item', 'cpi', 'copy', 'cp'], sayCopy('cp')],
  [['move-item', 'mi', 'move', 'mv'], sayCopy('mv')],
  [['new-item', 'ni'], sayNew],
  [['mkdir', 'md'], args => line('mkdir -p', list(pathsOf(args)))],
  [['set-location', 'sl', 'cd', 'chdir'], args => line('cd', list(pathsOf(args)))],
  // A pushed folder ends where it is popped, as a ( subshell )'s does.
  [['push-location', 'pushd'], args => line('( cd', list(pathsOf(args)))],
  [['pop-location', 'popd'], () => ')'],
  [['get-content', 'gc', 'cat', 'type'], args => line('cat', list(pathsOf(args)))],
  [['get-childitem', 'gci', 'ls', 'dir'], args => line('ls', list(pathsOf(args)))],
  [['select-string', 'sls'], () => 'grep'],
  [['invoke-expression', 'iex'], sayInvoke],
  [['invoke-webrequest', 'iwr', 'invoke-restmethod', 'irm'], sayFetch],
  [['start-process', 'saps', 'start'], sayStart],
  [['stop-process', 'kill', 'spps'], () => 'kill'],
  [['expand-archive'], () => 'unzip'],
  [['rename-item', 'ren', 'rni'], () => 'mv -n'],
]
const CMDLETS = new Map(SAYS.flatMap(([names, say]) => names.map(name => [name, say] as const)))

/** A program by its own name, `C:\…\git.exe` as `git`, its words quoted for bash; a shell's inner line said again too. */
function sayNative(words: PsWord[]): string {
  const [first, ...rest] = words
  if (first === undefined) return ''
  const name = first.isKnown ? baseName(first.text.replace(/\\/g, '/')).replace(/\.(?:exe|cmd|bat)$/i, '').toLowerCase() : textOf(first)
  const inner = innerLine(name, rest.map(word => word.text))
  if (inner !== null) return inner === '' ? 'echo' : `( ${inner}\n)`
  // Another shell's own script keeps its backslashes: there they escape.
  const isShell = /^(?:ba|z|da|k)?sh$/.test(name)

  return line(bashWord(name), ...rest.map(word => bashWord(textOf(word), isShell)))
}

/** The bash line for what `cmd /c …` or `powershell -Command …` runs, from the words after the name; null for others. */
export function innerLine(name: string, rest: string[]): string | null {
  const shell = name.toLowerCase().replace(/\.exe$/, '')
  if (shell === 'cmd') {
    // Git Bash doubles the slash, so that it is not taken for a path.
    const at = rest.findIndex(word => /^\/{1,2}[ck]$/i.test(word))

    return at < 0 ? null : cmdToUnix(rest.slice(at + 1))
  }
  if (shell !== 'powershell' && shell !== 'pwsh') return null
  const at = rest.findIndex(word => /^-c(?:o|om|omm|omma|omman|ommand)?$/i.test(word))
  if (at >= 0) return psToUnix(rest.slice(at + 1).join(' '))

  // Windows PowerShell takes a first word that is no option as the command itself.
  return shell === 'powershell' && rest[0] !== undefined && !rest[0].startsWith('-') && !/\.ps1$/i.test(rest[0]) ? psToUnix(rest.join(' ')) : null
}

/** `[IO.File]::Delete('a')` and the like; null for any other expression. */
function sayDotnet(words: PsWord[]): string | null {
  const found = DOTNET_IO.exec(words[0]?.text ?? '')
  if (found === null) return null
  const args = words[1]?.groups[0]?.[0]?.words ?? []
  const [path, both] = [args.slice(0, 1), args.slice(0, 2)]
  const method = (found[2] ?? '').toLowerCase()
  if (method === 'delete') return line(/^d/i.test(found[1] ?? '') ? 'rm -rf' : 'rm -f', list(path))
  if (/^(?:writeall|create$|createtext)/.test(method)) return line('echo', args[1]?.isKnown === false ? bashWord(UNKNOWN) : '', '>', list(path))
  if (method.startsWith('append')) return line('echo >>', list(path))
  if (method === 'createdirectory') return line('mkdir -p', list(path))
  if (method === 'copy') return line(args.length > 2 ? 'cp' : 'cp -n', list(both))

  return method === 'move' ? line('mv -n', list(both)) : 'echo'
}

/** `$x = …`: a plain text is kept for later on the line; anything else makes the name unknown again. */
function sayAssignment(command: Seen, sign: number): string {
  const target = targetOf(command.words, sign)
  const value = command.words.slice(sign + 1)
  const only = value[0]
  // `$x.Name = …`, `$x[0] = …`: no name to keep, but what is run for the value is run all the same.
  if (!VARIABLE.test(target)) return only === undefined ? '' : sayCommand({ ...command, words: value, writes: [] })
  const name = variables(target).slice(1)
  if (command.words[sign]?.text === '=' && value.length === 1 && !command.isCalled && only?.isKnown === true && (only.isQuoted || /^[\d.]+$/.test(only.text))) return `${name}=${said(only)}`
  const isText = only === undefined || (!command.isCalled && signAt(value) < 0 && (only.isQuoted || !only.isKnown))

  return line(`${name}=${bashWord(UNKNOWN)}`, isText ? '' : `\n${sayCommand({ ...command, words: value, writes: [] })}`)
}

function sayWords(command: Seen): string {
  const [first] = command.words
  if (first === undefined) return ''
  if (first.text.toLowerCase() === 'return') return sayWords({ ...command, words: command.words.slice(1) })
  const sign = signAt(command.words)
  if (sign > 0) return sayAssignment(command, sign)
  if (command.isCalled) return sayNative(command.words)
  if (first.isQuoted) return line('echo', said(first))
  const dotnet = sayDotnet(command.words)
  if (dotnet !== null) return dotnet
  if (!first.isKnown || EXPRESSION.test(first.text)) return command.writes.length > 0 ? `echo ${bashWord(UNKNOWN)}` : ''
  const name = (first.text.split('\\').pop() ?? '').toLowerCase()
  if (KEYWORDS.has(name)) return ''
  if (WIPES_DISK.test(name)) return `dd of=/dev/${name}`
  const say = CMDLETS.get(name)
  if (say !== undefined) return say(argsOf(command.words.slice(1)), command)

  return READS.test(name) || READ_ALIASES.has(name) || SETTINGS.test(name) ? 'echo' : sayNative(command.words)
}

function sayCommand(command: Seen): string {
  const writes = command.writes.map(({ target, isAppend }) => `${isAppend ? '>>' : '>'} ${said(target)}`)
  const own = sayWords(command)

  return writes.length === 0 ? own : line(own === '' ? 'echo' : own, ...writes)
}

/** The bash line, for reading only, that says what a PowerShell `command` does. */
export function psToUnix(command: string): string {
  let text = ''
  let isFed = false
  for (const each of allCommands(psCommands(command))) {
    const own = sayCommand({ ...each, isFed })
    isFed = each.isPiped
    if (own !== '') text += `${own}${each.isPiped ? ' | ' : '\n'}`
  }

  return text.replace(/ \| $/, '').trimEnd()
}

/** The line a guard reads for a shell tool's `command`: PowerShell's said again as bash, Bash's own as it is. */
export const readableLine = (tool: unknown, command: string): string => (tool === 'PowerShell' ? psToUnix(command) : command)

// `$doc.Save("a")`, `[X]::Run()`, `gci | % Delete`: a method, whose name does not say whether it only reads.
const METHOD = /(?:\.|::)\w+\s*\(|(?:%|\bforeach-object)\s+[a-z]/i

/** Whether a shell tool's `command` calls a method, which no reader here can call a plain read. */
export const callsMethod = (tool: unknown, command: string): boolean => tool === 'PowerShell' && METHOD.test(command)
