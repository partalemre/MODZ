// The tool calls a reply's line holds, read by their place in the text as AWK (scan.ts) reads them.

export type Use = { id: string; name: string; file?: string }

const USE = /"type":"tool_use","id":"(toolu_[A-Za-z0-9_-]+)","name":"([^"]+)"/g
const FILE = /"file_path":"([^"]+)"/
// A call names its file first; one further on is another call's.
const FILE_WITHIN = 59

export const hasUse = (line: string): boolean => line.includes('"type":"tool_use"')

/** Each call in the line, with the file it names. */
export function usesOf(line: string): Use[] {
  return [...line.matchAll(USE)].map(match => {
    const rest = line.slice(match.index + match[0].length)
    const file = FILE.exec(rest)

    return { id: match[1] ?? '', name: match[2] ?? '', ...(file !== null && file.index < FILE_WITHIN ? { file: file[1] } : {}) }
  })
}
