import { hasUse, usesOf } from './scan-uses'

// AWK (scan.ts) rule for rule in TypeScript, for a machine with no awk (a stock Windows): it prints the same rows,
// slower. Keep the two in step; the tests run both on the same lines.

export type YearSpec = { year: number; bounds: readonly string[] }

type Counts = Map<string, number>
type Agent = { month?: string; model?: string; type: string; tokens: number; tools: number; description: string }

const TAB = '\t'
const HOUR_CHARS = 13
const MONTH_DIGITS = 2
const WORKTREE = /(?:\/|\\\\)\.claude(?:\/|\\\\)worktrees(?:\/|\\\\).*/
const META = /\.meta\.json$/
const RIGHT = ['absolutely right', 'You\'re right', 'aklısın']
const STOP = ['"text":"[Request interrupted by user', '"content":"[Request interrupted by user']
const NOT_TYPED = ['"toolUseResult"', '"tool_result"', '"promptSource":"system"']
const TEXT_REPLY = '"content":[{"type":"text","text":"'
const ORIGIN = '"origin":{"kind":"'
const EDITS = new Set(['Edit', 'Write', 'MultiEdit'])

const add = (counts: Counts, key: string, by = 1): void => void counts.set(key, (counts.get(key) ?? 0) + by)
const textOf = (line: string, key: string): string => new RegExp(`"${key}":"([^"]*)"`).exec(line)?.[1] ?? ''
const numberOf = (line: string, key: string): number => Number(new RegExp(`"${key}":([0-9.]+)`).exec(line)?.[1] ?? 0)
const hasAny = (line: string, marks: readonly string[]): boolean => marks.some(mark => line.includes(mark))

/** A year's figures, one transcript line at a time; `rows()` is what AWK prints at its end. */
export class YearCount {
  private readonly tables: Record<'P' | 'R' | 'T' | 'O' | 'C' | 'S' | 'F' | 'M', Counts> = { P: new Map(), R: new Map(), T: new Map(), O: new Map(), C: new Map(), S: new Map(), F: new Map(), M: new Map() }
  private readonly agents = new Map<string, Agent>()
  private readonly costs = new Map<string, { cost: number; added: number; path: string }>()
  private readonly active = new Set<string>()
  private readonly seen = new Set<string>()
  private readonly praised = new Set<string>()
  private stops = 0
  private tokens = 0

  constructor(private readonly spec: YearSpec) {}

  /** One line of the file at `path`. */
  line(path: string, text: string): void {
    if (META.test(path)) this.meta(path, text)
    else if (text.includes('"type":"cost-state"')) this.cost(path, text)
    else if (text.includes('"type":"user"')) this.prompt(path, text)
    else if (text.includes('"type":"assistant"')) this.reply(path, text)
  }

  private isNew(id: string): boolean {
    const isFirst = !this.seen.has(id)
    this.seen.add(id)

    return isFirst
  }

  // The hour a line was written, or null outside the year.
  private hourIn(text: string): string | null {
    const hour = textOf(text, 'timestamp').slice(0, HOUR_CHARS)
    const { bounds } = this.spec

    return hour >= (bounds[0] ?? '') && hour < (bounds.at(-1) ?? '') ? hour : null
  }

  private monthOf(hour: string): string {
    const month = Math.max(1, this.spec.bounds.slice(0, -1).filter(start => hour >= start).length)

    return `${this.spec.year}-${String(month).padStart(MONTH_DIGITS, '0')}`
  }

  private agent(path: string): Agent {
    const known = this.agents.get(path) ?? { type: '', tokens: 0, tools: 0, description: '' }
    this.agents.set(path, known)

    return known
  }

  private meta(path: string, text: string): void {
    const description = /"description":"((?:[^"\\]|\\.)*)"/.exec(text)?.[1] ?? ''
    Object.assign(this.agent(path.replace(META, '.jsonl')), { type: textOf(text, 'agentType'), description })
  }

  // The same session is saved again as it goes on, each time with a larger total.
  private cost(path: string, text: string): void {
    const start = /"startTime":(\d+)/.exec(text)?.[1] ?? path
    const known = this.costs.get(start)
    this.costs.set(start, { cost: Math.max(known?.cost ?? 0, numberOf(text, 'totalCostUSD')), added: Math.max(known?.added ?? 0, numberOf(text, 'totalLinesAdded')), path })
  }

  private prompt(path: string, text: string): void {
    const hour = this.hourIn(text)
    if (hour === null) return
    if (isAgentFile(path)) return void (this.agent(path).month ??= this.monthOf(hour))
    if (hasAny(text, ['"isSidechain":true', '"isMeta":true'])) return
    const id = textOf(text, 'uuid')
    if (id !== '' && !this.isNew(id)) return
    if (hasAny(text, STOP)) return void (this.stops += 1)
    if (hasAny(text, NOT_TYPED) || (text.includes(ORIGIN) && !text.includes(`${ORIGIN}human"`))) return
    add(this.tables.P, hour)
    add(this.tables.S, path)
    const place = textOf(text, 'cwd').replace(WORKTREE, '')
    if (place === '') return
    add(this.tables.C, place)
    add(this.tables.M, `${this.monthOf(hour)}${TAB}${place}`)
  }

  private reply(path: string, text: string): void {
    const hour = this.hourIn(text)
    if (hour === null) return
    this.active.add(path)
    const id = /"id":"(msg_[A-Za-z0-9]+)"/.exec(text)?.[1] ?? ''
    if (id !== '' && this.isNew(id)) this.answer(path, { hour, text })
    if (!isAgentFile(path) && text.includes(TEXT_REPLY) && hasAny(text, RIGHT)) this.praised.add(id)
    if (hasUse(text)) this.uses(path, text)
  }

  private answer(path: string, at: { hour: string; text: string }): void {
    add(this.tables.R, at.hour)
    const model = /"model":"(claude-[^"]*)"/.exec(at.text)?.[1]
    const tokens = numberOf(at.text, 'output_tokens')
    this.tokens += tokens
    if (model !== undefined) add(this.tables.O, model)
    if (!isAgentFile(path)) return
    const agent = this.agent(path)
    agent.tokens += tokens
    agent.model ??= model
  }

  private uses(path: string, text: string): void {
    for (const use of usesOf(text)) {
      if (!this.isNew(use.id)) continue
      add(this.tables.T, use.name)
      if (isAgentFile(path)) this.agent(path).tools += 1
      if (EDITS.has(use.name) && use.file !== undefined) add(this.tables.F, use.file)
    }
  }

  /** The totals, in the rows `parseOutput` reads. */
  rows(): string {
    const spent = [...this.costs.values()].filter(one => this.active.has(one.path))
    const sum = (pick: (one: { cost: number; added: number }) => number): number => spent.reduce((total, one) => total + pick(one), 0)
    const { S, F, ...tables } = this.tables

    return [
      ['X', this.stops, this.praised.size, sum(one => one.cost), sum(one => one.added), this.tokens].join(TAB),
      ...agentRows([...this.agents.values()].filter(agent => agent.month !== undefined)),
      ...Object.entries(tables).flatMap(([kind, counts]) => [...counts].map(([key, count]) => [kind, key, count].join(TAB))),
      ...[...S.values()].map(count => `S${TAB}${count}`),
      ...[...F].filter(([, count]) => count > 1).map(([file, count]) => ['F', file, count].join(TAB)),
    ].join('\n')
  }
}

const isAgentFile = (path: string): boolean => path.includes('/subagents/')

// The hardest run, each kind of helper with the model it used most, and how many of each ran in a month.
function agentRows(agents: readonly Agent[]): string[] {
  const best = agents.reduce<Agent | null>((top, agent) => (top === null || agent.tools > top.tools ? agent : top), null)
  if (best === null) return []
  const nameOf = (agent: Agent): string => agent.type || 'agent'
  const months: Counts = new Map()
  for (const agent of agents) add(months, `${agent.month}${TAB}${nameOf(agent)}`)
  const totals = [...new Set(agents.map(nameOf))].map(type => {
    const runs = agents.filter(agent => nameOf(agent) === type)
    const total = (pick: (agent: Agent) => number): number => runs.reduce((sum, agent) => sum + pick(agent), 0)

    return ['G', type, runs.length, total(a => a.tools), total(a => a.tokens), topModel(runs)].join(TAB)
  })

  return [
    ['B', nameOf(best), best.tools, best.tokens, best.description, best.model ?? ''].join(TAB),
    ...totals,
    ...[...months].map(([key, count]) => ['N', key, count].join(TAB)),
  ]
}

function topModel(runs: readonly Agent[]): string {
  const models: Counts = new Map()
  for (const { model } of runs) if (model !== undefined) add(models, model)

  return [...models].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))[0]?.[0] ?? ''
}

// One read takes at most 4 MiB, so a long transcript comes in pieces.
const PIECE_BYTES = 4 * 1024 * 1024

export type ReadPiece = (path: string, range: { offset: number; length: number }) => Promise<string>

/** The year's rows read with the engine's own file reads. A file that went away since it was listed is left out. */
export async function countYear(read: ReadPiece, files: readonly { path: string; size: number }[], spec: YearSpec): Promise<string> {
  const year = new YearCount(spec)
  for (const { path, size } of files) {
    let rest = ''
    for (let offset = 0; offset < size; offset += PIECE_BYTES) {
      const piece = await read(path, { offset, length: Math.min(PIECE_BYTES, size - offset) }).catch(() => null)
      if (piece === null) break
      const lines = `${rest}${piece}`.split('\n')
      rest = lines.pop() ?? ''
      for (const line of lines) year.line(path, line)
    }
    if (rest !== '') year.line(path, rest)
  }

  return year.rows()
}
