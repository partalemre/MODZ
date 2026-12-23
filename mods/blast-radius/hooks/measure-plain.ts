// What a delete or an overwrite would take, read with no shell at all: for a Windows machine without Git Bash. It
// tells a path that is not there, or a file, from one it cannot count; a folder's files are not listed.

import type { Risk } from './classify'
import { absoluteOf } from './kit/os-path'
import { isUnresolved, size } from './measure-files'
import { emptyReport, nothingReport, plural, LIST_MAX } from './report'
import type { Item, Report } from './report'
import { words } from './words'

// A path's kind and size, or null when nothing is there.
export type Look = (path: string) => Promise<{ kind: string; size: number } | null>

const GLOB = /[*?[\]]/

/** The report, or null when this way cannot tell either: a pattern, a folder to delete, a file to write over. */
export async function measurePlain(look: Look, risk: Risk, cwd: string): Promise<Report | null> {
  if (risk.kind !== 'rm' && risk.kind !== 'overwrite') return null
  const items: Item[] = []
  for (const path of risk.kind === 'rm' ? risk.targets : risk.paths) {
    const at = absoluteOf(path, cwd)
    if (at === null || GLOB.test(path) || isUnresolved(path) || path.startsWith('~')) return null
    const seen = await look(at)
    const isKept = seen === null || (seen.kind === 'file' && seen.size === 0) || (seen.kind !== 'file' && risk.kind === 'overwrite')
    if (isKept) continue
    // Whether git could bring a written-over file back takes the script to say.
    if (seen.kind !== 'file' || risk.kind === 'overwrite') return null
    items.push({ name: path, tag: '', meta: words().size(seen.size), weight: seen.size })
  }
  if (items.length === 0) return nothingReport(risk.kind === 'rm' ? 'files' : 'overwrites', `${risk.label}: loses nothing, no file with anything in it is there`)
  const bytes = items.reduce((sum, item) => sum + item.weight, 0)

  return { ...emptyReport('files', `delete ${plural(items.length, 'file', 'files')} (about ${size(bytes)})`, null), count: items.length, bytes, items: items.slice(0, LIST_MAX), more: Math.max(0, items.length - LIST_MAX) }
}
