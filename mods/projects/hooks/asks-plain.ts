import { bytesOf } from './asks-slices'
import { LIST_TOOL_NAMES } from './leftoff'

// ASKS_AWK (asks-awk.ts) line for line in TypeScript: the rows a machine with no awk (a stock Windows) reads instead,
// slower, a slice of the file at a time. Keep the two in step; tests run this one on
// real JSONL lines, and a real-data check compares both.

const TAB = '\t'
const STAMP = '"timestamp":"'
const STAMP_CHARS = 24
const USAGE = '"usage":{"input_tokens":'
const HEAD = /"model":"([^"]*)","id":"(msg_[A-Za-z0-9]+)"/
const COUNTS = /^"usage":\{"input_tokens":(\d+),"cache_creation_input_tokens":(\d+),"cache_read_input_tokens":(\d+),"output_tokens":(\d+)/
const WRITE_1H = /"ephemeral_1h_input_tokens":(\d+)[,}]/
const STOP = /"stop_reason":"([a-z_]*)"/
const ADVISOR = /\{[^{}]*(\{[^{}]*\})?[^{}]*"type":"advisor_message"[^{}]*\}/g
const ADVISOR_MODEL = /"model":"([^"]*)"/
const IMAGE_DATA = /"data":"[^"]*"/g
const LIST_NAMES = LIST_TOOL_NAMES.map(name => `"name":"${name}"`)
const JOB_WORDS = ['codex', 'agy', 'agentapi']
const isJobLine = (line: string): boolean => line.includes('"name":"Bash"') && JOB_WORDS.some(word => line.includes(word))

const countOf = (text: string, key: string): string => new RegExp(`"${key}":(\\d+)[,}]`).exec(text)?.[1] ?? '0'

// The answer's own row, then one per call it made to an advisor model (see ASKS_AWK).
function usageRows(line: string, at: string): string[] {
  const start = line.indexOf(USAGE)
  const head = HEAD.exec(line)
  if (start < 0 || head === null) return []
  const rest = line.slice(start)
  const counts = COUNTS.exec(rest)
  if (counts === null) return []
  const [, input, write, read, output] = counts
  const stop = STOP.exec(line)?.[1] ?? ''
  const own = ['T', at, head[2], head[1], input, write, read, output, WRITE_1H.exec(rest)?.[1] ?? '0', stop].join(TAB)
  const advisors = [...rest.matchAll(ADVISOR)].map(([one], index) =>
    ['T', at, `${head[2]}#a${index + 1}`, ADVISOR_MODEL.exec(one)?.[1] ?? '', countOf(one, 'input_tokens'), countOf(one, 'cache_creation_input_tokens'), countOf(one, 'cache_read_input_tokens'), countOf(one, 'output_tokens'), countOf(one, 'ephemeral_1h_input_tokens'), stop].join(TAB))

  return [own, ...advisors]
}

function userRow(line: string, spec: { isAgent: boolean; at: string; hasStamp: boolean }): string | null {
  const isOpen = line.includes('"type":"user"') && !line.includes('"type":"tool_result"')
  if (spec.isAgent && isOpen && spec.hasStamp) return `O${TAB}${spec.at}`
  if (!spec.isAgent && isOpen) return `U${TAB}${line.replace(IMAGE_DATA, '"data":""')}`

  return !spec.isAgent && spec.hasStamp ? `S${TAB}${spec.at}` : null
}

function assistantRows(line: string, spec: { isAgent: boolean; at: string; hasStamp: boolean }): string[] {
  const rows: string[] = usageRows(line, spec.at)
  const isCall = line.includes('"type":"tool_use"')
  if (!isCall && !line.includes('{"type":"text"')) return !spec.isAgent && spec.hasStamp ? [...rows, `S${TAB}${spec.at}`] : rows
  if (!spec.isAgent) rows.push(`A${TAB}${line}`)
  else if (isCall && (LIST_NAMES.some(name => line.includes(name)) || isJobLine(line))) rows.push(`A${TAB}${line}`)
  else if (isCall) rows.push(`K${TAB}${spec.at}`)

  return rows
}

/** One transcript's rows (or a run of its whole lines'), as ASKS_AWK prints them for it. */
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
  // awk counts a line break after every line, a last one without it too.
  rows.push(['E', first, last, bytesOf(text) + (text === '' || text.endsWith('\n') ? 0 : 1)].join(TAB))

  return `${rows.join('\n')}\n`
}
