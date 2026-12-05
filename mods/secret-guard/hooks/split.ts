// A shell line cut into its commands for the git scan. Quoted text, `$( … )`, backticks and a heredoc's body
// are text, never a separator: a commit message that says "cd app" must not move where the next git runs.

const SEPARATOR = /[;&|\n]/
const HEREDOC = /^<<-?[ \t]*(['"]?)([A-Za-z0-9_.-]+)\1/
// How far past `<<` a delimiter is looked for, so a long line is never copied to read one.
const HEREDOC_SCAN = 256

/** A heredoc's `<<DELIM` at `at` (not a `<<<` here-string): its delimiter and how long the operator is. */
function heredocAt(text: string, at: number): { delimiter: string; length: number } | null {
  if (!text.startsWith('<<', at) || text[at - 1] === '<' || text[at + 2] === '<') return null
  const found = HEREDOC.exec(text.slice(at, at + HEREDOC_SCAN))

  return found === null ? null : { delimiter: found[2] ?? '', length: found[0].length }
}

/** The index after the heredoc bodies that start at `from`, each ended by a line holding only its delimiter. */
function afterBodies(text: string, from: number, delimiters: string[]): number {
  let at = from
  for (const delimiter of delimiters) {
    while (at < text.length) {
      const end = text.indexOf('\n', at)
      const line = text.slice(at, end === -1 ? text.length : end)
      at = end === -1 ? text.length : end + 1
      if (line.replace(/^\t+/, '').trimEnd() === delimiter) break
    }
  }

  return at
}

// A `#` that starts a word starts a comment to the line's end; an apostrophe or quote in it opens nothing.
const isCommentAt = (text: string, at: number): boolean => text[at] === '#' && (at === 0 || /[\s;&|(]/.test(text[at - 1] ?? ''))

/** Where the scan goes on after the character at `i`, which may open or close a quote or substitution. */
function step(text: string, i: number, stack: string[]): number {
  const c = text[i]
  const top = stack[stack.length - 1]
  const isClosing = (c === '`' && top === '`') || (c === '"' && top === '"') || (c === "'" && top === "'") || (c === ')' && top === '(')
  if (isClosing) stack.pop()
  else if (top === "'") return i
  else if (c === '$' && text[i + 1] === '(') {
    stack.push('(')

    return i + 1
  } else if ((top === '(' && c === '(') || c === '`' || (c === '"' && top !== '`')) stack.push(c === '`' || c === '"' ? c : '(')
  else if (c === "'" && top !== '"') stack.push("'")

  return i
}

/** The commands of a line, split at `;`, `&`, `|` and newlines that no quote, substitution or heredoc holds. */
export function segments(command: string): string[] {
  const parts: string[] = []
  const stack: string[] = []
  const pending: string[] = []
  let start = 0
  for (let i = 0; i < command.length; i += 1) {
    const c = command[i] ?? ''
    const top = stack[stack.length - 1]
    const heredoc = top === "'" || top === '"' ? null : heredocAt(command, i)
    if (c === '\\' && top !== "'") {
      i += 1
    } else if (top !== "'" && top !== '"' && top !== '`' && isCommentAt(command, i)) {
      const newline = command.indexOf('\n', i)
      i = (newline === -1 ? command.length : newline) - 1
    } else if (c === '\n' && pending.length > 0 && top !== "'" && top !== '"') {
      const end = afterBodies(command, i + 1, pending.splice(0))
      if (stack.length === 0) {
        parts.push(command.slice(start, i))
        start = end
      }
      i = end - 1
    } else if (heredoc !== null) {
      pending.push(heredoc.delimiter)
      i += heredoc.length - 1
    } else if (stack.length === 0 && SEPARATOR.test(c)) {
      parts.push(command.slice(start, i))
      start = i + 1
    } else {
      i = step(command, i, stack)
    }
  }
  parts.push(command.slice(start))

  return parts
}
