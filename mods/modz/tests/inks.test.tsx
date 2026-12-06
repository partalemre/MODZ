// Rule A: words take the app's own inks. A Text or Button carries no colour but a theme key for a state or a kind;
// neutral words are bold, the default ink or dimColor, never a hex or a grey key.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import type { HubCard } from '../types'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const KEYS = new Set(['claude', 'success', 'warning', 'error', 'suggestion', 'permission', 'merged'])

// Every colour a Text or Button in the tree asks for that is not one of the theme keys.
export function strayInks(node: any, out: string[] = []): string[] {
  if (node === null || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    node.forEach(child => strayInks(child, out))
    return out
  }
  if (node.type === 'Text' || node.type === 'Button') {
    for (const name of ['color', 'backgroundColor']) {
      const value = node.props?.[name]
      if (value !== undefined && !KEYS.has(String(value))) out.push(`${node.type}.${name}=${value}`)
    }
  }
  for (const child of node.children ?? []) strayInks(child, out)

  return out
}

const testsMod = {
  name: 'test-badge',
  register(on: any) {
    on('command.run', { command: 'say' }, async ($: any, e: any, next: any) => {
      await $.state.set({ plugin: 'test-badge', key: 'hub' }, JSON.parse(e.args))

      return next(e)
    })
  },
}

const card = (detail: string, tone: HubCard['tone']): HubCard => ({ pane: 'tests', detail, tone, at: 1 })

for (const surface of ['desktop', 'terminal'] as const) {
  for (const requestId of ['modz', 'modz-mods']) {
    test(`no stray ink on Text or Button: ${requestId} on the ${surface}`, { timeoutMs: 20_000, plugins: [testsMod] }, async ($: any, on: any) => {
      stubWorld(on)
      await $.session.start({ surface, isInteractive: true, cwd: '/work' })
      await $.command.run({ command: 'say', args: JSON.stringify(card('41/42 geçti', 'bad')) })
      const ui = await $.ui.mount({ ...PANE, requestId, surface })

      expect(strayInks(await ui.drawn())).toEqual([])
    })
  }
}
