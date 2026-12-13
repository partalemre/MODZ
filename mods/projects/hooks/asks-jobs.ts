// The jobs a Bash call hands to the owner's other tools: Sol (`codex exec …`) and Neon (`agy is "title" "task"`, or
// Antigravity's own `agentapi new-conversation`). Read from the call's command only, never from prose: the words
// "codex exec" also sit in briefs, notes, heredocs written to files and `pgrep -f` patterns, so the command is cut
// into simple commands the way a shell would (quotes, heredoc bodies, comments) and only a program word counts.

export type JobVia = 'codex' | 'antigravity'

/** One job a call started, as its command says it; `dir` is the folder it was told to work in, '' when unknown.
 * `hint`: the prompt word as written when the prompt itself is read at run time (`$(cat BRIEF.md)`). */
export type JobCall = { id: string; via: JobVia; at: string; description: string; title: string; prompt: string; model: string; dir: string; hint: string }

type Segment = { words: string[]; stdin: string }

const PROMPT_KEPT = 400
const DESCRIPTION_MAX = 120
// `agy is` names its conversation `<title> (Claude verdi)` and starts it on this model (AjanEkibi/bin/agy).
const AGY_SUFFIX = ' (Claude verdi)'
const AGY_MODEL = 'gemini-4-neon'
const WRAPPERS = new Set(['timeout', 'gtimeout', 'nohup', 'exec', 'time', 'env', 'command', 'nice', 'caffeinate'])
// codex exec options that take a value: the prompt is the positional word left over.
const CODEX_VALUED = new Set(['-p', '--profile', '-m', '--model', '-s', '--sandbox', '-C', '--cd', '-c', '--config', '-o', '--output-last-message', '-i', '--image', '--add-dir', '--color', '--output-schema', '-a', '--ask-for-approval', '--local-provider', '--enable', '--disable'])
const AGENTAPI_VALUED = new Set(['--model', '--title', '--workspace', '--mode'])
const STATUS_WORDS = new Set(['--help', '-h', '--version', '-V', 'help'])
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/
// Most Bash calls name neither program: they are not cut at all.
const PROGRAMS = /codex|agy|agentapi/
const SEPARATORS = new Set([';', '&', '|', '\n', '(', ')'])

// A heredoc's command before its line ends.
const PENDING: Segment = { words: [], stdin: '' }

// `isTarget`: the next word is a redirection's file, not an argument.
type Cut = { segments: Segment[]; words: string[]; word: string | null; heredocs: { tag: string; strip: boolean; segment: Segment }[]; isTarget: boolean }

function endWord(cut: Cut): void {
  if (cut.word !== null && cut.isTarget) cut.isTarget = false
  else if (cut.word !== null) cut.words.push(cut.word)
  cut.word = null
}

// `>`, `>>`, `2>`, `&>`, `<`, `2>&1`: the operator and its file are dropped; a descriptor copy (`>&2`) has no file.
function redirection(text: string, at: number, cut: Cut): number {
  if (cut.word !== null && /^\d+$/.test(cut.word)) cut.word = null
  endWord(cut)
  let index = at
  while (/[<>&|]/.test(text[index] ?? '')) index += 1
  const copy = /^[\d-]/.test(text[index] ?? '') && text[index - 1] === '&'
  if (copy) while (/[\d-]/.test(text[index] ?? '')) index += 1
  else cut.isTarget = true

  return index
}

function endSegment(cut: Cut): void {
  endWord(cut)
  if (cut.words.length > 0) {
    const segment = { words: cut.words, stdin: '' }
    cut.segments.push(segment)
    for (const doc of cut.heredocs) if (doc.segment === PENDING) doc.segment = segment
  }
  cut.words = []
}

// A quoted run from `at` (on the opening quote); returns its text and the index after the closing quote.
function quoted(text: string, at: number): [string, number] {
  const mark = text[at]
  let out = ''
  let index = at + 1
  for (; index < text.length && text[index] !== mark; index += 1) {
    if (mark === '"' && text[index] === '\\' && index + 1 < text.length) index += 1
    out += text[index]
  }

  return [out, index + 1]
}

// The body of each heredoc that opened on the line just ended, up to its closing tag; returns the index after it.
function readHeredocs(text: string, at: number, cut: Cut): number {
  let index = at
  for (const doc of cut.heredocs) {
    const lines: string[] = []
    while (index < text.length) {
      const end = text.indexOf('\n', index)
      const line = text.slice(index, end < 0 ? text.length : end)
      index = end < 0 ? text.length : end + 1
      if ((doc.strip ? line.replace(/^\t+/, '') : line) === doc.tag) break
      lines.push(line)
    }
    if (doc.segment !== PENDING) doc.segment.stdin = lines.join('\n')
  }
  cut.heredocs = []

  return index
}

function heredocAt(text: string, at: number, cut: Cut): number {
  let index = at + 2
  const strip = text[index] === '-'
  if (strip) index += 1
  while (text[index] === ' ') index += 1
  let tag = ''
  if (text[index] === "'" || text[index] === '"') [tag, index] = quoted(text, index)
  else for (; index < text.length && !/[\s;&|<>()]/.test(text[index] ?? ''); index += 1) tag += text[index]
  cut.heredocs.push({ tag, strip, segment: PENDING })

  return index
}

// `$(…)` or `` `…` `` kept whole as part of the word, so a separator inside it cuts nothing; `at` is on `(` or `` ` ``.
function substitution(text: string, at: number): [string, number] {
  if (text[at] === '`') {
    const end = text.indexOf('`', at + 1)

    return [text.slice(at, end < 0 ? text.length : end + 1), end < 0 ? text.length : end + 1]
  }
  let depth = 1
  let index = at + 1
  for (; index < text.length && depth > 0; index += 1) {
    if (text[index] === '(') depth += 1
    else if (text[index] === ')') depth -= 1
  }

  return [text.slice(at, index), index]
}

/** A command cut into its simple commands, heredoc bodies kept as their command's stdin and comments dropped. */
export function segmentsOf(text: string): Segment[] {
  const cut: Cut = { segments: [], words: [], word: null, heredocs: [], isTarget: false }
  let index = 0
  while (index < text.length) {
    const char = text[index] ?? ''
    if (char === '\\' && text[index + 1] === '\n') { index += 2; continue }
    if (char === '\\') { cut.word = (cut.word ?? '') + (text[index + 1] ?? ''); index += 2; continue }
    if (char === "'" || char === '"') { const [part, next] = quoted(text, index); cut.word = (cut.word ?? '') + part; index = next; continue }
    if ((char === '$' && text[index + 1] === '(') || char === '`') { const [part, next] = substitution(text, char === '$' ? index + 1 : index); cut.word = (cut.word ?? '') + (char === '$' ? `$${part}` : part); index = next; continue }
    if (char === '#' && cut.word === null) { const end = text.indexOf('\n', index); index = end < 0 ? text.length : end; continue }
    if (char === '<' && text[index + 1] === '<' && text[index + 2] !== '<') { endWord(cut); index = heredocAt(text, index, cut); continue }
    if (char === '>' || char === '<' || (char === '&' && text[index + 1] === '>')) { index = redirection(text, index, cut); continue }
    if (char === '\n') { endSegment(cut); index = readHeredocs(text, index + 1, cut); continue }
    if (SEPARATORS.has(char)) { endSegment(cut); index += 1; continue }
    if (/\s/.test(char)) { endWord(cut); index += 1; continue }
    cut.word = (cut.word ?? '') + char
    index += 1
  }
  endSegment(cut)

  return cut.segments
}

// Leading assignments and wrappers (`timeout 900`, `nohup`, `env X=1`) are not the program.
function programWords(words: readonly string[]): string[] {
  let index = 0
  while (index < words.length) {
    const word = words[index] ?? ''
    if (ASSIGNMENT.test(word)) { index += 1; continue }
    if (!WRAPPERS.has(word)) break
    index += 1
    while (index < words.length && ((words[index] ?? '').startsWith('-') || /^\d+[smhd]?$/.test(words[index] ?? ''))) index += 1
  }

  return words.slice(index)
}

const baseName = (word: string): string => word.split('/').at(-1) ?? word

type Parsed = { options: Map<string, string>; positional: string[] }

function parseArgs(words: readonly string[], valued: ReadonlySet<string>): Parsed {
  const options = new Map<string, string>()
  const positional: string[] = []
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? ''
    const eq = word.indexOf('=')
    if (word.startsWith('--') && eq > 0) options.set(word.slice(0, eq), word.slice(eq + 1))
    else if (valued.has(word)) { options.set(word, words[index + 1] ?? ''); index += 1 }
    else if (word.startsWith('-') && word !== '-') options.set(word, '')
    else positional.push(word)
  }

  return { options, positional }
}

type Found = { via: JobVia; title: string; prompt: string; model: string; dir: string; hint: string }
type Shell = { vars: Map<string, string>; cwd: string }

// A word's simple `$NAME` / `${NAME}` parts from assignments made earlier in the command; '' when one is unknown.
function expand(word: string, shell: Shell): string {
  let isKnown = true
  const out = word.replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_all, name: string) => {
    const value = name === 'PWD' ? shell.cwd : shell.vars.get(name)
    if (value === undefined || value === '') isKnown = false

    return value ?? ''
  })

  return isKnown && !out.includes('$(') ? out : ''
}

function joinDir(base: string, dir: string): string {
  const own = dir.replace(/^\.\/?$/, '')
  if (own === '') return base
  if (/^[/~]/.test(own) || base === '') return own

  return `${base.replace(/\/$/, '')}/${own.replace(/^\.\//, '')}`
}

function codexJob(args: readonly string[], segment: Segment, shell: Shell): Found | null {
  if (args[0] !== 'exec' && args[0] !== 'e') return null
  const rest = args.slice(1)
  if (rest.some(word => STATUS_WORDS.has(word))) return null
  const { options, positional } = parseArgs(rest[0] === 'resume' ? rest.slice(1) : rest, CODEX_VALUED)
  const last = positional.at(-1) ?? '-'
  // A prompt read from a file at run time (`"$(cat BRIEF.md)"`) is not known from the command.
  const prompt = last === '-' ? segment.stdin : last.replace(/^(\$\(|`).*/s, '')
  const told = options.get('-C') ?? options.get('--cd')

  return { via: 'codex', title: '', prompt, hint: last === '-' || prompt !== '' ? '' : last, model: options.get('-m') ?? options.get('--model') ?? '', dir: told === undefined ? shell.cwd : joinDir(shell.cwd, expand(told, shell)) }
}

function neonJob(program: string, args: readonly string[]): Found | null {
  if (args.some(word => STATUS_WORDS.has(word))) return null
  if (program === 'agy' && args[0] === 'is' && args.length >= 3) return { via: 'antigravity', title: `${args[1] ?? ''}${AGY_SUFFIX}`, prompt: args.slice(2).join(' '), model: AGY_MODEL, dir: '', hint: '' }
  if (args[0] !== 'new-conversation') return null
  const { options, positional } = parseArgs(args.slice(1), AGENTAPI_VALUED)

  return { via: 'antigravity', title: options.get('--title') ?? '', prompt: positional.join(' '), model: options.get('--model') ?? '', dir: '', hint: '' }
}

const SHELLS = new Set(['sh', 'bash', 'zsh'])

function jobsIn(segment: Segment, shell: Shell, depth: number): Found[] {
  const words = programWords(segment.words)
  const program = baseName(expand(words[0] ?? '', shell) || (words[0] ?? ''))
  const args = words.slice(1)
  const sol = program === 'codex' ? codexJob(args, segment, shell) : null
  const neon = program === 'agy' || program === 'agentapi' ? neonJob(program, args) : null
  const job = sol ?? neon
  if (job !== null) return [job]
  // `sh -c '…'` / `zsh -lc "…"`: the script it runs, read the same way.
  const script = args.findIndex(word => /^-[a-z]*c$/.test(word))
  if (!SHELLS.has(program) || script < 0 || depth > 0) return []
  const inner: Shell = { vars: new Map(shell.vars), cwd: shell.cwd }

  return segmentsOf(args[script + 1] ?? '').flatMap(one => {
    const found = jobsIn(one, inner, depth + 1)
    track(one, inner)

    return found
  })
}

// What the shell would know by this point: names assigned on their own (`S=/x && …`) and the folder `cd` moved to.
function track(segment: Segment, shell: Shell): void {
  const words = segment.words
  if (words.every(word => ASSIGNMENT.test(word))) {
    for (const word of words) { const eq = word.indexOf('='); shell.vars.set(word.slice(0, eq), expand(word.slice(eq + 1), shell)) }

    return
  }
  if (words[0] === 'cd' && words.length === 2) shell.cwd = joinDir(shell.cwd, expand(words[1] ?? '', shell))
}

const firstLine = (text: string): string => text.split('\n').map(line => line.trim()).find(line => line !== '') ?? ''
const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

/** The jobs one Bash call starts, in command order. `id` is `sol:<call id>` or `neon:<call id>`, with `:2`, `:3` for
 * later jobs of the same call. */
export function jobsOfCall(call: { id: string; at: string; command: string; description: string }): JobCall[] {
  const shell: Shell = { vars: new Map(), cwd: '' }
  const jobs: JobCall[] = []
  for (const segment of segmentsOf(call.command)) {
    const found = jobsIn(segment, shell, 0)
    track(segment, shell)
    for (const job of found) jobs.push(jobCall(call, job, jobs.length))
  }

  return jobs
}

function jobCall(call: { id: string; at: string; description: string }, found: Found, index: number): JobCall {
  const kind = found.via === 'codex' ? 'sol' : 'neon'
  const id = `${kind}:${call.id}${index > 0 ? `:${index + 1}` : ''}`
  const said = call.description.trim() || (found.via === 'antigravity' ? found.title.replace(AGY_SUFFIX, '') : '') || firstLine(found.prompt)

  return { id, via: found.via, at: call.at, description: clip(said, DESCRIPTION_MAX), hint: clip(found.hint, DESCRIPTION_MAX), title: found.title, prompt: clip(found.prompt.trim(), PROMPT_KEPT), model: found.model, dir: found.dir }
}

/** The jobs of a transcript's Bash call block; none for any other call. */
export function jobsOfBlock(block: { name?: string; id?: string; input?: Record<string, unknown> }, at: string): JobCall[] {
  const command = block.input?.command
  if (block.name !== 'Bash' || typeof command !== 'string' || typeof block.id !== 'string' || !PROGRAMS.test(command)) return []
  const description = typeof block.input?.description === 'string' ? block.input.description : ''

  return jobsOfCall({ id: block.id, at, command, description })
}

/** The jobs every Bash call of one transcript line starts. */
export function jobsOfLine(json: string): JobCall[] {
  let row: { timestamp?: string; message?: { content?: unknown } }
  try {
    row = JSON.parse(json)
  } catch {
    return []
  }
  const blocks = Array.isArray(row.message?.content) ? (row.message.content as { type?: string; name?: string; id?: string; input?: Record<string, unknown> }[]) : []

  return blocks.flatMap(block => (block?.type === 'tool_use' ? jobsOfBlock(block, row.timestamp ?? '') : []))
}
