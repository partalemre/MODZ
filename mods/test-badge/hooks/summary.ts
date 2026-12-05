import { ago, failuresOf, ranNone } from './parse'
import type { Role } from './tidemark'
import type { CheckOutcome, Failure, Suite, SuiteFilter, TestBadge } from '../types'
import { words } from './words'

// What the band and the pane say about a run, as words and roles; drawing is elsewhere.

export type Tone = Role | 'neutral'
export type BadgePill = { tone: Tone; glyph?: 'check' | 'x' | 'pulse'; label: string }
export type Chip = { filter: SuiteFilter; label: string; count: number }

const SECOND = 1000
const SUITE_ORDER: Suite[] = ['unit', 'e2e', 'typecheck', 'lint']
const CHIPS: SuiteFilter[] = ['all', 'unit', 'e2e', 'lint', 'typecheck']
export const suiteTag = (suite: Suite): string => words().suites[suite]

// How many tests failed, when the runner counted them. A failing run with none counted as failed
// (a coverage gate, a crash after the last test) has no count to show: it reads "başarısız" alone.
export function failedOf(outcome: CheckOutcome): number | null {
  if (outcome.passed === null || outcome.total === null) return null
  const failed = outcome.total - outcome.passed

  return outcome.status === 'fail' && failed <= 0 ? null : failed
}

function testsPill(outcome: CheckOutcome): BadgePill {
  const says = words()
  if (outcome.status === 'timeout') return { tone: 'amber', glyph: 'x', label: says.testTimeout }
  if (outcome.status === 'error') return { tone: 'amber', glyph: 'x', label: says.testNotStarted }
  if (ranNone(outcome)) return { tone: 'amber', label: says.testsNone }
  const failed = failedOf(outcome)
  if (outcome.status === 'pass') return { tone: 'moss', glyph: 'check', label: failed === null ? says.testPassed : says.passedOf(outcome.passed, outcome.total) }

  return { tone: 'flare', glyph: 'x', label: failed === null ? says.testFailed : says.failedOf(failed, outcome.total) }
}

function lintPill(outcome: CheckOutcome): BadgePill {
  const says = words()
  if (outcome.status === 'timeout') return { tone: 'amber', label: says.lintTimeout }
  if (outcome.status === 'error') return { tone: 'amber', label: says.lintNotStarted }
  if (outcome.status === 'pass') return { tone: 'neutral', label: says.lintClean }

  return { tone: 'amber', label: outcome.errors !== null && outcome.errors > 0 ? says.lintErrors(outcome.errors) : says.lintFailed }
}

// The band: one pill per check, then how long ago, in text.lo; while running, one pill in the live accent.
export function bandParts(badge: TestBadge, now: number): { pills: BadgePill[]; meta: string } {
  if (badge.isRunning) return { pills: [{ tone: 'kiln', glyph: 'pulse', label: words().testRunning }], meta: '' }
  const pills: BadgePill[] = []
  if (badge.tests !== null) pills.push(testsPill(badge.tests))
  if (badge.lint !== null) pills.push(lintPill(badge.lint))

  return { pills, meta: badge.finishedAt === null ? '' : ago(now - badge.finishedAt) }
}

export function runMeta(badge: TestBadge, now: number): string {
  if (badge.isRunning || badge.finishedAt === null) return ''

  return `${ago(now - badge.finishedAt)} · ${words().took(Math.max(1, Math.round(badge.durationMs / SECOND)))}`
}

// The filter chips worth a press: "Hepsi", every suite that has failures, and the one in use.
export function chipsOf(badge: TestBadge, current: SuiteFilter = 'all'): Chip[] {
  const all = failuresOf(badge)
  const counted = CHIPS.map(filter => ({ filter, label: words().chips[filter], count: filter === 'all' ? all.length : all.filter(item => item.suite === filter).length }))

  return counted.filter(chip => chip.filter === 'all' || chip.filter === current || chip.count > 0)
}

// The failures the filter keeps, grouped by file: test suites first, files in order of appearance.
export function groupsOf(badge: TestBadge, filter: SuiteFilter): { file: string | null; failures: Failure[] }[] {
  const kept = failuresOf(badge).filter(item => filter === 'all' || item.suite === filter)
  const sorted = [...kept].sort((a, b) => SUITE_ORDER.indexOf(a.suite) - SUITE_ORDER.indexOf(b.suite))
  const files = [...new Set(sorted.map(item => item.file))]

  return files.map(file => ({ file, failures: sorted.filter(item => item.file === file) }))
}

// The count beside a file's failures: a failed test is not an error, a style-rule or type finding is a problem.
export function failureCount(failures: Failure[]): string {
  const says = words()

  return failures.every(item => item.suite === 'unit' || item.suite === 'e2e') ? says.testCount(failures.length) : says.problemCount(failures.length)
}

export function durationText(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return ''

  if (ms < 1) return '<1 ms'

  return ms < SECOND ? `${Math.round(ms)} ms` : words().seconds(ms, SECOND)
}

// The failure's place as the row shows it: the file's name and line.
export function spanOf(failure: Failure): string {
  const name = (failure.file ?? '').split('/').pop() ?? ''
  if (name === '') return failure.line === null ? '—' : `:${failure.line}`

  return failure.line === null ? name : `${name}:${failure.line}`
}

// A failure moves with itself, not its place: its words hashed to a short key, so a fix above it leaves its row's
// key as it was and a press replayed after a wake lands on the same failure.
// shortcut: two failures alike in suite, file, line, name and message share a key; none has been seen yet.
const HASH_SEED = 5381
const HASH_MUL = 33
const ID_RADIX = 36

export function failureId(failure: Failure): string {
  const words = `${failure.suite}:${failure.file ?? '-'}:${failure.line ?? '-'}:${failure.name}:${failure.message}`
  let hash = HASH_SEED
  for (const char of words) hash = (hash * HASH_MUL + char.charCodeAt(0)) >>> 0

  return hash.toString(ID_RADIX)
}
