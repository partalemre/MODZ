import type { BashWrite } from './bash-writes'
import { allCommands, psCommands } from './kit/powershell'
import type { PsCommand, PsWord } from './kit/powershell'
import { argsOf, pathsOf } from './kit/powershell-args'

// What a PowerShell command would write to a file, as bash-writes.ts reads it for Bash: a text redirected, given to
// Set-Content, Add-Content, Out-File or Tee-Object, piped to one, or handed to [IO.File]::WriteAllText.

const WRITERS = new Set(['set-content', 'sc', 'add-content', 'ac', 'out-file', 'tee-object', 'tee'])
const DOTNET_WRITE = /^\[(?:System\.)?IO\.File\]::(?:Write|Append)All\w+$/i
const VARIABLE = /^\$\w+$/

type Texts = Map<string, string>

const nameOf = (word: PsWord): string => word.text.toLowerCase()

// Every word it holds, a variable set earlier on the line as its text: which of them lands in the file does not matter
// to a scan for keys.
const textOf = (words: PsWord[], texts: Texts): string => words.map(word => texts.get(nameOf(word)) ?? word.text).join(' ')

function writeOf(command: PsCommand, spec: { fed: string; texts: Texts }): BashWrite[] {
  const [first, second] = command.words
  const text = `${spec.fed}${textOf(command.words, spec.texts)}`
  const redirected = command.writes.map(({ target }) => ({ path: target.text, text }))
  if (first === undefined || first.isQuoted) return redirected
  if (WRITERS.has(nameOf(first))) return [...redirected, ...pathsOf(argsOf(command.words.slice(1)), true).map(path => ({ path: path.text, text }))]
  const given = DOTNET_WRITE.test(first.text) ? (second?.groups[0]?.[0]?.words ?? []) : []

  return given[0] === undefined ? redirected : [...redirected, { path: given[0].text, text: textOf(given, spec.texts) }]
}

/** The texts a PowerShell command writes, each with its file; one to `$null` is no file. */
export function psWrites(command: string): BashWrite[] {
  const texts: Texts = new Map()
  let fed = ''
  const writes = allCommands(psCommands(command)).flatMap(each => {
    const [first, sign, ...value] = each.words
    if (first !== undefined && VARIABLE.test(first.text) && /=$/.test(sign?.text ?? '')) {
      texts.set(nameOf(first), `${sign?.text === '+=' ? (texts.get(nameOf(first)) ?? '') : ''}${textOf(value, texts)}`)

      return []
    }
    const found = writeOf(each, { fed, texts })
    fed = each.isPiped ? `${fed}${textOf(each.words, texts)}\n` : ''

    return found
  })

  return writes.filter(write => write.path.toLowerCase() !== '$null').map(write => ({ ...write, path: write.path.replace(/\\/g, '/') }))
}
