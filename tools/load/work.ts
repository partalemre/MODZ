// One chat at work, for the stand-in engine (engine.ts): the person asks, Claude reads, edits and runs commands, then
// answers. What is timed is how long the mods hold each step back, which the person waits for.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { Engine } from './engine'

type Any = any
const MODEL = 'claude-opus-5-6'
const USAGE = { input_tokens: 10, output_tokens: 300, cache_read_input_tokens: 40_000, cache_creation_input_tokens: 800 }
const TOOL_MS = 2_000
const PERSON_MS = 90_000
// How long Claude writes a file's new text out after it named the tool: real ms, as what is started meanwhile runs in
// them. An assumption on the short side (a few lines).
const WRITING_MS = 1_000
const FILE_TOOLS = ['Edit', 'Write']

export type Held = { what: string; before: number[]; after: number[]; programs: string[] }

// None of these needs the person's yes: a held one (blast-radius) would wait for ever here.
const call = (round: number, cwd: string): Any[] => [
  { tool: 'Read', file_path: join(cwd, 'src/a.ts') },
  { tool: 'Edit', file_path: join(cwd, 'src/a.ts'), old_string: 'a', new_string: 'b' },
  { tool: 'Write', file_path: join(cwd, `src/new-${round}.ts`), content: 'export {}\n' },
  { tool: 'Bash', command: 'ls src', description: 'List the sources' },
  { tool: 'Bash', command: 'npm run build', description: 'Build' },
  { tool: 'Bash', command: 'git status --short', description: 'See what changed' },
]

/** `rounds` requests of the person; how long each kind of step was held, and the programs started meanwhile. */
export async function work(engine: Engine, rounds: number): Promise<Held[]> {
  const held = new Map<string, Held>()
  const { cwd } = engine.box
  const timed = async (what: string, run: (core: () => void) => Promise<unknown>) => {
    const row = held.get(what) ?? { what, before: [], after: [], programs: [] }
    held.set(what, row)
    const ran = engine.runs.length
    const from = performance.now()
    let [reached, left] = [0, 0]
    await run(() => {
      // The core asks nothing of the mods: what comes before it is held before the step, what comes after it after.
      if (reached === 0) reached = performance.now()
      left = performance.now()
    })
    const end = performance.now()
    row.before.push((reached || end) - from)
    row.after.push(reached === 0 ? 0 : end - left)
    row.programs.push(...engine.runs.slice(ran).map(one => `${one.mod}: ${one.argv}`))
  }
  for (let round = 0; round < rounds; round += 1) {
    const turnId = `turn-${round}`
    const text = `Make the sign-in page better, part ${round}`
    await timed('prompt.submit', core => engine.raise('prompt.submit', { text, origin: { kind: 'user' } }, e => (core(), { text: e.text })))
    await timed('turn.start', core => engine.raise('turn.start', { text, turnId }, e => (core(), { turnId: e.turnId })))
    const calls = call(round, cwd)
    for (const [index, one] of calls.entries()) {
      await step(engine, { turnId, index }, one.tool)
      await engine.advance(500)
      const id = `call-${round}-${index}`
      const name = one.tool === 'Bash' ? `Bash ${String(one.command).split(' ').slice(0, 2).join(' ')}` : one.tool
      await timed(name, core => engine.raise('tool.call', { ...one, tool_use_id: id, turnId }, () => {
        core()
        if (one.tool === 'Edit' || one.tool === 'Write') {
          mkdirSync(dirname(one.file_path), { recursive: true })
          writeFileSync(one.file_path, `export const a = ${round}\n`)
        }
        core()
        return { result: 'ok' }
      }))
      await engine.advance(TOOL_MS)
    }
    await step(engine, { turnId, index: calls.length })
    await timed('turn.complete', core => engine.raise('turn.complete', { turnId, reason: 'answer', answer: 'Done.', durationMs: 20_000 }, () => (core(), {})))
    await engine.advance(PERSON_MS)
  }
  return [...held.values()]
}

// One request: it names `tool` and then writes out its arguments; without one it is the turn's answer.
async function step(engine: Engine, e: Any, tool?: string): Promise<void> {
  const answer = { turnId: e.turnId, index: e.index, answer: tool === undefined ? 'Done.' : 'Looking at the next file.', toolUses: tool === undefined ? [] : [{}], stopReason: tool === undefined ? 'end_turn' : 'tool_use', usage: { ...USAGE, model: MODEL } }
  const stream = engine.stream('turn.step', { model: MODEL, messageCount: 1, ...e }, async function* () {
    if (tool !== undefined) yield { kind: 'tool', index: 0, id: 'call', name: tool }
    if (tool !== undefined && FILE_TOOLS.includes(tool)) await Bun.sleep(WRITING_MS)
    return answer
  })
  while ((await stream.next()).done !== true);
}
