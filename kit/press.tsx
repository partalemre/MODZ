// MODZ kit — a drawing with its press (DESIGN.md §0.5). A desktop Svg cannot be pressed, and a button with a blank
// label is no cover any more: since app 18.35363.2 the Hangul filler it was made of has no width, so such a button
// shrank to a 28 px box at the row's left edge and only that spot took the click (measured 2026-12-05). So every
// press is a real button with a real, visible label that never changes; the drawing is its sibling, above it.
// Terminal surfaces keep their own buttons; this is for the desktop.
import type { RenderElement } from 'claude-code'

// The resolved element table of the surface that draws the pane, as kit/home.tsx and the mods hold it.
type Ui = Record<string, any>

const STILL = '<style>*{animation:none!important;transition:none!important}</style>'

// A drawing held still: its own animations stopped, since an image restarts them on every draw.
export const stillSource = (source: string): string => source.replace(/<\/svg>\s*$/, `${STILL}</svg>`)

/**
 * `label`: the words the press lands on, the same on every draw (no counts, times or open/closed words: a desktop
 * replays a press after waking a sleeping engine only onto a button with the same key and label).
 */
export type PictureRowOpts = { box: string; key: string; label: string; drawing: RenderElement; hotkey?: string; onPress: () => unknown }

type SvgProps = { key?: string; source: string; alt: string; width?: number; height?: number }

// An Svg drawn again as a plain, still image: an image restarts its animations on every draw.
function still(ui: Ui, drawing: RenderElement): RenderElement {
  if (drawing.type !== 'Svg') return drawing
  const { Svg } = ui
  const { key, source, alt, width, height } = drawing.props as SvgProps

  return <Svg key={key} source={stillSource(source)} alt={alt} width={width} height={height} />
}

// A drawing and the button that acts on it, in one keyed box: the drawing first, the labelled button under it.
export function PictureRow(ui: Ui, o: PictureRowOpts): RenderElement {
  const { Box, Button } = ui
  const hotkey = o.hotkey === undefined ? {} : { hotkey: o.hotkey }

  return (
    <Box key={o.box} flexDirection="column" alignItems="flex-start">
      {still(ui, o.drawing)}
      <Button key={o.key} label={o.label} plain {...hotkey} onPress={o.onPress} />
    </Box>
  )
}
