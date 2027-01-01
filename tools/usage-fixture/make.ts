// Remakes the Usage page's preview data from the mods' own functions: one fixture per mod (its inputs and what its
// section function made of them, which that mod's tests check field by field), and the hub's preview fixture made
// of the three. A test cannot import another mod's files, so this is the one place they meet.
// Run: TZ=Europe/Istanbul bun tools/usage-fixture/make.ts   (after a change to the budget, cache-tax or memory words)
import { writeFileSync } from 'node:fs'

import { freshState } from '../../mods/cache-tax/hooks/core'
import { setLang as cacheLang } from '../../mods/cache-tax/hooks/lang'
import { cacheSection } from '../../mods/cache-tax/hooks/section'
import { contextView } from '../../mods/hud-pro/hooks/breakdown'
import { setLang as hudLang } from '../../mods/hud-pro/hooks/lang'
import { setLang as budgetLang } from '../../mods/session-budget/hooks/lang'
import { budgetSection } from '../../mods/session-budget/hooks/section'

const ROOT = new URL('../../mods/', import.meta.url).pathname
const LANGS = ['tr', 'en'] as const
const NOW = Date.parse('2026-12-07T15:00:00')
const MIN = 60_000

// The owner's case on 2026-12-07: a weekly brake at 85 %, a chat ready for 58 more minutes on Fable 5.2, and a
// 363,098-token memory in a 700k window, as /context counts it.
const BUDGET_INPUT = { budget: null, brakeAt: 85, isWeeklyBrake: true, isEnabled: true, nowMs: NOW }
const CACHE_INPUT = { state: { lastRequestAt: NOW - 2 * MIN, lastModel: 'claude-fable-5-2', ctx: 363_098 }, nowMs: NOW }
const CATEGORIES = [
  ['Messages', 268_698, 'used'], ['MCP tools', 34_700, 'used'], ['System tools', 16_700, 'used'], ['System prompt', 12_600, 'used'],
  ['Skills', 18_200, 'used'], ['Memory files', 12_200, 'used'], ['Free space', 303_902, 'free'], ['Autocompact buffer', 33_000, 'buffer'],
].map(([name, tokens, kind]) => ({ name, tokens, kind, color: 'inactive', isDeferred: false }))
const VIEW_INPUT = { categories: CATEGORIES, totalTokens: 363_098, rawMaxTokens: 700_000, percentage: 52, autoCompactThreshold: 650_000, isAutoCompactEnabled: true }

const made: Record<string, Record<string, unknown>> = { budget: {}, cache: {}, view: {} }
for (const lang of LANGS) {
  budgetLang(lang)
  cacheLang(lang)
  hudLang(lang)
  made.budget[lang] = budgetSection(BUDGET_INPUT)
  made.cache[lang] = cacheSection({ ...freshState(), ...CACHE_INPUT.state } as never, CACHE_INPUT.nowMs)
  made.view[lang] = contextView(VIEW_INPUT as never)
}

const HEAD = '// Made by tools/usage-fixture/make.ts from this mod\'s own function; its test checks the function still makes it.\n'
const json = (value: unknown): string => JSON.stringify(value, null, 1)
writeFileSync(`${ROOT}session-budget/tests/usage-fixture.ts`, `${HEAD}export const INPUT = ${json(BUDGET_INPUT)}\nexport const MADE = ${json(made.budget)}\n`)
writeFileSync(`${ROOT}cache-tax/tests/usage-fixture.ts`, `${HEAD}export const INPUT = ${json(CACHE_INPUT)}\nexport const MADE = ${json(made.cache)}\n`)
writeFileSync(`${ROOT}hud-pro/tests/usage-fixture.ts`, `${HEAD}export const INPUT = ${json(VIEW_INPUT)}\nexport const MADE = ${json(made.view)}\n`)
const hub = Object.fromEntries(LANGS.map(lang => [lang, { budget: made.budget[lang], cache: made.cache[lang], view: made.view[lang] }]))
writeFileSync(
  `${ROOT}modz/tests/usage-fixture.ts`,
  `// The Usage page's preview data: session-budget's, cache-tax's and hud-pro's own fixtures together, made by\n// tools/usage-fixture/make.ts (each mod's test checks its part). Remake it when their words change.\nexport const USAGE_FIXTURE = ${json(hub)} as const\n`,
)
