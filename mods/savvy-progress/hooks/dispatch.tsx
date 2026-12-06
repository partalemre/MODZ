import type { AgentType, Draft } from '../types'
import { chosenOf, describe, sourceWord } from './agent-types'
import { t } from './i18n'
import type { Ui } from './rows'
import { sectionHead } from './sections'
import type { Layout, PaneHandlers } from './sections'

// "Yeni görev": pick an agent type, describe the task, start it. This file draws the form, with no state ref, as the
// MODZ hub draws it too; the catalogue's live source is in offer.ts, the start (`$.agent.spawn`) in pane.tsx and the
// agent files are read in register.tsx, since the engine follows `$` only into functions of the hook's own file.

export type DraftView = { draft: Draft | undefined; types: AgentType[]; layout: Layout }

const draftHead = (ui: Ui) => sectionHead(ui, t().newTask)

/** The form: a type picker with what the type does, the task field, a refusal if one came, "Vazgeç". */
export function draftTree(ui: Ui, view: DraftView, on: PaneHandlers) {
  const { Box, Button, Input, Select, Text } = ui
  const s = t()
  const chosen = chosenOf(view.types, view.draft)
  const frame = view.layout.isDesktop ? { borderStyle: 'round', paddingX: 2, paddingY: 1 } : {}
  return (
    <Box key="draft" flexDirection="column" rowGap={1} {...frame}>
      {draftHead(ui)}
      {!chosen && <Text dimColor>{s.noTypes}</Text>}
      {chosen && Select && <Select key="dispatch-type" label={s.agentLabel} options={view.types.map(type => ({ value: type.name, label: type.name }))} value={chosen.name} onSelect={on.onPickType} />}
      {chosen && <Text dimColor wrap="truncate-end">{`${sourceWord(chosen.source)} · ${describe(chosen)}`}</Text>}
      {chosen && Input && <Input key="dispatch-task" label={s.taskLabel} placeholder={s.taskHint} value="" submitLabel={s.start} autoFocus onSubmit={on.onStartTask} />}
      {view.draft?.notice && <Text color="warning">{view.draft.notice}</Text>}
      <Box flexDirection="row"><Button key="dispatch-cancel" plain dimColor label={s.cancel} onPress={on.onCancelTask} /></Box>
    </Box>
  )
}
