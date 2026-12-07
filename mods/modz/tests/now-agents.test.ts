import { expect } from 'claude-code/testing'
import { test } from './budget'

import { rowsOf } from '../hooks/hub'
import { nowOf } from '../hooks/now'
import { setLang } from '../hooks/kit/lang'
import type { HubCard } from '../types'

// The Agents row once every helper is done (savvy-progress hub.ts): it leaves "Şu an", where only running work and
// what needs the person stand, and says its count in its own place, with no running line of this chat's own loop.

const NOW = 10 * 60_000
const ENDED = '3 yardımcı bitti · sonuncusu: Köy şeridini en iyi hale getir'

test('helpers all done leave the Now area: their row says it in its own place, with no running line under it', () => {
  setLang('tr')
  const ended: HubCard = { pane: 'agents', detail: ENDED, tone: 'ok', at: 1 }
  const rows = rowsOf({ 'savvy-progress': ended }, () => 'listed')

  expect(nowOf(rows, NOW)).toEqual([])
  expect(rows.find(row => row.entry.pane === 'agents')?.card?.detail).toBe(ENDED)
})
