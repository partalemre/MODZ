import { isReadOnly } from './bash'
import { callsMethod, readableLine } from './kit/powershell-unix'
import { isShellTool } from './kit/shell-tool'
import { turnName } from './kit/turn-name'
import { lang } from './lang'
import { clip } from './pane'
import { words } from './words'

// One turn as the snapshot hooks in register.tsx see it. Armed by each prompt; the first write after it takes
// the snapshot, later writes wait for `pending`. `saved` answers the turn's checkpoint ref once it is listed; `files` and `tools` what
// the turn did after it.

const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
const PROMPT_LABEL_MAX = 100

export const turn = { isArmed: false, label: '', pending: null as Promise<void> | null, number: 0, saved: null as Promise<string | null> | null, files: new Set<string>(), tools: new Set<string>() }

export function armTurn(text: string): void {
  Object.assign(turn, { isArmed: true, label: clip(turnName(text, lang()).split('\n')[0]?.trim() || words().promptFallback, PROMPT_LABEL_MAX), saved: null })
  turn.number += 1
  turn.files.clear()
  turn.tools.clear()
}

// A file tool, or a shell command that may write (sed -i, rm, codegen): either can change what an undo brings back.
// A file tool's path joins the turn's files.
export function isWrite(e: object): boolean {
  const call = e as { tool?: unknown; command?: unknown; file_path?: unknown; notebook_path?: unknown }
  const path = call.file_path ?? call.notebook_path
  if (WRITE_TOOLS.has(String(call.tool))) {
    if (typeof path === 'string') turn.files.add(path)

    return true
  }

  const command = String(call.command ?? '')

  return isShellTool(call.tool) && (callsMethod(call.tool, command) || !isReadOnly(readableLine(call.tool, command)))
}
