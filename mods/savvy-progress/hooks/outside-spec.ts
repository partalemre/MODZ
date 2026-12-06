import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { AgentRun, Outside } from '../types'
import { patchRun } from './agents'
import { writeAgents } from './crew-view'

// Which model and thinking level an outside worker runs on, for the facts its command leaves out. Codex: the profile
// file `-p <name>` names (`<codex home>/<name>.config.toml`), then the default `config.toml`. Antigravity's `agy is`:
// the `--model=` its wrapper script pins. Read once per run, when the command opens, never on a draw. These files may
// hold keys and tokens: only two top-level keys are ever taken, as plain names, and nothing else is kept or shown.

const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])

type Facts = { model?: string; effort?: string; title?: string }
type Engine = Pick<EngineInterface, 'env' | 'fs'>

// A plain name: a model id or a thinking level. Anything else in its place is not shown.
const NAME = /^[\w.:-]{1,64}$/
const KEY = /^\s*(model|model_reasoning_effort)\s*=\s*(?:"([^"\n]*)"|'([^'\n]*)')\s*(?:#.*)?$/
const TABLE = /^\s*\[/
const PINNED = /--model=["']?([\w.:-]{1,64})/
// What the wrapper adds after the title it is given (`--title="$2 (Claude verdi)"`).
const TITLE_TAIL = /--title="\$2([^"$`\\\n]{0,40})"/
const PROFILE = /^[\w.-]{1,64}$/
// A profile's facts stay known for a few minutes: a second courier on the same profile reads no file again.
const KEEP_MS = 5 * 60_000

/** `model` and `model_reasoning_effort` above the file's first table; every other line is passed over unread. */
export function topKeys(text: string): Pick<Facts, 'model' | 'effort'> {
  const facts: Pick<Facts, 'model' | 'effort'> = {}
  for (const line of text.split('\n')) {
    if (TABLE.test(line)) break
    const m = KEY.exec(line)
    const value = m?.[2] ?? m?.[3]
    if (!m || value === undefined || !NAME.test(value)) continue
    if (m[1] === 'model') facts.model ??= value
    else facts.effort ??= value
  }
  return facts
}

function scriptFacts(text: string): Facts {
  const model = PINNED.exec(text)?.[1]
  const tail = TITLE_TAIL.exec(text)?.[1]
  return { ...(model ? { model } : {}), ...(tail ? { title: tail } : {}) }
}

// Parsed facts by path and when they were read: never a file's text.
const kept = new Map<string, { at: number; facts: Facts }>()

async function factsAt($: Engine, path: string, at: number, parse: (text: string) => Facts): Promise<Facts> {
  const hit = kept.get(path)
  if (hit && at - hit.at < KEEP_MS) return hit.facts
  const facts = await $.fs.read(path).then(text => parse(String(text)), () => ({}))
  kept.set(path, { at, facts })
  return facts
}

const homeOf = async ($: Engine): Promise<string | undefined> => (await $.env.get('HOME')) || undefined

async function codexFacts($: Engine, profile: string | undefined, at: number): Promise<Facts> {
  const home = (await $.env.get('CODEX_HOME')) || ((await homeOf($)) && `${await homeOf($)}/.codex`)
  if (!home) return {}
  const own = profile && PROFILE.test(profile) ? await factsAt($, `${home}/${profile}.config.toml`, at, topKeys) : {}
  const base = await factsAt($, `${home}/config.toml`, at, topKeys)
  return { model: own.model ?? base.model, effort: own.effort ?? base.effort }
}

async function agyFacts($: Engine, script: string, at: number): Promise<Facts> {
  const home = await homeOf($)
  const path = script.startsWith('~/') ? (home ? `${home}${script.slice(1)}` : '') : script
  return path.startsWith('/') ? factsAt($, path, at, scriptFacts) : {}
}

const defined = (facts: Facts): Facts => Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== undefined))

/** The worker's model, thinking level and title: what the command said, the rest from its files; absent if unknown. */
export async function configOf($: Engine, o: Outside, at: number): Promise<Facts> {
  const from = o.configFrom
  const read = from?.script ? await agyFacts($, from.script, at) : from ? await codexFacts($, from.profile, at) : {}
  const title = o.title !== undefined && read.title ? `${o.title}${read.title}` : o.title

  return defined({ model: o.model ?? read.model, effort: o.effort ?? read.effort, title })
}

/** A courier's command just opened: fill in what it left out, once per run. A failure only leaves the facts absent. */
export async function settleOutside($: EngineInterface, agentId: string): Promise<void> {
  try {
    const o = ((await read($, agents)) as AgentRun[]).find(a => a.agentId === agentId)?.outside
    if (!o?.configFrom || o.isConfigRead) return
    const facts = await configOf($, o, await $.clock.now())
    await writeAgents($, list => patchRun(list, agentId, a => (a.outside ? { ...a, outside: { ...a.outside, ...facts, isConfigRead: true } } : a)))
  } catch (error) {
    $.ui.log(`savvy-progress: outside worker's model not read (${String(error)})`, { to: 'debug' })
  }
}
