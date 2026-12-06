import { SECOND, tool } from './fixtures'

// Two couriers as the engine shows them: Sol hands its task to Codex, which ends with its report and its tokens;
// Neon hands its task to Antigravity, whose record stops moving while it says RUNNING (a permission, or a long
// command). Their states come from their own Bash calls and outputs, read the way a live session reads them.

const NEON_ID = 'e7d581f1-e05a-4147-b0d4-7a075a12c78f'
// Near the test clock's start (0): Antigravity's record last moved 5 s in.
const STAMP = '1970-01-01T00:00:05Z'
export const SOL_REPORT = '/p/AjanEkibi/kanit/kopru-sol-rapor.md'
export const NEON_REPORT = '/p/AjanEkibi/kanit/kopru-neon-rapor.md'

export const SOL_ANSWER = {
  tr: 'Köprü betiği iki yerde zaman aşımını yutuyor; ikisi de raporda satır numarasıyla. Düzeltme için 3 küçük değişiklik öneriyor.',
  en: 'The bridge script swallows a timeout in two places; both are in the report with their line numbers. It suggests 3 small fixes.',
}

/** Where the workers keep their config, as `setup` takes it: Codex's `sol` profile and the `agy` wrapper script. */
export const WORKER_HOME = {
  env: { HOME: '/h' },
  files: {
    '/h/.codex': { 'sol.config.toml': 'model = "gpt-6.1-sol"\nmodel_reasoning_effort = "medium"\n', 'config.toml': 'model = "gpt-6.2-sol"\n' },
    '/x/bin': { agy: 'exec agentapi new-conversation --model=gemini-4-neon --title="$2 (Claude verdi)" "$3"\n' },
  },
}

/** What each courier call answers: Codex's closing lines with its tokens, Antigravity's record frozen at one time. */
export const courierOutput = (call: Record<string, unknown>): unknown => {
  const command = String(call.command ?? '')
  if (/codex\s+exec/.test(command)) return { stdout: 'codex\nRaporu yazdım.\ntokens used\n39.275\n', stderr: '' }
  if (/agy\s+is/.test(command)) return { stdout: `{"conversationId":"${NEON_ID}"}`, stderr: '' }
  if (/GetConversation/.test(command)) return { stdout: `{"runState":"RUN_STATE_RUNNING","updateTime":"${STAMP}"}`, stderr: '' }
  return undefined
}

/** Sol and Neon, spawned after `before` agents: Sol done with its report and tokens, Neon maybe waiting. */
export async function couriers($: any, opts: { clock: any; lang: 'tr' | 'en'; before: number; tasks: [string, string] }) {
  const sol = `a${opts.before + 1}`
  const neon = `a${opts.before + 2}`
  // Each started by its own Agent call, so its card stands under that row of the conversation.
  await $.agent.spawn({ prompt: 'do it', description: `Sol: ${opts.tasks[0]}`, subagentType: 'general-purpose', tool_use_id: 'tu-sol' } as any)
  await $.agent.spawn({ prompt: 'do it', description: `Neon: ${opts.tasks[1]}`, subagentType: 'general-purpose', tool_use_id: 'tu-neon' } as any)
  await tool($, { tool: 'Bash', command: `codex exec -p sol -s read-only -C /p/AjanEkibi -o kanit/kopru-sol-rapor.md "görev"`, agentId: sol })
  $.turn.complete({ answer: SOL_ANSWER[opts.lang], durationMs: 1, isAborted: false, turnId: `turn-${sol}`, agentId: sol, reason: 'answer' })
  await tool($, { tool: 'Bash', command: `/x/bin/agy is "Köprü" "Raporu şu mutlak yola yaz: ${NEON_REPORT}"`, agentId: neon })
  // Two reads of the same updateTime, the second well past the quiet span: maybe waiting.
  await opts.clock.advance(10 * SECOND)
  await tool($, { tool: 'Bash', command: `/x/bin/agy api GetConversation '{"conversationId":"${NEON_ID}"}'`, agentId: neon })
  await opts.clock.advance(90 * SECOND)
  await tool($, { tool: 'Bash', command: `/x/bin/agy api GetConversation '{"conversationId":"${NEON_ID}"}'`, agentId: neon })
  return { sol, neon }
}

/** The courier's Agent calls, as a folded run of the conversation lists them. */
export const COURIER_CALLS = ['tu-sol', 'tu-neon'].map(id => ({ tool_use_id: id, tool: 'Agent', input: {}, isRunning: true, isErrored: false, isInterrupted: false }))
