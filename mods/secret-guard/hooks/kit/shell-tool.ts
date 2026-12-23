// MODZ kit — the tools that run a shell command. Claude Code runs one through Bash, and on Windows also through
// PowerShell: a mod that watches commands watches both. Pure text.

/** Matches either tool's name, for a hook that takes them by name. */
export const SHELL_TOOL = /^(?:Bash|PowerShell)$/

/** Whether `tool` runs its `command` in a shell. */
export const isShellTool = (tool: unknown): boolean => typeof tool === 'string' && SHELL_TOOL.test(tool)
