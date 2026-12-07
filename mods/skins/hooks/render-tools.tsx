import type { RenderElement } from 'claude-code'

import { groupRow, leadOf, toolRow } from './row-tool'
import { pinned } from './pin'
import { clippedOutput, metaOf, resultCard } from './tool-result'
import { kindOf, summarize } from './tools'
import { DEFAULT_COLUMNS } from './view'
import type { Drawing } from './view'
import { saidBeneath, withBeneath } from './beneath'

export async function toolUseView({ view, e, pass }: Drawing<'ToolUse'>): Promise<RenderElement> {
  const kind = kindOf(e.props.tool)
  const active = await view.active()

  if (kind === null || active === null) {
    return pass(e)
  }

  const ms = await view.duration()
  const cwd = await view.cwd()
  const target = summarize(e.props.tool, e.props.input, cwd)

  // The session's folder rides with the look: a file inside it is left to the app to open in Claude (kit/file-side.ts).
  const look = { ...view.look(active), cwd }
  const beneath = await pass(e)
  const line = { call: e.props, kind, target, meta: metaOf(e.props, ms) }

  // Only the desktop row says the sentence; the terminal row shows the command, and the line under it the agent's words.
  if (look.svg === undefined) return withBeneath(look, toolRow(look, line), beneath)
  const said = saidBeneath(beneath, leadOf(e.props))
  const row = toolRow(look, { ...line, linked: said.linked })

  return withBeneath(look, said.icon === undefined ? row : withIcon(row, said.icon), said.beneath, said.card)
}

type Node = { type?: unknown; props?: Record<string, unknown>; children?: unknown[] }

// The row's first picture swapped for modz's step icon, when the line that carried it was taken into the row: the
// sentence is said once, and its icon keeps the step's colour (and its motion while the call runs).
export function withIcon(row: RenderElement, icon: RenderElement): RenderElement {
  let isSwapped = false
  const swap = (node: unknown): unknown => {
    const el = node as Node
    if (isSwapped || typeof el !== 'object' || el === null) return node
    if (el.type === 'Svg') {
      isSwapped = true

      return { ...el, props: { ...el.props, ...(icon as Node).props } }
    }

    return el.children === undefined ? node : { ...el, children: el.children.map(swap) }
  }

  return swap(row) as RenderElement
}

export async function toolGroupView({ view, e, pass }: Drawing<'ToolGroup'>): Promise<RenderElement> {
  const active = await view.active()

  if (active === null || e.props.isExpanded) {
    return pass(e)
  }

  const look = view.look(active)

  // The desktop keeps its own fold line whatever a mod draws ("Ran 4 commands, read 2 files"), so the counts would
  // stand under it as a second telling of the same run (owner, 2026-12-05: the conversation read as cluttered).
  if (look.svg !== undefined) {
    return pass(e)
  }

  return withBeneath(look, groupRow(look, e.props.calls), await pass(e))
}

export async function toolResultView({ view, e, pass }: Drawing<'ToolResult'>): Promise<RenderElement> {
  const active = await view.active()
  const look = active === null ? undefined : view.look(active, true)

  // The desktop gets cards: a diff for an edit, a terminal for a shell command.
  if (look?.svg !== undefined) {
    const card = await resultCard(look, look.svg, { props: e.props, columns: e.viewport?.columns ?? DEFAULT_COLUMNS, cwd: view.cwd })

    if (card !== null) {
      return withBeneath(look, pinned(e, card), await pass(e))
    }
  }

  const output = clippedOutput(e.props, active?.prefs.clipOutput === true)

  return output === undefined ? pass(e) : pass({ ...e, props: { ...e.props, output } })
}
