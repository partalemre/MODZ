import { expect, test } from 'claude-code/testing'

import { compareSvg } from '../hooks/hold-svg'
import { palette } from '../hooks/theme'

// The hold card is one surface: its comparison sits on the card, with no darker box inside it (DESIGN.md §0.7).

const view = { held: 'x', reason: ['cold'], tokens: '200k', coldUsd: 4, warmUsd: 0.05, rate: '$10/M', autoWarm: '6h', share: null }

test('the comparison draws no box of its own inside the card, in either theme', () => {
  for (const isLight of [false, true]) {
    const p = palette(isLight)
    expect(compareSvg(560, view, p)).not.toContain(`fill="${p.inset}"`)
  }
})
