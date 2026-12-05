import { expect, test } from 'claude-code/testing'

import { doneOf, plainCall } from '../hooks/kit/plain'
import { start, stubEngine } from './world'

// The desktop tool row says what the call does before what tool it used: the owner could not read rows that led
// with "Bash" or "Read" in a colour of their own.

const SITE = { plugin: 'skins', viewport: { columns: 100, rows: 30 } } as const
const call = (tool: string, input: unknown, state: object = {}) => ({ tool_use_id: 'tu1', tool, input, isRunning: false, isErrored: false, isInterrupted: false, ...state })
const toolUse = (props: ReturnType<typeof call>, surface: 'terminal' | 'desktop') => ({ ...SITE, surface, component: 'ToolUse', requestId: props.tool_use_id, props }) as const

type Node = { type?: string; props?: Record<string, unknown>; children?: readonly unknown[] }
const textsOf = (node: unknown): string[] => {
  const el = node as Node
  if (typeof node === 'string') return [node]

  return (el?.children ?? []).flatMap(textsOf)
}

// modz's plain-words line, as mods/modz/hooks/plain-rows.tsx draws it: the engine's row, the sentence, the output.
const MODZ_BENEATH = {
  name: 'modz-beneath',
  register(hook: any) {
    hook('ui.render', { component: 'ToolUse' }, async () => ({
      type: 'Box',
      props: { flexDirection: 'column' },
      children: [
        { type: 'engine', ref: 7 },
        { type: 'Box', props: { key: 'plain-0' }, children: [{ type: 'Text', props: {}, children: ['the sentence again'] }] },
        { type: 'Text', props: { dimColor: true }, children: ['12 passed'] },
      ],
    }))
  },
}

test('the desktop row leads with the plain sentence, in the person’s language, said as done', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test' }), 'desktop'))
  const texts = textsOf(await ui.drawn())
  const sentence = doneOf(plainCall('Bash', { command: 'pnpm test' }, 'tr'), 'tr')
  expect(texts[0]).toBe(sentence)
  // The tool's own name stays behind it, quiet, for whoever wants it.
  expect(texts.join('')).toContain('Bash · pnpm test')
})

test('the agent’s own description leads when it wrote one', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test', description: 'Run the hub tests' }), 'desktop'))
  expect(textsOf(await ui.drawn())[0]).toBe('Run the hub tests')
})

test('the tool name is no longer a word of its own in a colour of its kind', async ($, on) => {
  stubEngine(on)
  await start($)
  const ui = await $.ui.mount(toolUse(call('Read', { file_path: '/work/a.ts' }), 'desktop'))
  const texts = textsOf(await ui.drawn())
  expect(texts).not.toContain('Read')
  expect(texts.join('')).toContain('Read · a.ts')
})

test('under the desktop row, modz’s sentence is not said twice; its output line stays', { plugins: [MODZ_BENEATH] }, async ($, on) => {
  stubEngine(on)
  await start($)
  const desktop = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test' }), 'desktop'))
  const texts = textsOf(await desktop.drawn())
  expect(texts).not.toContain('the sentence again')
  expect(texts).toContain('12 passed')
  await desktop.unmount()

  // The terminal row shows the command, not the sentence, so there the line under it keeps its words.
  const terminal = await $.ui.mount(toolUse(call('Bash', { command: 'pnpm test' }), 'terminal'))
  expect(textsOf(await terminal.drawn())).toContain('the sentence again')
})
