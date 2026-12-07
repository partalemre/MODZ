import type { Ui } from './facts'
import type { PaneModel } from './pane-svg'
import { words } from './words'
import type { Peek } from './kit/file-peek'

// `onFinish` ends the last step: the live replay closes, a turn read back returns to its session's turns.
// `files`: the edit's file as a name that opens by the owner's rule and previews on hover (kit/file-ref.tsx).
export type StepFiles = { peeks: Record<string, Peek>; isCardless: boolean; now: number; cwd: string; editor?: string; open: (path: string) => void }
export type PaneHandlers = { onPrev: () => void; onNext: () => void; onFinish: () => void; onTurns: () => void; onSessions: () => void; onClose: () => void; files?: StepFiles }

export function buttons(ui: Ui, model: PaneModel, on: PaneHandlers) {
  const { Box, Button } = ui
  const isFirst = model.index === 0
  const isLast = model.index >= model.steps.length - 1
  const w = words()

  return (
    <Box key="rt-buttons" flexDirection="row" columnGap={2} alignItems="center">
      <Button key="rt-prev" variant="secondary" hotkey="p" label={w.prev} dimColor={isFirst} onPress={on.onPrev} />
      {/* Two keys, each with its own label: a press replayed on a woken engine lands only on the same key and label. */}
      {isLast ? (
        <Button key="rt-finish" variant="primary" hotkey="n" label={w.finish} autoFocus onPress={on.onFinish} />
      ) : (
        <Button key="rt-next" variant="primary" hotkey="n" label={w.next} autoFocus onPress={on.onNext} />
      )}
      <Button key="rt-turns" variant="secondary" hotkey="t" label={w.turns} onPress={on.onTurns} />
      <Box flexGrow={1} />
      <Button key="rt-close" plain dimColor hotkey="c" label={w.close} onPress={on.onClose} />
    </Box>
  )
}
