// scan.ts's AWK in plain TypeScript, for a system with no awk (a stock Windows): one transcript's text to the same
// rows, so parseOutput treats both alike. It must stay a line-for-line twin of AWK, its string matching included.
// shortcut: the whole file is read into memory, unlike awk; stream it if the engine's read ever takes a range.

const USAGE = '"usage":{"input_tokens":'
const MODEL = /"model":"([^"]*)","id":"(msg_[A-Za-z0-9]+)"/
const COUNTS = /"usage":\{"input_tokens":(\d+),"cache_creation_input_tokens":(\d+),"cache_read_input_tokens":(\d+),"output_tokens":(\d+)/
const ADVISOR = /\{[^{}]*(\{[^{}]*\})?[^{}]*"type":"advisor_message"[^{}]*\}/g
const ADVISOR_MODEL = /"model":"([^"]*)"/
const CWD = /"cwd":"([^"]*)"/
const CUSTOM_TITLE = /"customTitle":"([^"]*)"/
const AI_TITLE = /"aiTitle":"([^"]*)"/
const STAMP = '"timestamp":"'
const STAMP_LENGTH = 24
const HOUR_LENGTH = 13

type Reply = { model: string; hour: string; counts: [number, number, number, number] }

const grab = (line: string, pattern: RegExp): string => pattern.exec(line)?.[1] ?? ''
const countOf = (text: string, key: string): number => Number(new RegExp(`"${key}":(\\d+)[,}]`).exec(text)?.[1] ?? 0)

function replyOf(line: string, hour: string): { id: string; reply: Reply } | null {
  const at = line.indexOf(USAGE)
  if (at < 0) return null
  const named = MODEL.exec(line)
  const counts = COUNTS.exec(line.slice(at))
  if (named === null || counts === null) return null

  return { id: named[2] ?? '', reply: { model: named[1] ?? '', hour, counts: [Number(counts[1]), Number(counts[2]), Number(counts[3]), Number(counts[4])] } }
}

export function plainRows(path: string, text: string): string {
  if (text === '') return ''
  const replies = new Map<string, Reply>()
  const fact = { cwd: '', title: '', first: '', last: '', tools: 0 }
  for (const line of text.split('\n')) {
    if (fact.cwd === '' && line.includes('"cwd":"')) fact.cwd = grab(line, CWD)
    const stamp = line.indexOf(STAMP)
    const at = stamp >= 0 ? line.slice(stamp + STAMP.length, stamp + STAMP.length + STAMP_LENGTH) : ''
    if (stamp >= 0) {
      if (fact.first === '') fact.first = at
      fact.last = at
    }
    if (line.includes('"type":"custom-title"')) fact.title = grab(line, CUSTOM_TITLE)
    else if (fact.title === '' && line.includes('"type":"ai-title"')) fact.title = grab(line, AI_TITLE)
    if (!line.includes('"type":"assistant"')) continue
    if (line.includes('"type":"tool_use"')) fact.tools += 1
    const found = replyOf(line, at.slice(0, HOUR_LENGTH))
    if (found === null) continue
    replies.set(found.id, found.reply)
    for (const [index, [one]] of [...line.slice(line.indexOf(USAGE)).matchAll(ADVISOR)].entries()) {
      replies.set(`${found.id}#a${index + 1}`, { model: grab(one, ADVISOR_MODEL), hour: found.reply.hour, counts: [countOf(one, 'input_tokens'), countOf(one, 'cache_creation_input_tokens'), countOf(one, 'cache_read_input_tokens'), countOf(one, 'output_tokens')] })
    }
  }

  const rows = [...replies].map(([id, { model, hour, counts }]) => ['R', path, id, model, hour, ...counts].join('\t'))

  return [['F', path, fact.cwd, fact.title, fact.first, fact.last, fact.tools].join('\t'), ...rows].join('\n') + '\n'
}
