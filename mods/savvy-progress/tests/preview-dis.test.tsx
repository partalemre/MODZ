import { expect } from 'claude-code/testing'

import { COURIER_CALLS, WORKER_HOME, courierOutput, couriers } from './couriers'
import { BAND, PANE, SECOND, setup, test, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The outside workers for bin/preview, on the navy ground the owner's app wears: a ChatGPT courier (Codex on the
// `sol` profile, still at work) and a Gemini courier (Antigravity through the `agy is` wrapper) on the chat card,
// the strip's hover tip (shown open) and the Agents page row, so all three can be seen to say the same model line.

const NAVY = '#1a2233'
const navy = (width: number, tree: unknown) => ({ type: 'Box', props: { width, padding: 1, backgroundColor: NAVY, flexDirection: 'column' }, children: [tree] })

// Codex still at work: its call has not printed "tokens used" yet.
const output = (call: Record<string, unknown>) => (/codex\s+exec/.test(String(call.command)) ? { stdout: '', stderr: '' } : courierOutput(call))

// Stands for the MODZ hub (the strip shows while it runs).
const HUB = { plugins: [{ name: 'modz', register(on: any) { on('command.run', { command: 'hub-on' }, async ($: any) => ($.state.set({ plugin: 'modz', key: 'isOn' }, true), {})) } }] }

// The strip's tips appear on hover; for a still picture the helper's own tip is drawn open.
function opened(node: any): any {
  if (node === null || typeof node !== 'object') return node
  const props = node.type === 'Svg' ? { ...node.props, source: String(node.props.source).replace('</style>', '.cd.cd-ha1{opacity:1}</style>') } : node.props
  return { ...node, props, children: Array.isArray(node.children) ? node.children.map(opened) : node.children }
}

const WORKERS = [
  { name: 'chatgpt', description: 'Sol: hud-pro ikinci tur denetimi', command: 'cd /p/AjanEkibi && codex exec -p sol -s read-only -o kanit/hud-pro-sol-rapor.md "görev" 2>&1 | tail -15' },
  { name: 'gemini', description: 'Neon: kurulum belgesini gözden geçir', command: '/x/bin/agy is "Kurulum belgesi" "Raporu şu mutlak yola yaz: /p/AjanEkibi/kanit/kurulum-neon-rapor.md"' },
]

for (const one of WORKERS) {
  test(`preview outside worker ${one.name}`, HUB, async ($, on) => {
    const { clock } = await setup($, on, { output, ...WORKER_HOME })
    await $.command.run({ command: 'hub-on', args: '' } as never)
    await $.agent.spawn({ prompt: 'do it', description: one.description, subagentType: 'general-purpose', tool_use_id: 'tu-1' } as any)
    await tool($, { tool: 'Bash', command: one.command, agentId: 'a1' })
    await clock.advance(70 * SECOND)
    const calls = [{ tool_use_id: 'tu-1', tool: 'Agent', input: {}, isRunning: true, isErrored: false, isInterrupted: false }]
    const card = await $.ui.mount({ plugin: 'savvy-progress', surface: 'desktop', component: 'ToolGroup', requestId: 'g-dis', viewport: { columns: 90, rows: 40 }, props: { calls, isActive: true, isExpanded: false } } as any)
    console.log(`@@TREE@@dis-${one.name}-kart@@${JSON.stringify(navy(90, await card.drawn()))}`)
    const strip = await $.ui.mount({ ...BAND, requestId: 'strip-dis', surface: 'desktop', props: { ...BAND.props, bodyColumns: 93 } })
    const tip = opened(await strip.drawn())
    console.log(`@@TREE@@dis-${one.name}-ipucu@@${JSON.stringify(navy(96, tip))}`)
    const page = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: 60 } })
    const tree = await page.drawn()
    console.log(`@@TREE@@dis-${one.name}-sayfa@@${JSON.stringify(navy(60, tree))}`)
    expect(JSON.stringify(tree)).toContain(one.name === 'chatgpt' ? 'GPT-6.1 Sol · orta düşünme' : 'Gemini 4 Neon')
  })
}

// The other states on the chat card: Codex done with its tokens, Antigravity maybe waiting, Codex failed.
test('preview outside worker states', async ($, on) => {
  const failing = (call: Record<string, unknown>) => (/hata-rapor/.test(String(call.command)) ? { stdout: 'ERROR: You have hit your usage limit.', stderr: '' } : courierOutput(call))
  const { clock } = await setup($, on, { output: failing, ...WORKER_HOME })
  await couriers($, { clock, lang: 'tr', before: 0, tasks: ['köprü betiğini incele', 'kurulum belgesini gözden geçir'] })
  await $.agent.spawn({ prompt: 'do it', description: 'Sol: menü metinlerini denetle', subagentType: 'general-purpose', tool_use_id: 'tu-fail' } as any)
  await tool($, { tool: 'Bash', command: 'codex exec -p sol -o /p/kanit/hata-rapor.md "görev"', agentId: 'a3' })
  const calls = [...COURIER_CALLS, { ...COURIER_CALLS[0], tool_use_id: 'tu-fail' }]
  const card = await $.ui.mount({ plugin: 'savvy-progress', surface: 'desktop', component: 'ToolGroup', requestId: 'g-states', viewport: { columns: 90, rows: 60 }, props: { calls, isActive: true, isExpanded: false } } as any)
  const tree = await card.drawn()
  console.log(`@@TREE@@dis-durumlar-kart@@${JSON.stringify(navy(90, tree))}`)
  expect(JSON.stringify(tree)).not.toContain('hata-rapor')
})
