// The hover card (plain-peek.ts) as a drawing: a bordered box in the flow, right under the words it belongs to, hidden
// until the pointer rests on them, when the row grows by it. In a chat row a card out of the flow is clipped to the
// row and never seen (desktop renderer, read 2026-12-06), so it stays in the flow. No key of its own: a hidden keyed
// box cannot be hovered and would never open; the words' Box carries the key. Words: the quiet head, then the body in
// the default ink, a diff's lines on the app's diff backgrounds (rule A).
import type { RenderElement } from 'claude-code'

import type { Peek, PeekTone } from './plain-peek'

// The app's dimmed diff keys as line backgrounds, so the words keep the default ink: the full ones paint the desktop's
// solid red and green, under which the words could not be read (seen in the app, 2026-12-06).
const TONE_BG: Record<PeekTone, string | undefined> = { removed: 'diffRemovedDimmed', added: 'diffAddedDimmed', plain: undefined, quiet: undefined }

export function peekCard(ui: Record<string, any>, peek: Peek): RenderElement {
  const { Box, Text } = ui
  return (
    <Box display="none" hover={{ display: 'flex' }} flexDirection="column" borderStyle="round" borderDimColor paddingX={1}>
      <Text dimColor wrap="truncate-end">{peek.head}</Text>
      {peek.lines.map((line, i) => (
        <Text key={`l${i}`} backgroundColor={TONE_BG[line.tone]} dimColor={line.tone === 'quiet'} wrap="truncate-end">{line.text}</Text>
      ))}
    </Box>
  )
}

