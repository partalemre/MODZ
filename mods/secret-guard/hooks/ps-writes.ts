import type { BashWrite } from './bash-writes'
import { allCommands, psCommands, signAt, targetOf } from './kit/powershell'
import type { PsCommand, PsWord } from './kit/powershell'
import { argsOf, pathsOf, valuesOf } from './kit/powershell-args'

// What a PowerShell command would write to a file, as bash-writes.ts reads it for Bash: a text redirected, given to
// Set-Content, Add-Content, Out-File or Tee-Object, piped to one, or handed to [IO.File]::WriteAllText.

const WRITERS = new Set(['set-content', 'sc', 'add-content', 'ac', 'out-file', 'tee-object', 'tee'])
const DOTNET_WRITE = /^\[(?:System\.)?IO\.File\]::(?:Write|Append)All\w+$/i
const NEW_FILE = new Set(['new-item', 'ni'])
const VARIABLE = /\$\{?((?:env:)?\w+)\}?/gi
// `cmd /c "echo … > x"`: where cmd's own line sends its output; an error stream's (`2>`) is left out.
const CMD = /^(?:.*[\\/])?cmd(?:\.exe)?$/i
const CMD_WRITE = /(?<!2)>>?\s*(?:"([^"]+)"|([^\s"&|<>]+))/g

type Texts = Map<string, string>

const nameOf = (word: PsWord): string => word.text.toLowerCase()

// `$x`, `${x}` and `$X` are one name.
const keyOf = (name: string): string => name.replace(/[${}]/g, '').toLowerCase()

// Every word it holds, a variable set earlier on the line as its text, alone or inside a text (`"KEY=$k"`): which of
// them lands in the file does not matter to a scan for keys.
const textOf = (words: PsWord[], texts: Texts): string =>
  words.map(word => (word.isKnown ? word.text : word.text.replace(VARIABLE, (own, name: string) => texts.get(keyOf(name)) ?? own))).join(' ')

function newFile(words: PsWord[], text: string): BashWrite[] {
  const args = argsOf(words)
  const folder = pathsOf(args)[0]?.text
  const name = valuesOf(args, 'name')[0]?.text
  const path = [folder, name].filter(part => part !== undefined).join('/')

  return path === '' ? [] : [{ path, text }]
}

function writeOf(command: PsCommand, spec: { fed: string; texts: Texts }): BashWrite[] {
  const [first, second] = command.words
  const text = `${spec.fed}${textOf(command.words, spec.texts)}`
  const redirected = command.writes.map(({ target }) => ({ path: target.text, text }))
  if (first === undefined || first.isQuoted) return redirected
  if (WRITERS.has(nameOf(first))) return [...redirected, ...pathsOf(argsOf(command.words.slice(1)), true).map(path => ({ path: path.text, text }))]
  if (NEW_FILE.has(nameOf(first))) return [...redirected, ...newFile(command.words.slice(1), text)]
  if (CMD.test(first.text)) return [...redirected, ...[...text.matchAll(CMD_WRITE)].map(([, quoted, bare]) => ({ path: quoted ?? bare ?? '', text }))]
  const given = DOTNET_WRITE.test(first.text) ? (second?.groups[0]?.[0]?.words ?? []) : []

  return given[0] === undefined ? redirected : [...redirected, { path: given[0].text, text: textOf(given, spec.texts) }]
}

/** The texts a PowerShell command writes, each with its file; one to `$null` is no file. */
export function psWrites(command: string): BashWrite[] {
  const texts: Texts = new Map()
  let fed = ''
  const writes = allCommands(psCommands(command)).flatMap(each => {
    const sign = signAt(each.words)
    if (sign > 0) {
      const name = keyOf(targetOf(each.words, sign))
      texts.set(name, `${each.words[sign]?.text === '+=' ? (texts.get(name) ?? '') : ''}${textOf(each.words.slice(sign + 1), texts)}`)

      return []
    }
    const found = writeOf(each, { fed, texts })
    fed = each.isPiped ? `${fed}${textOf(each.words, texts)}\n` : ''

    return found
  })

  return writes.filter(write => write.path.toLowerCase() !== '$null').map(write => ({ ...write, path: write.path.replace(/\\/g, '/') }))
}
