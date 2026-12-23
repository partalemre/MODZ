import { slashed } from './kit/os-path'

// What a command earlier on a line may make: a folder git runs in later may not be there yet when the hook reads it.

// git's own options that take a value as the next word.
export const GIT_VALUE_OPTIONS = ['-C', '-c', '--git-dir', '--work-tree', '--namespace']
// Commands that make folders out of the words they are given: every one of those words may be a folder they make.
const MAKERS = new Set(['mkdir', 'cp', 'mv', 'rsync', 'ln', 'ditto', 'install'])
// Commands that make no folder. After only these, a folder that is not there is a typo, never one still to come.
export const MAKE_NOTHING = new Set(['cd', 'echo', 'printf', 'pwd', 'ls', 'cat', 'true', 'false', 'test', '[', 'which', 'type', 'sleep', 'export', 'set', ':', 'fi', 'done', 'esac'])
const GIT_MAKERS = new Set(['init', 'clone'])
const GIT_MAKE_NOTHING = new Set(['add', 'commit', 'push', 'status', 'log', 'diff', 'show', 'fetch', 'config', 'remote', 'branch', 'tag', 'rev-parse', 'ls-files'])

// `isDoubtful`: the command may make folders it does not name (a script, an archive, a checkout).
export type Made = { names: string[]; isDoubtful: boolean }
const NOTHING: Made = { names: [], isDoubtful: false }
const DOUBT: Made = { names: [], isDoubtful: true }

// A word that is no option, and the value of an `--option=value`: any of them may name a folder.
const namesIn = (words: string[]): string[] => words.flatMap(word => (!word.startsWith('-') ? [word] : word.includes('=') ? [word.slice(word.indexOf('=') + 1)] : []))

// `git clone URL` with no folder of its own makes one named after the repository.
const repoName = (word: string): string[] => (/[/:]/.test(word) ? [(word.replace(/\/+$/, '').split(/[/:]/).pop() ?? '').replace(/\.git$/, '')] : [])

function madeByGit(command: string[]): Made {
  let at = 1
  while ((command[at] ?? '').startsWith('-')) at += GIT_VALUE_OPTIONS.includes(command[at] ?? '') ? 2 : 1
  const verb = command[at] ?? ''
  const rest = command.slice(at + 1)
  if (verb === 'worktree' && rest[0] === 'add') return { names: namesIn(rest.slice(1)), isDoubtful: false }
  if (GIT_MAKERS.has(verb)) return { names: [...namesIn(rest), ...(verb === 'clone' ? namesIn(rest).flatMap(repoName) : [])], isDoubtful: false }

  return GIT_MAKE_NOTHING.has(verb) ? NOTHING : DOUBT
}

/** What one command, from where it starts, may make: the folders it names, or doubt when it may make others. */
export function madeBy(command: string[]): Made {
  const name = command[0] ?? ''
  if (name === '' || MAKE_NOTHING.has(name)) return NOTHING
  if (MAKERS.has(name)) return { names: namesIn(command.slice(1)), isDoubtful: false }

  return name === 'git' ? madeByGit(command) : DOUBT
}

/** A path as the line names it, with `./` steps and trailing slashes taken off, so `./app/` and `app` are one folder. */
export function tidy(path: string): string {
  // An empty part is a doubled or trailing slash, except the first: that one is the root.
  const parts = slashed(path).split('/').filter((part, at) => part !== '.' && (part !== '' || at === 0))

  return parts.join('/') || path
}
