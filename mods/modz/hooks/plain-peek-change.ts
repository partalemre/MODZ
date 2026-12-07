// A detail card for a change to a file (Edit, MultiEdit, Write): the file and how many lines it gained and lost, then
// the changed lines as a diff, each with its number in the file. The numbers come from the patch the tool gave back
// (`structuredPatch`); while the call still runs there is none, and the card shows the changed place without them.
import type { Lang } from './kit/lang'
import type { Kind } from './kit/plain-kind'
import { CELLS, cut, ends, fieldsOf, linesOf, textOf } from './plain-peek-util'
import type { Peek, PeekEnd, PeekLine } from './plain-peek'

const DIFF_ROWS = { head: 8, tail: 2 }
// A diff line's number takes this many cells and a space; the line itself the rest of the card.
const NUM_CELLS = 5

const WORDS = {
  en: { changed: 'Changed lines', created: 'New file', lines: (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}` },
  tr: { changed: 'Değişen satırlar', created: 'Yeni dosya', lines: (n: number) => `${n} satır` },
}

type Hunk = { oldStart: number; newStart: number; lines: string[] }

const hunksOf = (output: unknown): Hunk[] => {
  const patch = fieldsOf(output).structuredPatch
  if (!Array.isArray(patch)) return []

  return patch.map(fieldsOf).filter(hunk => Array.isArray(hunk.lines)).map(hunk => ({
    oldStart: typeof hunk.oldStart === 'number' ? hunk.oldStart : 1,
    newStart: typeof hunk.newStart === 'number' ? hunk.newStart : 1,
    lines: (hunk.lines as unknown[]).map(textOf),
  }))
}

const line = (text: string, tone: PeekLine['tone'], num?: number): PeekLine => ({ text: cut(text, CELLS - NUM_CELLS - 1), tone, ...(num === undefined ? {} : { num }) })

// A patch's lines with their numbers: a removed line has its old number, an added or kept one its new; kept lines
// around a change are context, shown quiet.
function patchLines(hunks: readonly Hunk[]): PeekLine[] {
  return hunks.flatMap(hunk => {
    let old = hunk.oldStart
    let now = hunk.newStart

    return hunk.lines.map(raw => {
      const text = raw.slice(1)
      if (raw.startsWith('-')) return line(`- ${text}`, 'removed', old++)
      if (raw.startsWith('+')) return line(`+ ${text}`, 'added', now++)
      old++

      return line(`  ${text}`, 'quiet', now++)
    })
  })
}

// The lines both sides share at the start and the end are context, not the change: only the changed place is shown.
function changedPart(before: string[], after: string[]): PeekLine[] {
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start++
  let end = 0
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++

  return [...before.slice(start, before.length - end).map(text => line(`- ${text}`, 'removed')), ...after.slice(start, after.length - end).map(text => line(`+ ${text}`, 'added'))]
}

function unpatched(tool: string, fields: Record<string, unknown>): PeekLine[] {
  if (tool === 'Write') return linesOf(textOf(fields.content)).map((text, i) => line(`+ ${text}`, 'added', i + 1))
  const edits = tool === 'MultiEdit' && Array.isArray(fields.edits) ? fields.edits.map(fieldsOf) : [fields]

  return edits.flatMap(edit => changedPart(linesOf(textOf(edit.old_string)), linesOf(textOf(edit.new_string))))
}

export function changePeek(call: { tool: string; input: unknown; output?: unknown }, lang: Lang, head: { kind: Kind; head: string; mark: string; end: PeekEnd }): Peek {
  const fields = fieldsOf(call.input)
  const path = textOf(fields.file_path)
  const hunks = hunksOf(call.output)
  const isNew = call.tool === 'Write' && fieldsOf(call.output).type !== 'update' && hunks.length === 0
  const lines = hunks.length > 0 ? patchLines(hunks) : unpatched(call.tool, fields)
  const added = lines.filter(one => one.tone === 'added').length
  const removed = lines.filter(one => one.tone === 'removed').length
  const words = WORDS[lang]
  const part = { title: isNew ? words.created : words.changed, lines: ends(lines, DIFF_ROWS, lang) }

  return { ...head, fact: words.lines(Math.max(added, removed)), file: { name: path.split('/').at(-1) ?? path, path, added, removed }, parts: lines.length === 0 ? [] : [part] }
}
