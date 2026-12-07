// A step's words as markdown with each file it names a link that opens the file: the desktop is sent a file link only
// inside markdown (a `Link` to a file is drawn there as plain text).
import type { Step, StepFile } from './plain-trail'

const FILES_SHOWN = 3
const MARKDOWN_MARKS = /([\\`*_{}[\]<>#|~])/g

export const hrefOf = (file: StepFile): string => `file://${encodeURI(file.path)}`
export const escaped = (text: string): string => text.replace(MARKDOWN_MARKS, '\\$1')
const markdownLink = (file: StepFile): string => `[${escaped(file.name)}](<${hrefOf(file)}>)`

// The words with the step's one file pressed open where they name it; unchanged where they do not.
function linkedWords(text: string, file: StepFile | undefined): string {
  const at = file === undefined ? -1 : text.indexOf(file.name)
  if (file === undefined || at < 0) return escaped(text)

  return escaped(text.slice(0, at)) + markdownLink(file) + escaped(text.slice(at + file.name.length))
}

/**
 * A step about files as one line of markdown, each file's name a link to the file. The desktop is sent a file
 * link only inside markdown (a `Link` to a file is drawn there as plain text), so the line is written this way.
 */
export function stepMarkdown(step: Step): string {
  if (step.files.length > 1) {
    const rest = step.files.length - FILES_SHOWN

    return `${escaped(step.text)} · ${step.files.slice(0, FILES_SHOWN).map(markdownLink).join(', ')}${rest > 0 ? ` +${rest}` : ''}`
  }
  const file = step.files[0]
  const line = [step.text, step.note].filter(part => part !== '').map(part => linkedWords(part, file)).join(' · ')

  return file === undefined || line.includes('](<') ? line : `${line} · ${markdownLink(file)}`
}
