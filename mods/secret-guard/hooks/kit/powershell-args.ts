// MODZ kit — a cmdlet's words sorted into its named parameters and the rest. PowerShell takes any start of a name
// that is not shared (`-r`, `-rec`, `-Recurse`), in any case, and a value glued on with a colon. Pure text.

import type { PsWord } from './powershell'

export type PsArgs = { named: Map<string, PsWord[]>; free: PsWord[] }

// The parameters of the file cmdlets, the likelier of two that share a start first.
const SWITCHES = ['recurse', 'force', 'append', 'whatif', 'confirm', 'noclobber', 'nonewline', 'notypeinformation', 'verbose', 'passthru', 'container', 'directory', 'file', 'raw', 'wait', 'asbytestream', 'usebasicparsing', 'hidden', 'useculture']
const VALUED = ['path', 'literalpath', 'destination', 'filepath', 'value', 'itemtype', 'name', 'outfile', 'uri', 'include', 'exclude', 'filter', 'encoding', 'erroraction', 'warningaction', 'informationaction', 'errorvariable', 'outvariable', 'inputobject', 'argumentlist', 'workingdirectory', 'width', 'stream', 'delimiter', 'credential', 'depth', 'tail', 'totalcount', 'readcount', 'method', 'headers', 'body', 'target', 'stackname', 'variable']
const SHORT: Record<string, string> = { ea: 'erroraction', wa: 'warningaction', ia: 'informationaction', ev: 'errorvariable', ov: 'outvariable', lp: 'literalpath', pspath: 'literalpath', wi: 'whatif', cf: 'confirm', type: 'itemtype', args: 'argumentlist', url: 'uri' }
const PARAMETER = /^-([a-z]\w*)(?::(.*))?$/i

function nameOf(typed: string): string | null {
  const name = typed.toLowerCase()

  return SHORT[name] ?? [...SWITCHES, ...VALUED].find(each => each.startsWith(name)) ?? null
}

/** The words of a list in brackets, `@('a', 'b')`; the word itself for any other. */
function listed(word: PsWord): PsWord[] {
  const [only, ...more] = word.groups[0] ?? []
  const isList = /^@?\(/.test(word.text) && word.groups.length === 1 && more.length === 0 && only !== undefined && only.writes.length === 0 && !only.isPiped && only.words.every((each, at) => each.isQuoted || each.isListed || only.words[at - 1]?.isListed === true)

  return isList ? only.words : [word]
}

export function argsOf(words: PsWord[]): PsArgs {
  const args: PsArgs = { named: new Map(), free: [] }
  for (let at = 0; at < words.length; at += 1) {
    const word = words[at] as PsWord
    const found = word.isQuoted ? null : PARAMETER.exec(word.text)
    const name = found === null ? null : nameOf(found[1] ?? '')
    if (name === null) {
      args.free.push(...listed(word))
      continue
    }
    const glued = found?.[2]
    const value: PsWord[] = glued === undefined || glued === '' ? [] : [{ ...word, text: glued }]
    // The value: the next word, and each one a comma ties to it.
    while (value.length === 0 ? VALUED.includes(name) && at + 1 < words.length : words[at]?.isListed === true && at + 1 < words.length) value.push(words[(at += 1)] as PsWord)
    args.named.set(name, value.flatMap(listed))
  }

  return args
}

export const valuesOf = (args: PsArgs, ...names: string[]): PsWord[] => names.flatMap(name => args.named.get(name) ?? [])

/** Whether a switch is given, and not taken back (`-Recurse:$false`). */
export const isOn = (args: PsArgs, name: string): boolean => args.named.has(name) && !/^\$false$/i.test(args.named.get(name)?.[0]?.text ?? '')

/** The files a cmdlet is given: by name, else its free words; `isFirst`: one word (or list), `but last`: a target follows. */
export function pathsOf(args: PsArgs, isFirst: boolean | 'but last' = false): PsWord[] {
  const named = valuesOf(args, 'path', 'literalpath', 'filepath')
  if (named.length > 0) return named
  if (isFirst === 'but last') return args.free.slice(0, -1)
  if (!isFirst) return args.free
  const end = args.free.findIndex(word => !word.isListed)

  return args.free.slice(0, end + 1)
}
