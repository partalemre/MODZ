// MODZ kit — one word of a bash line that is written for reading (powershell-unix.ts, cmd-unix.ts), never for running.

/** `text` in quotes that every guard's reader takes off again, its backslashes as slashes unless `isKept`. */
export function bashWord(text: string, isKept = false): string {
  const own = isKept ? text : text.replace(/\\/g, '/')
  if (/^[\w./:=@%+-]+$/.test(own)) return own
  if (!own.includes("'")) return `'${own}'`

  // Double quotes hold an apostrophe, but there `$`, a backtick or a quote would be read as code: such a text is a
  // message, never a path (Windows allows no `"` in a name), so its apostrophe may change shape.
  return /[$`"\\]/.test(own) ? `'${own.replace(/'/g, '’')}'` : `"${own}"`
}
