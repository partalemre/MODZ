// Whether a command earlier on a line writes files the scan never reads: the scan reads the work tree before the
// line runs, so what a script, a build, a copy from elsewhere or a download writes after that is not seen.

import { MAKE_NOTHING } from './made'

// Commands whose writes, if any, the scan can still account for: they read, wait, remove, make empty folders,
// reformat or install packages, or edit with code the line itself holds (`sed -i`). Loop words run nothing.
const SEEN_WRITES = new Set(['grep', 'egrep', 'rg', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'awk', 'jq', 'diff', 'cmp', 'stat', 'du', 'df', 'file', 'date', 'basename', 'dirname', 'realpath', 'readlink', 'kill', 'pkill', 'chmod', 'touch', 'rm', 'rmdir', 'mkdir', 'gh', 'open', 'sed', 'for', 'case', 'read', 'wait', 'exit', 'return', 'unset', 'local'])
const INLINE_CODE = new Set(['python', 'python3', 'node', 'bun', 'deno', 'ruby', 'perl'])
const INLINE_FLAG = /^(?:-|-c|-e|--eval|-p|-pi|-pe|-ne)$/
// Words that make a run a check, a reformat or a package install wherever they stand near its start
// (`npm test`, `corepack pnpm exec prettier --write`, `bin/modz check`, `npm i x`): none adds a secret to a commit.
const SEEN_RUN = /^-{0,2}(?:test|tests|lint|check|typecheck|type-check|vet|analyze|vitest|jest|pytest|mocha|prettier|eslint|biome|black|ruff|gofmt|rustfmt|i|install|ci|add|remove|uninstall)(?::\S*)?$/
const RUN_WORDS = 6
const COPIERS = new Set(['cp', 'mv', 'rsync', 'ditto', 'install', 'ln'])
// A path from outside the folder: what is copied from there was never in the repository to be scanned.
const OUTSIDE = /^(?:\/|~|\.\.(?:\/|$)|\$)/
const TEMP = /^(?:\/tmp|\/private\/tmp|\/var\/folders)\//

/** A copy brings in content unseen only from outside the folder, and only when it lands where a commit can take it. */
function copiesIn(args: string[]): boolean {
  const paths = args.filter(word => !word.startsWith('-'))
  const target = paths.pop() ?? ''

  return !TEMP.test(target) && paths.some(path => OUTSIDE.test(path))
}

/** Whether one command, from where it starts, may write files whose content neither the line shows nor the scan sees. */
export function writesUnseen(command: string[]): boolean {
  const name = (command[0] ?? '').split('/').pop() ?? ''
  // A bare number is the tail of a `2>&1` the line splitter cut at its `&`, no command.
  if (name === '' || /^\d+$/.test(name) || name === 'git' || MAKE_NOTHING.has(name) || SEEN_WRITES.has(name)) return false
  if (COPIERS.has(name)) return copiesIn(command.slice(1))
  if (INLINE_CODE.has(name) && command.slice(1).some(word => INLINE_FLAG.test(word))) return false

  return !command.slice(0, RUN_WORDS).some(word => SEEN_RUN.test(word))
}
