// MODZ kit — the page header every pane of the hub shares (DESIGN.md §9): the way back to the hub, and the page's
// own name beside it, as a native side pane heads itself. While the hub runs it keeps
// `{ plugin: 'modz', key: 'isOn' }` true; a pane then draws `HomeButton` first, and its press writes the mod's
// own `{ plugin: '<mod>', key: 'home' }` value (`{ at }`). The hub hears it, comes forward, and opens again if
// it was closed, so the person always has a way back, even with one pane left and no tab to click.
// Import-free on purpose: nine mods carry it as a flat copy (hooks/home.tsx).

// The resolved element table of the surface that draws the pane.
type Table = Record<string, any>

// A chevron and the hub's name: the native back control names the place it leads to. The same in every language,
// and the same on every draw (a woken engine replays a press only on an unchanged label).
export const HOME_LABEL = '‹ modz'

// The button's box, not its text, sits on the column's edge: under the pointer the app lights that box, and a box
// pulled a cell out of the column lit outside every other edge of the pane (owner's screenshot, 2026-11-17).
// The title is a sibling Text, never inside the Button: it wraps under the button in a narrow pane.

export function HomeButton(ui: Table, onPress: () => void, title?: string) {
  const { Box, Button, Text } = ui

  return (
    <Box key="modz-home-row" flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={1}>
      <Button key="modz-home" label={HOME_LABEL} plain dimColor onPress={onPress} />
      {title === undefined || title === '' ? null : <Text key="modz-page-title" weight="semibold">{title}</Text>}
    </Box>
  )
}

// The way back alone, or with the page's name beside it; null while the hub is off.
type Home = (() => void) | null | { onHome: (() => void) | null; title: string }

// The pane's tree with the way back above it; null while the hub is off draws the pane as it is.
export function withHome<T>(ui: Table, tree: T, home: Home) {
  const { onHome, title } = home === null || typeof home === 'function' ? { onHome: home, title: undefined } : home
  if (onHome === null) return tree
  const { Box } = ui

  return (
    <Box flexDirection="column" rowGap={1}>
      {HomeButton(ui, onHome, title)}
      {tree}
    </Box>
  )
}
