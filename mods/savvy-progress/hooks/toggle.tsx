import type { Ui } from './rows'

// A press that opens and folds something. Its label is the same on every draw, open or folded: the desktop replays a
// press it took while the engine slept only on a button whose label has not changed. The state shows beside it, in
// a quiet arrow and an optional note (a count), as text of its own.

export type ToggleOpts = { key: string; label: string; isOpen: boolean; note?: string; onPress: () => void }

export function toggleTree(ui: Ui, o: ToggleOpts) {
  const { Box, Button, Text } = ui
  const state = [o.isOpen ? '▾' : '▸', o.note].filter(Boolean).join(' ')
  return (
    <Box key={`${o.key}-row`} flexDirection="row" alignItems="center" columnGap={1}>
      <Button key={o.key} plain dimColor label={o.label} onPress={o.onPress} />
      <Text dimColor>{state}</Text>
    </Box>
  )
}
