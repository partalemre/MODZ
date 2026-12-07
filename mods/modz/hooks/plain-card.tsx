// A step's detail card (plain-peek.ts) as a drawing: opened on purpose by the "ayrıntı" link at the end of the row's
// sentence, under the row, in the flow, so it pushes what is below only when the person asked for it, never under a passing pointer (in a chat
// row a card out of the flow is clipped to the row and never seen: desktop renderer, read 2026-12-06). It reads top
// down: what was done and how it ended; the file and its +/− count; then each part under a quiet title, a command in
// the app's code type, a diff's lines on the app's dimmed diff backgrounds with their numbers quiet (the full diff
// keys paint solid red and green, under which words could not be read: seen in the app, 2026-12-06); last, its
// controls. The modz panel's inspector (plain-inspect.tsx) draws the same card with Box and Text alone: no code type,
// no controls there.
import type { RenderElement } from 'claude-code'

import type { Peek, PeekEnd, PeekLine, PeekPart, PeekTone } from './plain-peek'

type Ui = Record<string, any>
type Press = (press: unknown) => void
/** `onCopy`: copies the command; `onKeep`: keeps the card open while another opens. Absent: no controls (the panel's inspector). */
export type CardActions = { onCopy?: Press; onKeep: Press; isKept: boolean }

const TONE_BG: Record<PeekTone, string | undefined> = { removed: 'diffRemovedDimmed', added: 'diffAddedDimmed', plain: undefined, quiet: undefined, error: undefined }
// How it ended, in its own colour (rule A: the state word alone takes it).
const END_KEY: Record<PeekEnd, string | undefined> = { done: 'success', failed: 'error', stopped: undefined, live: 'claude' }
// A line number takes this many cells, right-aligned, and a space.
const NUM_CELLS = 4

const WORDS = {
  en: { copy: 'Copy command', keep: 'Keep open', kept: 'stays open', ends: { done: '✓ done', failed: '✗ did not work', stopped: '— stopped halfway', live: '● under way' } },
  tr: { copy: 'Komutu kopyala', keep: 'Açık tut', kept: 'açık kalacak', ends: { done: '✓ bitti', failed: '✗ başarısız oldu', stopped: '— yarıda kesildi', live: '● sürüyor' } },
}

function lineOf(ui: Ui, line: PeekLine, key: string): RenderElement {
  const { Text } = ui

  return (
    <Text key={key} backgroundColor={TONE_BG[line.tone]} color={line.tone === 'error' ? 'error' : undefined} dimColor={line.tone === 'quiet'}>
      {line.num === undefined ? null : <Text dimColor>{`${String(line.num).padStart(NUM_CELLS)} `}</Text>}
      {line.label === undefined ? null : <Text dimColor>{`${line.label}  `}</Text>}
      {line.text}
    </Text>
  )
}

// A command in a fenced block, so the app sets it in its code type; a fence longer than any run of backticks in it.
function codeOf(ui: Ui, part: PeekPart, key: string): RenderElement {
  const { Markdown } = ui
  const text = part.lines.map(line => line.text).join('\n')
  const fence = '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map(run => run[0].length + 1)))

  return <Markdown key={key} text={`${fence}sh\n${text}\n${fence}`} />
}

function partOf(ui: Ui, part: PeekPart, at: { key: string; isPlain: boolean }): RenderElement {
  const { Box, Text } = ui
  const isCode = part.isCode === true && !at.isPlain && ui.Markdown !== undefined

  return (
    <Box key={at.key} flexDirection="column" marginTop={1}>
      {part.title === '' ? null : <Text dimColor>{part.title}</Text>}
      {isCode ? codeOf(ui, part, `${at.key}-code`) : part.lines.map((line, i) => lineOf(ui, line, `${at.key}-${i}`))}
    </Box>
  )
}

// The card's two controls, under it: real labelled buttons whose labels never change; whether it stays open is said
// beside them.
function controls(ui: Ui, at: { id: string; actions: CardActions; words: typeof WORDS.en }): RenderElement {
  const { Box, Button, Text } = ui
  const { actions, words } = at

  return (
    <Box key={`${at.id}-acts`} flexDirection="row" columnGap={1} marginTop={1}>
      {actions.onCopy === undefined ? null : <Button key={`${at.id}-copy`} label={words.copy} plain dimColor onPress={actions.onCopy} />}
      <Button key={`${at.id}-keep`} label={words.keep} plain dimColor onPress={actions.onKeep} />
      {actions.isKept ? <Text dimColor>{`· ${words.kept}`}</Text> : null}
    </Box>
  )
}

/** The card for `peek`, keyed by its call's `id`. `actions` absent: drawn with Box and Text alone (the panel's inspector). */
export function peekCard(ui: Ui, peek: Peek, at: { id: string; lang: 'en' | 'tr'; actions?: CardActions }): RenderElement {
  const { Box, Text } = ui
  const endKey = END_KEY[peek.end]
  const words = WORDS[at.lang]

  return (
    <Box key={`${at.id}-card`} flexDirection="column" borderStyle="round" borderColor="subtle" paddingX={1}>
      <Text>
        <Text dimColor>{`${peek.mark} `}</Text>
        <Text bold>{peek.head}</Text>
        <Text dimColor>{'  '}</Text>
        <Text color={endKey} dimColor={endKey === undefined}>{words.ends[peek.end]}</Text>
        {peek.fact === '' ? null : <Text dimColor>{` · ${peek.fact}`}</Text>}
      </Text>
      {/* fileRef seam: the kit's `fileRef` (another branch) will make this name a pressable link to the file; until
          it lands the name is plain bold words. */}
      {peek.file === undefined ? null : (
        <Text key={`${at.id}-file`}>
          <Text bold>{peek.file.name}</Text>
          <Text color="diffAdded">{`  +${peek.file.added}`}</Text>
          <Text color="diffRemoved">{` −${peek.file.removed}`}</Text>
        </Text>
      )}
      {peek.parts.map((part, i) => partOf(ui, part, { key: `${at.id}-p${i}`, isPlain: at.actions === undefined }))}
      {at.actions === undefined ? null : controls(ui, { id: at.id, actions: at.actions, words })}
    </Box>
  )
}
