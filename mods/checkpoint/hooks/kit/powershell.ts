// MODZ kit — a PowerShell line read closely enough to find each command in it (powershell-unix.ts says what each one
// does). PowerShell quotes in its own way: the backtick escapes, a backslash is only a letter of a path, `''` is a
// quote inside single quotes, and a `( … )`, `$( … )` or `{ … }` holds commands of its own. Pure text, never run.

export type PsWord = {
  // Its quotes and escapes taken off. A variable or a `$( … )` in it stays as written: `isKnown` is then false.
  text: string
  isQuoted: boolean
  isKnown: boolean
  // A comma follows: the next word belongs to the same list (`-Path a, b`).
  isListed: boolean
  // The commands of the brackets it is, or holds.
  groups: PsCommand[][]
}

export type PsWrite = { target: PsWord; isAppend: boolean }

export type PsCommand = {
  words: PsWord[]
  // `& 'name' …`: a quoted first word is a command's name, not a text.
  isCalled: boolean
  // What it prints goes to the next command.
  isPiped: boolean
  // The files `>` and `>>` send its output to; an error stream's own (`2>`) is left out.
  writes: PsWrite[]
}

const BLANK = /[ \t\r,]/
const WORD_END = /[\s;|&,>)}]/
const CLOSER: Record<string, string> = { '(': ')', '{': '}' }
// `2>`, `*>`: the stream a redirect takes, glued to it. Only the output (`1`, `*`) carries what a command prints.
const STREAM = /^[1-6*]$/
const OUTPUT_STREAMS = new Set(['', '1', '*'])
// `=`, `+=`, `??=`: what sets the variable before it, with or without a blank between.
const SIGN = /^(?:[-+*/%]|\?\?)?=/
const ONLY_SIGN = /^(?:[-+*/%]|\?\?)?=$/
const TARGET = /^[$[]/
const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t', 0: '\0' }

// Brackets inside brackets past this are read as text: no real line nests so far.
const MAX_DEPTH = 50

const blankCommand = (): PsCommand => ({ words: [], isCalled: false, isPiped: false, writes: [] })
const blankWord = (): PsWord => ({ text: '', isQuoted: false, isKnown: true, isListed: false, groups: [] })

const isSign = (word: PsWord | undefined): boolean => word !== undefined && !word.isQuoted && ONLY_SIGN.test(word.text)

// Where a `$x`, `$x.y`, `$env:X` or `[string]$x` may stand: first in its command, or right after another's sign.
const isTargetNext = (words: readonly PsWord[]): boolean => words.every(word => isSign(word) || (!word.isQuoted && TARGET.test(word.text)))

/** Where the sign of an assignment stands among a command's words (`$x = …`, `[int] $x += …`), or -1. */
export function signAt(words: readonly PsWord[]): number {
  const at = words.findIndex(isSign)

  return at > 0 && isTargetNext(words.slice(0, at)) ? at : -1
}

/** The name an assignment sets, a cast before it left out (`[string]$x`). */
export const targetOf = (words: readonly PsWord[], sign: number): string => (words[sign - 1]?.text ?? '').replace(/^(?:\[[^\]]*\])+/, '')

class Reader {
  private at = 0
  private depth = 0

  constructor(private readonly text: string) {}

  /** How far it has read. */
  get end(): number {
    return this.at
  }

  /** The commands up to `close`, or to the end of the text. */
  commands(close: string | null): PsCommand[] {
    const done: PsCommand[] = []
    let now = blankCommand()
    const end = (isPiped: boolean): void => {
      if (now.words.length > 0 || now.writes.length > 0) done.push({ ...now, isPiped })
      now = blankCommand()
    }
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? ''
      if (c === close) {
        this.at += 1
        break
      }
      const size = this.separator(now)
      if (size > 0) {
        end(c === '|' && size === 1)
        this.at += size
      } else if (this.skipsBlank(now) || this.skipsComment()) continue
      else if (c === '&') {
        now.isCalled = true
        this.at += 1
      } else if (c === '>') this.redirect(now)
      // A bracket nothing here opened closes nothing.
      else if (c === ')' || c === '}') this.at += 1
      else now.words.push(this.sign(now.words) ?? this.word(isTargetNext(now.words)))
    }
    end(false)

    return done
  }

  // The sign after a variable, as a word of its own.
  private sign(words: readonly PsWord[]): PsWord | null {
    const last = words.at(-1)
    const found = last === undefined || isSign(last) || !isTargetNext(words) ? undefined : SIGN.exec(this.text.slice(this.at, this.at + 3))?.[0]
    if (found === undefined) return null
    this.at += found.length

    return { ...blankWord(), text: found }
  }

  // A separator's length here, or 0. A lone `&` before any word (or after a sign) calls what follows; after one it ends the command.
  private separator(now: PsCommand): number {
    const two = this.text.slice(this.at, this.at + 2)
    if (two === '&&' || two === '||') return 2
    const c = this.text[this.at] ?? ''

    return c === ';' || c === '\n' || c === '|' || (c === '&' && now.words.length > 0 && !isSign(now.words.at(-1))) ? 1 : 0
  }

  private skipsBlank(now: PsCommand): boolean {
    const isJoined = this.text[this.at] === '`' && /^`\r?\n/.test(this.text.slice(this.at, this.at + 3))
    if (!isJoined && !BLANK.test(this.text[this.at] ?? '')) return false
    const last = now.words.at(-1)
    if (this.text[this.at] === ',' && last !== undefined) last.isListed = true
    this.at += isJoined ? 2 : 1

    return true
  }

  private skipsComment(): boolean {
    const isBlock = this.text.startsWith('<#', this.at)
    if (!isBlock && this.text[this.at] !== '#') return false
    const end = this.text.indexOf(isBlock ? '#>' : '\n', this.at)
    const after = isBlock ? end + 2 : end
    this.at = end < 0 ? this.text.length : after

    return true
  }

  private redirect(now: PsCommand): void {
    const last = now.words.at(-1)
    const isStream = last !== undefined && !last.isQuoted && STREAM.test(last.text) && this.text[this.at - 1] === last.text
    const stream = isStream ? (now.words.pop()?.text ?? '') : ''
    const isAppend = this.text[this.at + 1] === '>'
    this.at += isAppend ? 2 : 1
    // `2>&1` joins two streams: no file.
    if (/^&\d/.test(this.text.slice(this.at, this.at + 2))) {
      this.at += 2

      return
    }
    while (/[ \t]/.test(this.text[this.at] ?? '')) this.at += 1
    const target = this.word()
    if (OUTPUT_STREAMS.has(stream) && target.text !== '') now.writes.push({ target, isAppend })
  }

  private word(isTarget = false): PsWord {
    const word = blankWord()
    const start = this.at
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? ''
      const next = this.text[this.at + 1] ?? ''
      if (WORD_END.test(c)) break
      if (isTarget && !word.isQuoted && TARGET.test(word.text) && SIGN.test(this.text.slice(this.at, this.at + 3))) break
      if (c === "'" || c === '"') this.quoted(word, start)
      else if (c === '@' && (next === "'" || next === '"')) this.hereString(word)
      else if (c === '`') this.escape(word)
      else if (c === '(' || c === '{') {
        // `Name{ … }` and `Type::Method( … )`: the bracket is a word of its own, but `stash@{0}` is one word.
        if (this.at > start && !/[$@]$/.test(word.text)) break
        this.group(word)
      } else {
        if (c === '$' && /[\w{:?^$]/.test(next)) word.isKnown = false
        word.text += c
        this.at += 1
      }
    }
    // A letter no word starts with is one by itself.
    if (this.at === start) word.text = this.text[this.at++] ?? ''

    return word
  }

  private escape(word: PsWord): void {
    word.text += this.text[this.at + 1] ?? ''
    this.at += 2
  }

  private group(word: PsWord): void {
    const start = this.at
    const close = CLOSER[this.text[start] ?? ''] ?? ')'
    this.at += 1
    word.isKnown = false
    if (this.depth >= MAX_DEPTH) {
      word.text += this.text[start]

      return
    }
    this.depth += 1
    word.groups.push(this.commands(close))
    this.depth -= 1
    word.text += this.text.slice(start, this.at)
  }

  private quoted(word: PsWord, start: number): void {
    if (this.at === start) word.isQuoted = true
    const quote = this.text[this.at] ?? ''
    this.at += 1
    while (this.at < this.text.length) {
      const c = this.text[this.at] ?? ''
      if (c === quote && this.text[this.at + 1] === quote) {
        word.text += quote
        this.at += 2
      } else if (c === quote) {
        this.at += 1

        return
      } else this.quotedLetter(word, quote)
    }
  }

  // One letter inside quotes; only double quotes escape, and fill in variables and `$( … )`.
  private quotedLetter(word: PsWord, quote: string): void {
    const c = this.text[this.at] ?? ''
    const next = this.text[this.at + 1] ?? ''
    if (quote === '"' && c === '`') {
      word.text += ESCAPES[next] ?? next
      this.at += 2
    } else if (quote === '"' && c === '$' && next === '(') {
      word.text += c
      this.at += 1
      this.group(word)
    } else {
      if (quote === '"' && c === '$' && /[\w{]/.test(next)) word.isKnown = false
      word.text += c
      this.at += 1
    }
  }

  // `@'` to a line that starts with `'@`: text, whole lines of it.
  private hereString(word: PsWord): void {
    const quote = this.text[this.at + 1] ?? ''
    const from = this.text.indexOf('\n', this.at)
    const end = from < 0 ? -1 : this.text.indexOf(`\n${quote}@`, from)
    const body = this.text.slice(from < 0 ? this.at + 2 : from + 1, end < 0 ? this.text.length : Math.max(end, from + 1))
    word.isQuoted = true
    word.isKnown = quote === "'" || !body.includes('$')
    if (quote === '"' && body.includes('$(')) word.groups.push(...substitutions(body))
    word.text += body.replace(/\r/g, '')
    this.at = end < 0 ? this.text.length : end + 3
  }
}

// The commands each `$( … )` in a here-string runs.
function substitutions(body: string): PsCommand[][] {
  const found: PsCommand[][] = []
  for (let at = body.indexOf('$('); at >= 0; ) {
    const reader = new Reader(body.slice(at + 2))
    found.push(reader.commands(')'))
    // On from where it ended: the ones inside it are in its own groups.
    at = body.indexOf('$(', at + 2 + reader.end)
  }

  return found
}

/** The commands of a PowerShell line, in order; the ones inside brackets are in their word's `groups`. */
export const psCommands = (line: string): PsCommand[] => new Reader(line).commands(null)

/** Every command of the line, the ones a bracket holds just before the one that holds it. */
export const allCommands = (commands: readonly PsCommand[]): PsCommand[] =>
  commands.flatMap(command => [...[...command.words, ...command.writes.map(write => write.target)].flatMap(word => word.groups.flatMap(allCommands)), command])
