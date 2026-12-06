// MODZ kit — a list row with one action (DESIGN.md §0.5). A desktop Svg cannot be pressed, and a picture that looks
// pressable but is not (a chevron, a hover wash) promises a click it does not take. So a row's words are Text, its
// one action is a real button with a visible label that never changes, at the end of the row's first line beside
// the words it acts on, and a picture in the row is only a small mark at its left (a dot, an icon), never the press.
// Since app 18.35363.2 a button with a blank (Hangul filler) label has no width and only a 28 px spot took the click
// (measured 2026-12-05): no blank covers. Terminal surfaces keep their own buttons; this is for the desktop.
import type { RenderElement } from 'claude-code'

// The resolved element table of the surface that draws the pane, as kit/home.tsx and the mods hold it.
type Ui = Record<string, any>

/**
 * `label`: the words the press lands on, the same on every draw (no counts, times or open/closed words: a desktop
 * replays a press after waking a sleeping engine only onto a button with the same key and label); the row's own
 * name goes in `head` beside it, so ten rows with the same label each still say what they act on. `mark`: a small
 * picture at the row's left; `body`: the lines under the first one.
 */
export type ActionRowOpts = {
  box: string
  key: string
  label: string
  head: (RenderElement | null)[]
  mark?: RenderElement | null
  body?: (RenderElement | null)[]
  hotkey?: string
  // Space under the row, inside it: a mark drawn down the row's height (a rail) reaches the next row.
  spaceBelow?: number
  onPress: () => unknown
}

// One row: the mark, then the first line (the words, the button at its end) and the lines under it.
export function ActionRow(ui: Ui, o: ActionRowOpts): RenderElement {
  const { Box, Button } = ui
  const hotkey = o.hotkey === undefined ? {} : { hotkey: o.hotkey }

  return (
    <Box key={o.box} flexDirection="row" columnGap={1} paddingBottom={o.spaceBelow ?? 0}>
      {o.mark ?? null}
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        <Box flexDirection="row" columnGap={1} alignItems="center">
          <Box flexDirection="row" columnGap={1} flexWrap="wrap" flexGrow={1} flexShrink={1}>{o.head}</Box>
          <Box flexShrink={0}>
            <Button key={o.key} label={o.label} variant="secondary" {...hotkey} onPress={o.onPress} />
          </Box>
        </Box>
        {o.body ?? null}
      </Box>
    </Box>
  )
}
