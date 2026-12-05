import { expect, test } from 'claude-code/testing'

import { chipWidth, valueText, valueW } from '../hooks/strip-chips'
import type { Chip } from '../hooks/strip-chips'

const week: Chip = { id: 'seven_day', label: 'haftalık hak', value: '%8 kullanıldı', widest: '%100 kullanıldı', note: 'bu hızla Per 22:16 biter', tone: 'warn' }

test("a fact's value is said with its note after a dot", () => {
  expect(valueText(week)).toBe('%8 kullanıldı · bu hızla Per 22:16 biter')
})

test("a fact keeps its widest reading's room, so a new number never moves the row", () => {
  expect(valueW(week)).toBe(valueW({ ...week, value: '%100 kullanıldı' }))
  expect(chipWidth({ ...week, value: '%9 kullanıldı' })).toBe(chipWidth(week))
})
