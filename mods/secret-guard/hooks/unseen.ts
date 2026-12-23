// Whether a command earlier on a line writes files the scan never reads: the scan reads the work tree before the
// line runs, so what a script, a build, a copy from elsewhere or a download writes after that is not seen.

import { MAKE_NOTHING } from './made'

// Commands whose writes are taken as harmless: they read, wait, remove, make empty folders, or edit with code the
// line itself holds (`sed -i`, `python3 - <<EOF`). shortcut: nothing scans that inline code, so a key it writes and
// the line pushes passes; scan the line's text with findSecrets if that ever matters. Loop words run nothing.
const SEEN_WRITES = new Set(['grep', 'egrep', 'rg', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'awk', 'jq', 'diff', 'cmp', 'stat', 'du', 'df', 'file', 'date', 'basename', 'dirname', 'realpath', 'readlink', 'kill', 'pkill', 'chmod', 'touch', 'rm', 'rmdir', 'mkdir', 'gh', 'open', 'sed', 'for', 'case', 'read', 'wait', 'exit', 'return', 'unset', 'local'])
// Tools that only check or reformat what is already there: nothing they write adds a secret to a commit.
const CHECKERS = new Set(['test', 'lint', 'check', 'typecheck', 'type-check', 'vet', 'analyze', 'vitest', 'jest', 'pytest', 'mocha', 'prettier', 'eslint', 'biome', 'black', 'ruff', 'gofmt', 'rustfmt'])
// Runners whose first word (past `exec`, `run`, `-m` …) names what they run, and the package managers among them.
const RUNNERS = new Set(['npm', 'pnpm', 'yarn', 'bun', 'npx', 'bunx', 'corepack', 'go', 'cargo', 'flutter', 'dart', 'deno', 'python', 'python3', 'swift', 'claude', 'uv'])
const PACKAGERS = new Set(['npm', 'pnpm', 'yarn', 'bun', 'corepack', 'uv'])
const INSTALLS = new Set(['i', 'install', 'ci', 'add', 'remove', 'uninstall'])
const PASS_THROUGH = new Set(['exec', 'run', 'x', 'dlx', '-m', 'npm', 'pnpm', 'yarn', 'plugin'])
// A runner's options that take the next word as their value, and yarn's `workspace <name>`.
const RUNNER_VALUED = new Set(['--filter', '-F', '--prefix', '-C', '--dir', '--cwd', '-w', '--workspace', 'workspace'])
const INLINE_CODE = new Set(['python', 'python3', 'node', 'bun', 'deno', 'ruby', 'perl'])
const INLINE_FLAG = /^(?:-|-c|-e|--eval|-p|-pi|-pe|-ne|--check)$/
const COPIERS = new Set(['cp', 'mv', 'rsync', 'ditto', 'install', 'ln'])
// A path from outside the folder, or an env file: neither was ever in the repository to be scanned.
const OUTSIDE = /^(?:\/|~|[A-Za-z]:[\\/]|\.\.(?:\/|$)|\$)|(?:^|\/)\.env(?:\.|$)/
const TEMP = /^(?:\/tmp|\/private\/tmp|\/var\/folders|\$TE?MP|(?:[A-Za-z]:|\/[a-z])[\\/]Users[\\/][^\\/]+[\\/]AppData[\\/]Local[\\/]Temp)[\\/]/
// `> file` or `>> file`, not `2>`, `>&2` or /dev/null, outside quotes.
const REDIRECT = /(?:^|[^\d&>])>>?(?!&)\s*(?!\/dev\/)[^\s&|;]/
const QUOTED = /"(?:[^"\\]|\\.)*"|'[^']*'/g
// What echo and printf write holds nothing from outside the line: bash-writes.ts scans that text instead.
const PRINTERS = new Set(['echo', 'printf'])
const FROM_SHELL = /[$`]/
// A command's one word that makes it print what it is or how to use it, and nothing else. A shell's or python's
// short -v or -h runs what it is fed instead.
const ONLY_PRINTS = /^(?:--version|--help)$/
const ONLY_PRINTS_SHORT = /^-[vVh]$/
const READS_INPUT = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'python', 'python3'])
// Where curl saves files: output (`-o`, `-O`, in a cluster like `-sSLo` too), headers, cookies, traces.
const CURL_SAVES = /^(?:-[a-zA-Z]*[oODc][a-zA-Z]*|--(?:output|output-dir|remote-name|remote-name-all|dump-header|cookie-jar|trace|trace-ascii|stderr|libcurl|etag-save|hsts|alt-svc)(?:=.*)?)$/
// wget saves the file it fetches unless it prints it (`-O -`, `-qO-`) or only checks it (`--spider`); `-o`/`-a` keep a log.
const DISCARDED = /^(?:\/dev\/null|-)$/
const WGET_PRINTS = /^(?:-[a-zA-Z]*O-|--output-document=-|--spider)$/
const WGET_LOGS = /^(?:-[a-zA-Z]*[oa][a-zA-Z]*|--(?:output-file|append-output)(?:=.*)?)$/

/** The interpreter's own options, up to its first operand (`-` is one: the code comes from the input). */
function ownOptions(args: string[]): string[] {
  const end = args.findIndex(word => !word.startsWith('-') || word === '-')

  return end === -1 ? args : args.slice(0, end + 1)
}

/** The first word a runner reads as what to run: `corepack pnpm exec prettier` → prettier, `npm run test:x` → test. */
function runWord(args: string[]): string {
  for (let at = 0; at < args.length; at += RUNNER_VALUED.has(args[at] ?? '') ? 2 : 1) {
    const word = args[at] ?? ''
    if (!PASS_THROUGH.has(word) && !RUNNER_VALUED.has(word) && !word.startsWith('-')) return word.split(':')[0] ?? ''
  }

  return ''
}

function isSeenRun(name: string, args: string[]): boolean {
  if (CHECKERS.has(name) || (name === 'tsc' && args.includes('--noEmit'))) return true
  if (INLINE_CODE.has(name) && ownOptions(args).some(word => INLINE_FLAG.test(word))) return true
  if (!RUNNERS.has(name)) return false
  const run = runWord(args)

  return CHECKERS.has(run) || (run === 'tsc' && args.includes('--noEmit')) || (PACKAGERS.has(name) && INSTALLS.has(run))
}

/** Whether a download only prints what it fetches: curl saves nothing unless told, wget saves unless told not to. */
function isPrintingDownload(name: string, args: string[]): boolean {
  if (name === 'curl') return !args.some((word, at) => CURL_SAVES.test(word) && !DISCARDED.test(args[at + 1] ?? ''))
  const isToOutput = args.some((word, at) => WGET_PRINTS.test(word) || (/^-[a-zA-Z]*O$|^--output-document$/.test(word) && args[at + 1] === '-'))

  return name === 'wget' && isToOutput && !args.some(word => WGET_LOGS.test(word))
}

const isOnlyPrinting = (name: string, args: string[]): boolean =>
  args.length === 1 && (ONLY_PRINTS.test(args[0] ?? '') || (ONLY_PRINTS_SHORT.test(args[0] ?? '') && !READS_INPUT.has(name)))

/**
 * Whether one command may write files whose content neither the line shows nor the scan sees; `text` is its segment.
 * `line.hasFetched` is set by a download that prints: a later command that redirects may be writing what it fetched.
 */
export function writesUnseen(command: string[], text: string, line: { hasFetched: boolean }): boolean {
  const name = (command[0] ?? '').split('/').pop() ?? ''
  const args = command.slice(1)
  // A bare number is the tail of a `2>&1` the line splitter cut at its `&`, no command.
  if (name === '' || /^\d+$/.test(name) || name === 'git') return false
  const isRedirected = REDIRECT.test(text.replace(QUOTED, ''))
  if (PRINTERS.has(name) && !FROM_SHELL.test(text)) return false
  if (isRedirected && line.hasFetched) return true
  const isDownload = !isRedirected && isPrintingDownload(name, args)
  if (isDownload) line.hasFetched = true
  if (isDownload || (!isRedirected && isOnlyPrinting(name, args))) return false
  const isFromOutside = args.some(word => !word.startsWith('-') && OUTSIDE.test(word))
  if (MAKE_NOTHING.has(name) || SEEN_WRITES.has(name)) return isFromOutside && isRedirected
  if (COPIERS.has(name)) return !TEMP.test(args.filter(word => !word.startsWith('-')).pop() ?? '') && args.slice(0, -1).some(word => !word.startsWith('-') && OUTSIDE.test(word))

  return !isSeenRun(name, args)
}
