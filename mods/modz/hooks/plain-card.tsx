// The hover card (plain-peek.ts) as a drawing: a bordered box out of the flow, hidden until the pointer rests on the
// keyed Box around it, then shown above it, so it covers what came before and moves nothing. No key of its own: a
// keyed card would be its own hover scope and never be revealed. Words: the quiet head, then the body in the default
// ink or the diff colours (rule A).
import type { RenderElement } from 'claude-code'

import type { Peek, PeekTone } from './plain-peek'

const TONE_KEY: Record<PeekTone, string | undefined> = { removed: 'diffRemoved', added: 'diffAdded', plain: undefined }
// The border's two rows, so the card ends just above the row it belongs to.
const BORDER_ROWS = 2
const INDENT = 2

export function peekCard(ui: Record<string, any>, peek: Peek): RenderElement {
  const { Box, Text } = ui
  const height = peek.lines.length + 1 + BORDER_ROWS

  return (
    <Box position="absolute" top={-height} left={INDENT} display="none" hover={{ display: 'flex' }} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
      <Text dimColor wrap="truncate-end">{peek.head}</Text>
      {peek.lines.map((line, i) => (
        <Text key={`l${i}`} color={TONE_KEY[line.tone]} wrap="truncate-end">{line.text}</Text>
      ))}
    </Box>
  )
}

