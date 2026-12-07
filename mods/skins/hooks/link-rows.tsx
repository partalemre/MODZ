// A reply drawn with its links in colour (link-blocks.ts says which blocks): a link wears the skin's colour for what
// it leads to (kit/link-kind.ts), the rest of a drawn line keeps the default ink, and every other block is the app's own
// markdown. The desktop makes a `Link` only of an `https:` address (or this machine's `http://localhost`) and draws any
// other as plain text; a file, a plain `http:` page or a `mailto:` opens only from inside `Markdown`. A line with such a
// link stays markdown, its file paths made whole so they still open: it keeps its press, not a colour.
import type { RenderElement } from 'claude-code'

import { fileLinkProps } from './kit/file-links'
import { linkKind } from './kit/link-kind'
import type { LinkKind } from './kit/link-kind'
import type { Piece } from './inline'
import type { Block, Row } from './link-blocks'
import { hardBreaks } from './markdown'
import type { Palette } from './skin'

type Ui = Record<string, any>
// `open`: a file link's press, by the owner's rule (file-press.ts); absent, the app's own link handler.
type Drawing = { ui: Ui; cwd: string; palette: Palette; open?: (path: string) => void }

// The skin's own role colours, already the light or the dark shade: the app's theme keys are not sure to differ
// (its `permission` and `suggestion` can be one blue), and a colour that does not differ means nothing.
export const LINK_ROLE: Readonly<Record<LinkKind, keyof Palette>> = { file: 'write', docs: 'write', change: 'run', code: 'read', web: 'ok', claude: 'web', media: 'err', risky: 'err' }

const MARKDOWN_MARKS = /([\\`*_{}[\]<>#|~!])/g
const SCHEME = /^[a-z][a-z0-9+.-]+:/i

const LINKABLE = /^(https:|http:\/\/localhost(?=[:/]|$))/i

// A `#section` link stays as written: it points into the page, not at a file.
const isFile = (piece: Piece): boolean => piece.href !== undefined && !piece.href.startsWith('#') && linkKind(piece.href) === 'file'
// A link the desktop draws only inside markdown.
const isMarkdownOnly = (piece: Piece): boolean => piece.href !== undefined && !LINKABLE.test(piece.href)

const isColouredRow = (row: Row): boolean => !row.pieces.some(isMarkdownOnly) && row.pieces.some(piece => piece.href !== undefined)

/** Whether drawing the blocks colours a link at all; where it would not, the app's own drawing is kept. */
export const hasColour = (blocks: readonly Block[]): boolean => blocks.some(block => block.kind === 'rows' && block.rows.some(isColouredRow))

// A file link as the desktop opens it: a whole `file://` address, a path read from the session's folder.
export function fileHref(href: string, cwd: string): string {
  if (SCHEME.test(href) || href.startsWith('~')) return href
  const path = href.startsWith('/') ? href : `${cwd.replace(/\/$/, '')}/${href.replace(/^\.\//, '')}`

  return `file://${encodeURI(path)}`
}

// Code as markdown: a fence longer than any tick run in it, padded where CommonMark would strip a space or a tick.
function codeMarkdown(text: string): string {
  const ticks = '`'.repeat((text.match(/`+/g) ?? ['']).reduce((most, run) => Math.max(most, run.length), 0) + 1)
  const isStripped = text.trim() !== '' && text.startsWith(' ') && text.endsWith(' ')
  const pad = text.startsWith('`') || text.endsWith('`') || isStripped ? ' ' : ''

  return `${ticks}${pad}${text}${pad}${ticks}`
}

// `<` and `>` would end the `<…>` around a target.
const destOf = (href: string): string => href.replace(/</g, '%3C').replace(/>/g, '%3E')

function pieceMarkdown(piece: Piece, cwd: string): string {
  let text = piece.code === true ? codeMarkdown(piece.text) : piece.text.replace(MARKDOWN_MARKS, '\\$1')
  if (piece.strike === true) text = `~~${text}~~`
  if (piece.italic === true) text = `*${text}*`
  if (piece.bold === true) text = `**${text}**`

  return piece.href === undefined ? text : `[${text}](<${destOf(isFile(piece) ? fileHref(piece.href, cwd) : piece.href)}>)`
}

// A line that opens like a list item or a quote would become one: its first mark is escaped.
const BLOCK_START = /^(\s*)([-+]|\d{1,9}(?=[.)]))(?=[.)]?(\s|$))/

/** A drawn line written back as markdown, its file links made whole: what a `Markdown` leaf opens. */
export function rowMarkdown(pieces: readonly Piece[], cwd: string): string {
  const line = pieces.map(piece => pieceMarkdown(piece, cwd)).join('')
  const start = BLOCK_START.exec(line)
  if (start === null) return line
  const [whole, lead = '', mark = ''] = start

  return /^\d/.test(mark) ? `${whole}\\${line.slice(whole.length)}` : `${lead}\\${mark}${line.slice(whole.length)}`
}

function pieceView(draw: Drawing, piece: Piece): RenderElement | string {
  const { Link, Text } = draw.ui
  const isPlain = piece.bold !== true && piece.italic !== true && piece.strike !== true && piece.code !== true && piece.href === undefined
  if (isPlain) return piece.text
  const color = piece.href === undefined ? undefined : draw.palette[LINK_ROLE[linkKind(piece.href)]]
  const words = (
    <Text bold={piece.bold} italic={piece.italic} strikethrough={piece.strike} mono={piece.code} color={color} underline={piece.href === undefined ? undefined : true}>
      {piece.text}
    </Text>
  )

  return piece.href === undefined ? words : <Link href={piece.href}>{words}</Link>
}

// A line whose links only markdown draws; its file links the mod's to answer, so a press opens by the rule.
function markdownRow(draw: Drawing, row: Row, key: string): RenderElement {
  const text = rowMarkdown(row.pieces, draw.cwd)
  return <draw.ui.Markdown key={key} text={text} {...(draw.open ? fileLinkProps(text, draw.open) : {})} />
}

function rowView(draw: Drawing, row: Row, key: string): RenderElement {
  const { Box, Text } = draw.ui
  const content = row.pieces.some(isMarkdownOnly) ? markdownRow(draw, row, key) : <Text>{row.pieces.map(piece => pieceView(draw, piece))}</Text>
  if (row.marker === '' && row.indent === 0) return content

  return (
    <Box flexDirection="row" paddingLeft={row.indent}>
      {row.marker === '' ? null : <Box flexShrink={0} width={row.marker.length + 1}><Text>{row.marker}</Text></Box>}
      <Box flexShrink={1}>{content}</Box>
    </Box>
  )
}

function blockView(draw: Drawing, block: Block, at: number): RenderElement {
  if (block.kind === 'rows') return <draw.ui.Box flexDirection="column">{block.rows.map((row, i) => rowView(draw, row, `link-row-${at}-${i}`))}</draw.ui.Box>
  const text = hardBreaks(block.text)
  return <draw.ui.Markdown key={`link-block-${at}`} text={text} {...(draw.open ? fileLinkProps(text, draw.open) : {})} />
}

/** The reply's blocks one under another, a line between them as the app spaces paragraphs. */
export function linkRows(draw: Drawing, blocks: readonly Block[]): RenderElement {
  const { Box } = draw.ui

  return <Box flexDirection="column" gap={1}>{blocks.map((block, at) => blockView(draw, block, at))}</Box>
}
