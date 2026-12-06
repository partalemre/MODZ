// `gh repo create … --push` pushes the source folder's commits to the repository it makes: a git push by another
// name, judged and scanned as one.

const SOURCE_LONG = '--source'
const SOURCE_SHORT = '-s'
// The folder the line is already in: the push runs where `git push` would.
const HERE = /^\.\/?$/

/** gh's push and the folder it runs in (null: where the line is), or null when the words push nothing. */
export function ghPush(tokens: string[]): { kind: 'push'; cwd: string | null } | null {
  const isGh = (tokens[0] ?? '').split('/').pop() === 'gh'
  if (!isGh || tokens[1] !== 'repo' || tokens[2] !== 'create' || !tokens.includes('--push')) return null
  let source: string | null = null
  for (const [at, word] of tokens.entries()) {
    if (word === SOURCE_LONG || word === SOURCE_SHORT) source = tokens[at + 1] ?? null
    else if (word.startsWith(`${SOURCE_LONG}=`)) source = word.slice(SOURCE_LONG.length + 1)
  }

  return { kind: 'push', cwd: source === null || HERE.test(source) ? null : source }
}
