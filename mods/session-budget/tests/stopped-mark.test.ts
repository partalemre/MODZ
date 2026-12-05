import { expect, test } from 'claude-code/testing'

import { stoppedRow } from '../hooks/notice'
import { stoppedRowSvg } from '../hooks/svg-rows'

// The stopped row's close button is a ✕; the mark at the row's left must not be a second one that looks pressable.

test('the stopped row marks itself with the budget gauge, not a ✕, on the desktop and the terminal', () => {
  expect(stoppedRowSvg('$5.00', 600).source).not.toContain('M7 7l10 10')
  const ui = { Box: 'Box', Text: 'Text' } as never
  const row = stoppedRow(ui, { text: 'Stopped', spend: '$5.00', surface: 'terminal', columns: 80 }) as unknown as { children: { children: string[] }[] }
  expect(row.children[0]?.children).not.toContain('✕')
})
