import { LIST_TOOL_NAMES } from './leftoff'

// ASKS_AWK (asks-awk.ts) line for line in TypeScript: the rows a machine with no awk (a stock Windows) reads instead,
// slower and only for files the engine will read whole (under 4 MiB). Keep the two in step; tests run this one on
// real JSONL lines, and a real-data check compares both.

const TAB = '\t'
const STAMP = '"timestamp":"'
const STAMP_CHARS = 24
const USAGE = '"usage":{"input_tokens":'
const HEAD = /"model":"([^"]*)","id":"(msg_[A-Za-z0-9]+)"/
const COUNTS = /^"usage":\{"input_tokens":(\d+),"cache_creation_input_tokens":(\d+),"cache_read_input_tokens":(\d+),"output_tokens":(\d+)/
const WRITE_1H = /"ephemeral_1h_input_tokens":(\d+)[,}]/
const STOP = /"stop_reason":"([a-z_]*)"/
const IMAGE_DATA = /"data":"[^"]*"/g
const LIST_NAMES = LIST_TOOL_NAMES.map(name => `"name":"${name}"`)
const JOB_WORDS = ['codex', 'agy', 'agentapi']
const isJobLine = (line: string): boolean => line.includes('"name":"Bash"') && JOB_WORDS.some(word => line.includes(word))

function usageRow(line: string, at: string): string | null {
  const start = line.indexOf(USAGE)
  const head = HEAD.exec(line)
  if (start < 0 || head === null) return null
  const rest = line.slice(start)
  const counts = COUNTS.exec(rest)
  if (counts === null) return null
  const [, input, write, read, output] = counts

  return ['T', at, head[2], head[1], input, write, read, output, WRITE_1H.exec(rest)?.[1] ?? '0', STOP.exec(line)?.[1] ?? ''].join(TAB)
}

function userRow(line: string, spec: { isAgent: boolean; at: string; hasStamp: boolean }): string | null {
  const isOpen = line.includes('"type":"user"') && !line.includes('"type":"tool_result"')
  if (spec.isAgent && isOpen && spec.hasStamp) return `O${TAB}${spec.at}`
  if (!spec.isAgent && isOpen) return `U${TAB}${line.replace(IMAGE_DATA, '"data":""')}`

  return !spec.isAgent && spec.hasStamp ? `S${TAB}${spec.at}` : null
}

function assistantRows(line: string, spec: { isAgent: boolean; at: string; hasStamp: boolean }): string[] {
  const rows: string[] = []
  const usage = usageRow(line, spec.at)
  if (usage !== null) rows.push(usage)
  const isCall = line.includes('"type":"tool_use"')
  if (!isCall && !line.includes('{"type":"text"')) return !spec.isAgent && spec.hasStamp ? [...rows, `S${TAB}${spec.at}`] : rows
  if (!spec.isAgent) rows.push(`A${TAB}${line}`)
  else if (isCall && (LIST_NAMES.some(name => line.includes(name)) || isJobLine(line))) rows.push(`A${TAB}${line}`)
  else if (isCall) rows.push(`K${TAB}${spec.at}`)

  return rows
}

/** One transcript's rows, as ASKS_AWK prints them for it. */
export function plainRows(path: string, text: string): string {
  const isAgent = path.includes('/subagents/')
  const rows = [`F${TAB}${path}`]
  let first = ''
  let last = ''
  for (const line of text.split('\n')) {
    if (line === '') continue
    const stamp = line.indexOf(STAMP)
    const at = stamp >= 0 ? line.slice(stamp + STAMP.length, stamp + STAMP.length + STAMP_CHARS) : ''
    if (stamp >= 0) { first ||= at; last = at }
    if (!isAgent && line.includes('"isSidechain":true')) continue
    const spec = { isAgent, at, hasStamp: stamp >= 0 }
    if (line.includes('"type":"assistant"')) rows.push(...assistantRows(line, spec))
    else {
      const row = userRow(line, spec)
      if (row !== null) rows.push(row)
    }
  }
  rows.push(['E', first, last].join(TAB))

  return `${rows.join('\n')}\n`
}
