import { isReadOnly } from './bash'
import { callsMethod, readableLine } from './kit/powershell-unix'
import { isShellTool } from './kit/shell-tool'
import { turnName } from './kit/turn-name'
import { lang } from './lang'
import { clip } from './pane'
import { words } from './words'

// One turn as the snapshot hooks in register.tsx see it. Armed by each prompt; the first write after it, or the
// request that announces it, takes the snapshot; later writes wait for `pending`. `saved` answers the turn's checkpoint
// ref once it is listed; `files` and `tools` what the turn did after it.

const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
const PROMPT_LABEL_MAX = 100

export const turn = { isArmed: false, label: '', pending: null as Promise<void> | null, number: 0, saved: null as Promise<string | null> | null, files: new Set<string>(), tools: new Set<string>() }

export function armTurn(text: string): void {
  Object.assign(turn, { isArmed: true, label: clip(turnName(text, lang()).split('\n')[0]?.trim() || words().promptFallback, PROMPT_LABEL_MAX), saved: null })
  turn.number += 1
  turn.files.clear()
  turn.tools.clear()
}

// git's own cleaning drops what no name points at yet, a turn's point among it until it is named.
const CLEANS_GIT = /\bgit\b[^\n;|&]*\b(?:gc|prune|repack|maintenance)\b/

/** What a write waits for: all an undo needs in git's store; before git cleans that store, the point's name too. */
export async function untilSafe(e: object): Promise<void> {
  const isCleaning = CLEANS_GIT.test(String((e as { command?: unknown }).command ?? ''))
  await (isCleaning ? turn.saved : turn.pending)
}

/** A tool that writes a file whatever it is given. */
export const isFileTool = (tool: string): boolean => WRITE_TOOLS.has(tool)

// A file tool, or a shell command that may write (sed -i, rm, codegen): either can change what an undo brings back.
// A file tool's path joins the turn's files.
export function isWrite(e: object): boolean {
  const call = e as { tool?: unknown; command?: unknown; file_path?: unknown; notebook_path?: unknown }
  const path = call.file_path ?? call.notebook_path
  if (isFileTool(String(call.tool))) {
    if (typeof path === 'string') turn.files.add(path)

    return true
  }

  const command = String(call.command ?? '')

  return isShellTool(call.tool) && (callsMethod(call.tool, command) || !isReadOnly(readableLine(call.tool, command)))
}
