// MODZ kit — what `cmd /c …` runs, said again as the bash line that would do the same (see powershell-unix.ts). For
// reading only, never run. Pure text.

import { baseName } from './os-path'
import { bashWord } from './shell-word'

const PIECE = /"([^"]*)"|(&&|\|\||[&|])|(\d?>>?(?:&\d)?)|((?:\^.|[^\s"&|>])+)/g
const FLAG = /^\/[a-z](?::\S*)?$/i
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

function sayOne(words: string[]): string {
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
  if (['dir', 'echo', 'set', 'rem', 'ver', 'where', 'cls', 'if', 'pause'].includes(verb)) return 'echo'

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
