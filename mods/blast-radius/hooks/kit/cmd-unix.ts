// MODZ kit — what `cmd /c …` runs, said again as the bash line that would do the same (see powershell-unix.ts). For
// reading only, never run. Pure text.

import { baseName } from './os-path'
import { bashWord } from './shell-word'

const PIECE = /"([^"]*)"|(&&|\|\||[&|])|(\d?>>?(?:&\d)?)|((?:\^.|[^\s"&|>])+)/g
const FLAG = /^\/[a-z](?::\S*)?$/i
// `%i`, `%%i`, `%~fi`: what a loop fills in as it runs, so a `$` word here.
const LOOP_NAME = /%%?(?:~[a-z]*)?([a-z])(?![\w%])/gi
const NOWHERE = /^nul$/i
const FOUND_EVERYWHERE = /[*?]/

/** `%NAME%` as `$NAME`, a `^` escape taken off. */
const plain = (text: string): string => text.replace(/%(\w+)%/g, (_, name: string) => `$${name.toUpperCase() === 'USERPROFILE' ? 'HOME' : name.toUpperCase()}`)
const quoted = (words: string[]): string => words.map(word => bashWord(plain(word))).join(' ')

// `del /s *.log` looks in every folder below; `del /s dir` empties that one.
function sayDelete(paths: string[], flags: string): string {
  if (!flags.includes('s')) return `${/[qf]/.test(flags) ? 'rm -f' : 'rm'} ${quoted(paths)}`

  return paths
    .map(path => {
      const own = plain(path).replace(/\\/g, '/')
      const name = baseName(own)
      const folder = own.slice(0, own.length - name.length).replace(/(?<=[^:/])\/$/, '')

      return FOUND_EVERYWHERE.test(name) ? `find ${bashWord(folder || '.')} -name ${bashWord(name)} -delete` : `rm -rf ${bashWord(own)}`
    })
    .join('\n')
}

// `if exist b`, `if /i not defined X`, `if errorlevel 1`, `if "%a%"=="b"`: the test, which only reads.
function afterTest(words: string[]): string[] {
  let at = 1
  while (/^(?:\/i|not)$/i.test(words[at] ?? '')) at += 1
  if (/^(?:exist|defined|errorlevel|cmdextversion)$/i.test(words[at] ?? '')) return words.slice(at + 2)
  if (/^(?:==|equ|neq|lss|leq|gtr|geq)$/i.test(words[at + 1] ?? '')) return words.slice(at + 3)

  return words.slice(at + (words[at + 1]?.startsWith('==') ? 2 : 1))
}

// The brackets round a command (`(rd x)`) and an `@` before it; a name's own pair (`Program Files (x86)`) stays.
function unwrapped(words: string[]): string[] {
  const [first = '', ...rest] = words
  const own = [first.replace(/^[@(]+/, ''), ...rest]
  const last = own.at(-1) ?? ''
  if (!last.includes('(')) own[own.length - 1] = last.replace(/\)+$/, '')

  // An empty text that was there from the start (`"%a%"==""`) is a word too.
  return own.filter((word, at) => word !== '' || words[at] === '')
}

function sayOne(given: string[]): string {
  // `( … ) else ( … )`: two commands no `&` stands between.
  const other = given.findIndex(word => /^\)?else\(?$/i.test(word))
  if (other > 0) return [given.slice(0, other), given.slice(other + 1)].map(sayOne).filter(line => line !== '').join('\n')
  const words = unwrapped(given)
  const verbOf = words[0]?.toLowerCase()
  if (verbOf === undefined) return ''
  if (verbOf === 'call') return sayOne(words.slice(1))
  if (verbOf === 'if') return sayOne(afterTest(words)) || 'echo'
  // `for %i in (*) do rd %i`
  const loop = verbOf === 'for' ? words.findIndex(word => word.toLowerCase() === 'do') : -1
  if (loop > 0) return sayOne(words.slice(loop + 1).map(word => word.replace(LOOP_NAME, '$$$1')))
  const name = baseName((words[0] ?? '').replace(/\\/g, '/')).replace(/\.(?:exe|cmd|bat)$/i, '')
  const verb = name.toLowerCase()
  const paths = words.slice(1).filter(word => !FLAG.test(word))
  const flags = words.slice(1).filter(word => FLAG.test(word)).join('').toLowerCase()
  if (verb === 'rd' || verb === 'rmdir') return `${flags.includes('s') ? 'rm -rf' : 'rmdir'} ${quoted(paths)}`
  if (verb === 'del' || verb === 'erase') return sayDelete(paths, flags)
  if (verb === 'copy' || verb === 'xcopy') return `cp ${quoted(paths)}`
  if (verb === 'move') return `mv ${quoted(paths)}`
  if (verb === 'md' || verb === 'mkdir') return `mkdir -p ${quoted(paths)}`
  if (verb === 'cd' || verb === 'chdir') return `cd ${quoted(paths)}`
  if (verb === 'type') return `cat ${quoted(paths)}`
  if (verb === 'format') return `dd of=/dev/${paths[0]?.replace(':', '') ?? 'disk'}`
  if (['dir', 'echo', 'set', 'rem', 'ver', 'where', 'cls', 'pause'].includes(verb)) return 'echo'

  return `${bashWord(name)} ${quoted(words.slice(1))}`.trim()
}

/** The bash line for the words after `cmd /c`; one quoted word holds the whole line. */
export function cmdToUnix(given: string[]): string {
  const line = given.length === 1 ? (given[0] ?? '') : given.map(word => (/\s/.test(word) ? `"${word}"` : word)).join(' ')
  const lines: string[] = []
  let words: string[] = []
  let writes = ''
  let sign = ''
  const end = (): void => {
    if (words.length > 0) lines.push(`${sayOne(words)}${writes}`)
    words = []
    writes = ''
  }
  for (const [, text, separator, redirect, bare] of line.matchAll(PIECE)) {
    const word = text ?? bare?.replace(/\^(.)/g, '$1') ?? ''
    if (separator !== undefined) end()
    else if (redirect !== undefined) sign = redirect.includes('&') ? '' : redirect
    else if (sign === '') words.push(word)
    else {
      if (!sign.startsWith('2') && !NOWHERE.test(word)) writes += ` ${sign.replace('1', '')} ${quoted([word])}`
      sign = ''
    }
  }
  end()

  return lines.join('\n')
}
