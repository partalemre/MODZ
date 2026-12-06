import { expect, test } from 'claude-code/testing'

import { fixedInks } from './inks'
import { english, start } from './setup'

// Built from pieces so this file never holds a literal that a scanner would take for a real key.
const ANT = ['sk', 'ant', 'api03', 'Zx9Qw7Er5Ty3Ui1Op8As6Df4Gh2Jk'].join('-')

// Rule A: the held card, on either surface and in either scheme, gives no word or frame a fixed colour.
for (const [surface, theme] of (['desktop', 'terminal'] as const).flatMap(surface => ['dark', 'light'].map(theme => [surface, theme] as const))) {
  test(`inks: the held card takes theme keys only (${surface}, ${theme})`, async ($, on) => {
    const setup = { ...english('Cancel', surface), theme }
    await start($, on, setup)
    await ($ as any).tool.call({ tool: 'Write', file_path: '/work/src/a.ts', content: `const a = "${ANT}"\n` })
    expect(setup.trees.length).toBeGreaterThan(0)
    expect(fixedInks(setup.trees[0])).toEqual([])
  })
}
