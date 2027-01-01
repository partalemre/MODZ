// A chat with many helpers at work, for the stand-in engine (engine.ts): one request starts them all, then each asks
// the model and runs a tool every few seconds, as helpers that read, edit and run commands do.
import type { Engine } from './engine'

type Any = any
const SECOND = 1_000
// Every helper's round: a request to the model, then a tool. Spread, so they do not all speak at once.
const ROUND_MS = 4 * SECOND
const MODEL = 'claude-opus-5-6'
const USAGE = { input_tokens: 10, output_tokens: 300, cache_read_input_tokens: 40_000, cache_creation_input_tokens: 800 }
const TITLES = ['Read the sign-in form', 'Write the error words', 'Run the tests', 'Look for dead code', 'Check the docs', 'Measure the start', 'Draw the pictures', 'Review the change', 'Try it on Windows', 'Sort the findings', 'Fix the labels', 'Tidy the styles']
// Nothing here is run: the tool's answer is made up, so only what the mods do about it is measured.
const TOOLS = [
  { tool: 'Read', file_path: 'src/a.ts' },
  { tool: 'Grep', pattern: 'export', path: 'src' },
  { tool: 'Edit', file_path: 'src/a.ts', old_string: 'a', new_string: 'b' },
  { tool: 'Bash', command: 'ls src', description: 'List the sources' },
]

const step = async (engine: Engine, e: Any, isLast = false): Promise<void> => {
  const answer = { turnId: e.turnId, index: e.index, answer: isLast ? 'Done.' : 'Looking at the next file.', toolUses: isLast ? [] : [{}], stopReason: isLast ? 'end_turn' : 'tool_use', usage: { ...USAGE, model: MODEL } }
  const stream = engine.stream('turn.step', { model: MODEL, messageCount: 1, ...e }, async function* () { return answer })
  while ((await stream.next()).done !== true);
}

/** `helpers` at work for `seconds`, told through the events the mods hear. */
export async function crowd(engine: Engine, { helpers, seconds }: { helpers: number; seconds: number }): Promise<void> {
  await engine.raise('prompt.submit', { text: 'Make the sign-in page better', origin: { kind: 'user' } }, e => ({ text: e.text }))
  await engine.raise('turn.start', { text: 'Make the sign-in page better', turnId: 'main' }, e => ({ turnId: e.turnId }))
  await step(engine, { turnId: 'main', index: 0 })
  for (let i = 0; i < helpers; i += 1) {
    const call = { tool: 'Agent', tool_use_id: `go-${i}`, description: TITLES[i % TITLES.length], prompt: 'do it', subagent_type: 'general-purpose' }
    const spawn = { prompt: 'do it', description: call.description, subagentType: call.subagent_type, tool_use_id: call.tool_use_id }
    await engine.raise('tool.call', call, async () => {
      await engine.raise('agent.spawn', spawn, () => ({ agentId: `helper-${i}`, model: MODEL }))
      return { result: { status: 'async_launched', agentId: `helper-${i}` } }
    })
  }
  // Each helper speaks at its own moment of the round: its request comes back, its tool starts, its tool ends.
  const told = Array.from({ length: Math.floor((seconds * SECOND) / ROUND_MS) * helpers }, (_, n) => ({ round: Math.floor(n / helpers), i: n % helpers }))
  for (const { round, i } of told) {
    const agentId = `helper-${i}`
    await step(engine, { turnId: `turn-${i}`, index: round, agentId })
    await engine.advance(Math.floor(ROUND_MS / helpers / 2))
    await engine.raise('tool.call', { ...TOOLS[(round + i) % TOOLS.length], tool_use_id: `t-${i}-${round}`, agentId }, async () => {
      await engine.advance(Math.ceil(ROUND_MS / helpers / 2))
      return { result: 'ok' }
    })
  }
}
