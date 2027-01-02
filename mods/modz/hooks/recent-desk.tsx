// "Last request" on the desktop's hub: what the person asked, the files that came of it (a press opens one), and the
// two things they may want next: to see what changed, or to take it back. Drawn only while nothing runs (view.ts).
import type { HubView } from './hub-pane'
import { fileRef } from './kit/file-ref'
import type { PageFileRefs } from './pages/file-refs'
import { hubWords } from './words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

const WATCH_PANES = ['replay', 'files']
const UNDO_PANE = 'checkpoints'

function fileLine(ui: Ui, path: string, refs: PageFileRefs) {
  const peek = refs.peeks[path]

  return fileRef(ui, { path, key: `recent-file-${path}`, cwd: refs.cwd, now: refs.now, isCardless: refs.isCardless, onOpen: () => refs.open(path), ...(refs.editor ? { editor: refs.editor } : {}), ...(peek ? { peek } : {}) })
}

export function recentArea(ui: Ui, view: HubView) {
  const { Box, Button, Text } = ui
  const { recent, files } = view
  if (!recent || view.isEditing) return null
  const words = hubWords().recent
  const has = (pane: string) => view.rows.some(row => row.entry.pane === pane)
  const watch = WATCH_PANES.find(has)
  const hasFiles = recent.files.length > 0

  return (
    <Box key="recent" flexDirection="column" rowGap={1}>
      <Box flexDirection="column">
        <Text key="eyebrow-recent" bold dimColor>{words.title}</Text>
        <Text key="recent-ask" maxLines={3}>{recent.ask}</Text>
      </Box>
      {hasFiles ? (
        <Box key="recent-files" flexDirection="column">
          <Text dimColor>{words.changed(recent.files.length + recent.more)}</Text>
          {files ? recent.files.map(path => fileLine(ui, path, files)) : null}
          {recent.more > 0 ? <Text dimColor>{words.moreFiles(recent.more)}</Text> : null}
        </Box>
      ) : null}
      {hasFiles && (watch !== undefined || has(UNDO_PANE)) ? (
        <Box key="recent-acts" flexDirection="row" flexWrap="wrap" columnGap={1}>
          {watch === undefined ? null : <Button key="recent-watch" label={words.watch} variant="secondary" onPress={() => view.actions.onOpen(watch)} />}
          {has(UNDO_PANE) ? <Button key="recent-undo" label={words.undo} variant="secondary" onPress={() => view.actions.onUndoLast(recent.askedAt)} /> : null}
        </Box>
      ) : null}
    </Box>
  )
}
