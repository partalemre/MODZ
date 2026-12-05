// The MODZ panel button in the prompt footer (DESIGN.md §9). On the desktop the dim mode labels at the right of the
// footer gain a "modz panel" button (its label one per language, never the panel's state): a press puts the hub in
// the panel or brings it back on stage, and never takes it away (the app's own ✕ closes it). It opens without
// asking for the keyboard, so the composer keeps it. The engine's labels stay, in its order and joint.
import type { UiPane } from 'claude-code'

import { HOLD_PANE, MODS_PANE, SIDE_PANES } from './hub'
import { HUB_PANE } from './kit/stage'
import { hubWords } from './words'

type Ui = Record<string, any>

export const PANEL_KEY = 'modz-panel'
// The engine's own joint between footer labels.
const JOINT = ' & '
const HUB_PANES = new Set<string>([HUB_PANE, MODS_PANE, HOLD_PANE, ...SIDE_PANES])

export type FooterView = { modes: readonly string[]; onPress: () => void }

export function footerTree(ui: Ui, view: FooterView) {
  const { Box, Text, Button } = ui
  const labels = view.modes.length > 0 ? [<Text dimColor>{view.modes.join(JOINT)}</Text>] : []

  return (
    <Box flexDirection="row" alignItems="center" gap={1}>
      {...labels}
      <Button key={PANEL_KEY} label={hubWords().panel} plain dimColor onPress={view.onPress} />
    </Box>
  )
}

// The session strip (savvy-progress) draws its own "modz panel" button on the desktop: two controls with the same
// words would ask which to use, so the footer keeps its own only where that mod is not loaded. A failed list
// reads as not loaded, so the panel always keeps one way in.
const STRIP_MOD = 'savvy-progress'

export const hasStripPanel = (commands: readonly { plugin?: string }[]): boolean => commands.some(c => c.plugin?.split('@')[0] === STRIP_MOD)

// Whether one of the hub's own panes is the one the panel shows now, from `$.ui.panes()`.
export const isHubShown = (panes: readonly UiPane[]): boolean => panes.some(pane => pane.isShown && HUB_PANES.has(pane.id))
