import type { CheckOutcome, Failure, TestBadge } from '../types'
import { testFailures } from './failures'
import { lintFailures } from './lint'
import { clean } from './text'
import type { ParseContext } from './text'
import { words } from './words'

type Counts = { passed: number; failed: number }
type Extract = (text: string) => Counts | null

const TAIL_LINES = 6
const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const PYTEST_NONE_EXIT = 5

const num = (text: string, re: RegExp): number => Number(re.exec(text)?.[1] ?? 0)

const cargo: Extract = text => {
  const lines = [...text.matchAll(/test result: \w+\. (\d+) passed; (\d+) failed/g)]
  if (lines.length === 0) return null

  return lines.reduce((sum, m) => ({ passed: sum.passed + Number(m[1]), failed: sum.failed + Number(m[2]) }), { passed: 0, failed: 0 })
}

// jest "Tests: 1 failed, 41 passed, 42 total", vitest "Tests  1 failed | 41 passed (42)"
const jestLike: Extract = text => {
  const line = text.split('\n').reverse().find(row => /^\s*Tests:?\s/.test(row) && /\d+ (passed|failed)/.test(row))

  return line === undefined ? null : { passed: num(line, /(\d+) passed/), failed: num(line, /(\d+) failed/) }
}

// pytest "41 passed, 1 failed in 0.12s", with or without the === frame
const pytest: Extract = text => {
  const line = text.split('\n').reverse().find(row => /\d+ (passed|failed)/.test(row) && /\bin \d+(\.\d+)?s\b/.test(row))

  return line === undefined ? null : { passed: num(line, /(\d+) passed/), failed: num(line, /(\d+) failed/) + num(line, /(\d+) errors?/) }
}

const mocha: Extract = text => (/\d+ passing/.test(text) ? { passed: num(text, /(\d+) passing/), failed: num(text, /(\d+) failing/) } : null)

// node:test "# pass 42" / "ℹ pass 42", bun "42 pass" on its own line
const tap: Extract = text => {
  const pass = /^(?:#|ℹ)\s*pass (\d+)$|^\s*(\d+) pass$/m.exec(text)
  if (pass === null) return null
  const fail = /^(?:#|ℹ)\s*fail (\d+)$|^\s*(\d+) fail$/m.exec(text)

  return { passed: Number(pass[1] ?? pass[2]), failed: Number(fail?.[1] ?? fail?.[2] ?? 0) }
}

const phpunit: Extract = text => {
  const ok = /OK \((\d+) tests?/.exec(text)
  if (ok !== null) return { passed: Number(ok[1]), failed: 0 }
  const line = /Tests: (\d+),.*$/m.exec(text)
  if (line === null) return null
  const failed = num(line[0], /Failures: (\d+)/) + num(line[0], /Errors: (\d+)/)

  return { passed: Number(line[1]) - failed, failed }
}

// A runner that found nothing to run: pytest "no tests ran in 0.01s", unittest "NO TESTS RAN", jest "No tests found",
// bun "error: 0 test files matching", go test where every package says "[no test files]" or "[no tests to run]".
// go test otherwise counts packages, not tests: no count is read.
const isGoEmpty = (text: string): boolean => {
  const goLines = text.split('\n').filter(line => /^(ok|FAIL|\?)\s+\S+/.test(line))

  return goLines.length > 0 && goLines.every(line => /\[no test files\]|\[no tests to run\]/.test(line))
}

const noneRan: Extract = text => {
  const said = /\bno tests ran\b|^No tests found|^No test files found|^No tests executed|^error: 0 test files matching/im.test(text)

  return isGoEmpty(text) || said ? { passed: 0, failed: 0 } : null
}

// Beside "nothing ran", a failing run that went wrong: pytest's own crash (INTERNALERROR, exit 3) or a usage error or
// missing path (ERROR:, exit 4), a startup Error:, or a path or filter that matched nothing (jest Pattern, vitest
// filter, dart -n). Those are failures to fix, not an empty suite.
const WENT_WRONG = /^(INTERNALERROR>|ERROR\b|Error:|Pattern: \S.* - 0 matches|filter:\s|No tests match\b)/m

// flutter test / dart test: the last "00:03 +41 -1:" progress line holds the totals.
const dart: Extract = text => {
  const line = [...text.matchAll(/^\d+:\d+ \+(\d+)(?: ~\d+)?(?: -(\d+))?:/gm)].at(-1)

  return line === undefined ? null : { passed: Number(line[1]), failed: Number(line[2] ?? 0) }
}

// rspec "12 examples, 1 failure"
const rspec: Extract = text => {
  const line = [...text.matchAll(/(\d+) examples?, (\d+) failures?/g)].at(-1)

  return line === undefined ? null : { passed: Number(line[1]) - Number(line[2]), failed: Number(line[2]) }
}

// XCTest "Executed 9 tests, with 2 failures"
const xctest: Extract = text => {
  const line = [...text.matchAll(/Executed (\d+) tests?, with (\d+) failures?/g)].at(-1)

  return line === undefined ? null : { passed: Number(line[1]) - Number(line[2]), failed: Number(line[2]) }
}

// unittest "Ran 5 tests in 0.002s", then "OK" or "FAILED (failures=1, errors=1)"
const unittest: Extract = text => {
  const ran = /^Ran (\d+) tests? in /m.exec(text)
  if (ran === null) return null
  const failed = num(text, /FAILED \(.*?failures=(\d+)/) + num(text, /FAILED \(.*?errors=(\d+)/)

  return { passed: Number(ran[1]) - failed, failed }
}

// Deno "ok | 6 passed | 1 failed"
const deno: Extract = text => {
  const line = /^(?:ok|FAILED) \| (\d+) passed(?: \(\d+ steps?\))? \| (\d+) failed/m.exec(text)

  return line === null ? null : { passed: Number(line[1]), failed: Number(line[2]) }
}

// Maven surefire "Tests run: 10, Failures: 1, Errors: 1, Skipped: 2": the last line is the module's total.
const maven: Extract = text => {
  const line = [...text.matchAll(/Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)/g)].at(-1)
  if (line === undefined) return null
  const failed = Number(line[2]) + Number(line[3])

  return { passed: Number(line[1]) - failed - Number(line[4]), failed }
}

// Gradle's test task on failure "42 tests completed, 1 failed, 2 skipped" (a clean -q run prints nothing).
const gradle: Extract = text => {
  const line = [...text.matchAll(/(\d+) tests? completed, (\d+) failed(?:, (\d+) skipped)?/g)].at(-1)
  if (line === undefined) return null
  const failed = Number(line[2])

  return { passed: Number(line[1]) - failed - Number(line[3] ?? 0), failed }
}

const EXTRACTORS = [cargo, jestLike, pytest, dart, mocha, tap, phpunit, rspec, xctest, unittest, deno, maven, gradle, noneRan]

// The last lines worth reading, for a failure no parser could place.
function tailOf(text: string, isFailing: boolean, failures: Failure[]): string[] {
  if (!isFailing || failures.length > 0) return []

  return text.split('\n').map(line => line.trimEnd()).filter(line => line.trim() !== '').slice(-TAIL_LINES)
}

export function parseTests(output: string, exitCode: number, ctx: ParseContext): CheckOutcome {
  const text = clean(output)
  const counts = EXTRACTORS.reduce<Counts | null>((found, extract) => found ?? extract(text), null)
  const status = exitCode === 0 ? 'pass' : 'fail'
  const failures = status === 'fail' ? testFailures(text, ctx) : []
  const tail = tailOf(text, status === 'fail', failures)
  if (counts === null) return { status, passed: null, total: null, errors: null, failures, tail }
  // Zero tests is its own state (ranNone), not a failure to fix: some runners exit non-zero for it. A failing exit
  // stays a failure unless the output itself says nothing ran and nothing went wrong ("0 examples, 0 failures, 1 error
  // occurred …", a pytest INTERNALERROR, a mistyped test path).
  // pytest's own "no tests ran in 0.01s" means an empty suite only with its "no tests collected" exit, 5: an interrupt
  // or a pytest.exit in conftest (2) prints the same line.
  const isPytestOther = /\bno tests ran in \d/.test(text) && exitCode !== PYTEST_NONE_EXIT
  // go test itself exits 0 with no tests anywhere: a non-zero exit there means something else broke (go vet after &&).
  const isGoOther = isGoEmpty(text) && exitCode !== 0
  const isSaidNone = noneRan(text) !== null && !WENT_WRONG.test(text) && !isPytestOther && !isGoOther
  const isNone = counts.passed === 0 && counts.failed === 0 && failures.length === 0 && (exitCode === 0 || isSaidNone)
  if (isNone) return { status: 'pass', passed: 0, total: 0, errors: null, failures, tail: [] }

  return { status, passed: counts.passed, total: counts.passed + counts.failed, errors: null, failures, tail }
}

// No count printed: a clean exit means none, a failing one leaves the count unknown.
function countOf(match: RegExpExecArray | null, exitCode: number): number | null {
  if (match !== null) return Number(match[1])

  return exitCode === 0 ? 0 : null
}

// eslint "✖ 3 problems (2 errors, 1 warning)", tsc "Found 2 errors", phpstan "[ERROR] Found 2 errors"
export function parseLint(output: string, exitCode: number, ctx: ParseContext): CheckOutcome {
  const text = clean(output)
  const failures = lintFailures(text, ctx)
  const match = /\((\d+) errors?/.exec(text) ?? /Found (\d+) errors?/.exec(text) ?? /^(\d+) errors?\b/m.exec(text)
  const counted = countOf(match, exitCode)
  const errors = failures.length > 0 ? Math.max(failures.length, counted ?? 0) : counted
  const status = exitCode === 0 && (errors ?? 0) === 0 ? 'pass' : 'fail'

  return { status, passed: null, total: null, errors, failures, tail: tailOf(text, status === 'fail', failures) }
}

// The run found no test at all ("Ran 0 tests", "0 examples"): never shown as passing.
export const ranNone = (outcome: CheckOutcome): boolean => outcome.status === 'pass' && outcome.total === 0

export function ago(ms: number): string {
  const { ago: says } = words()
  // Seconds would tick on every draw for nothing a person acts on: under a minute is "just now".
  if (ms < MINUTE) return says.now
  if (ms < HOUR) return says.m(Math.round(ms / MINUTE))

  return says.h(Math.round(ms / HOUR))
}

function testsText(outcome: CheckOutcome): string {
  const says = words()
  if (outcome.status === 'timeout') return says.testsTimeout
  if (outcome.status === 'error') return says.testsNotStarted
  if (ranNone(outcome)) return says.testsNone
  // A failing run with every counted test passed (a coverage gate, a late crash) has no honest count.
  const isCounted = outcome.total !== null && !(outcome.status === 'fail' && (outcome.passed ?? 0) >= outcome.total)
  if (isCounted) return says.testsCount(outcome.passed, outcome.total ?? 0)

  return outcome.status === 'pass' ? says.testsPassed : says.testsFailed
}

function lintText(outcome: CheckOutcome): string {
  const says = words()
  if (outcome.status === 'timeout') return says.lintTimeout
  if (outcome.status === 'error') return says.lintNotStarted
  if (outcome.status === 'pass') return says.lintClean

  return outcome.errors !== null && outcome.errors > 0 ? says.lintErrors(outcome.errors) : says.lintFailed
}

export function badgeText(badge: TestBadge, now: number): string | undefined {
  const parts: string[] = []
  if (badge.tests !== null) parts.push(testsText(badge.tests))
  if (badge.lint !== null) parts.push(lintText(badge.lint))
  if (badge.isRunning) return parts.length === 0 ? words().testsRunning : `${parts.join(' · ')} · ${words().runningTail}`
  if (parts.length === 0 || badge.finishedAt === null) return undefined

  return `${parts.join(' · ')} · ${ago(now - badge.finishedAt)}`
}

// The status line (drawn as a warning) holds a failure, or a run that tested nothing.
export const needsLook = (badge: TestBadge): boolean => isFailing(badge) || (badge.tests !== null && ranNone(badge.tests))

export function isFailing(badge: TestBadge): boolean {
  return [badge.tests, badge.lint].some(outcome => outcome !== null && outcome.status !== 'pass')
}

export function failuresOf(badge: TestBadge): Failure[] {
  return [...(badge.tests?.failures ?? []), ...(badge.lint?.failures ?? [])]
}
