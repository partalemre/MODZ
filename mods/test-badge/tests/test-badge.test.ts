import { expect, test } from 'claude-code/testing'

import { detect, isSource, spawnArgv } from '../hooks/detect'
import type { RootInfo } from '../hooks/detect'
import { openCandidates, pathOf } from '../hooks/open'
import { relative } from '../hooks/text'
import { setLang } from '../hooks/lang'
import { badgeText, parseLint, parseTests } from '../hooks/parse'

const root = (names: string[], texts: Record<string, string> = {}, vendor: string[] = []): RootInfo =>
  ({ names: new Set(names), texts, hasVendorBin: tool => vendor.includes(tool) })
const NONE = { test: '', lint: '' }
const CTX = { root: '/w', goModule: null }
const pkg = (scripts: Record<string, string>) => JSON.stringify({ scripts })

test('commands are detected per ecosystem, and config overrides win', () => {
  expect(detect(root(['package.json'], { 'package.json': pkg({ test: 'vitest', lint: 'eslint .' }) }), NONE))
    .toEqual({ test: ['npm', 'run', '--silent', 'test'], lint: ['npm', 'run', '--silent', 'lint'] })
  expect(detect(root(['package.json', 'pnpm-lock.yaml'], { 'package.json': pkg({ test: 'jest' }) }), NONE).test).toEqual(['pnpm', 'test'])
  expect(detect(root(['package.json'], { 'package.json': pkg({ test: 'echo "Error: no test specified" && exit 1' }) }), NONE).test).toBeNull()
  expect(detect(root(['pyproject.toml'], { 'pyproject.toml': '[tool.pytest.ini_options]' }), NONE).test).toEqual(['python3', '-m', 'pytest', '-q'])
  expect(detect(root(['go.mod']), NONE).test).toEqual(['go', 'test', './...'])
  expect(detect(root(['Cargo.toml']), NONE).test).toEqual(['cargo', 'test', '-q'])
  expect(detect(root(['phpunit.xml', 'phpstan.neon'], {}, ['phpunit', 'phpstan']), NONE))
    .toEqual({ test: ['vendor/bin/phpunit'], lint: ['vendor/bin/phpstan', 'analyse', '--no-progress', '--no-ansi'] })
  expect(detect(root(['pubspec.yaml', 'test'], { 'pubspec.yaml': 'dependencies:\n  flutter:\n    sdk: flutter' }), NONE).test).toEqual(['flutter', 'test'])
  expect(detect(root(['pubspec.yaml', 'test'], { 'pubspec.yaml': 'name: cli' }), NONE).test).toEqual(['dart', 'test'])
  expect(detect(root(['pubspec.yaml'], { 'pubspec.yaml': 'sdk: flutter' }), NONE).test).toBeNull()
  expect(detect(root(['README.md']), NONE)).toEqual({ test: null, lint: null })
  expect(detect(root(['go.mod']), { test: 'make check', lint: '' }).test).toEqual(['/bin/sh', '-c', 'make check'])
})

test('Gradle, Maven, SwiftPM, rspec, unittest and Deno are detected; Python uses the project’s own environment', () => {
  const testOf = (names: string[], texts: Record<string, string> = {}) => detect(root(names, texts), NONE).test
  expect(testOf(['build.gradle.kts', 'gradlew'])).toEqual(['./gradlew', 'test', '-q'])
  expect(testOf(['build.gradle'])).toEqual(['gradle', 'test', '-q'])
  expect(testOf(['pom.xml'])).toEqual(['mvn', '-q', 'test'])
  expect(testOf(['pom.xml', 'mvnw'])).toEqual(['./mvnw', '-q', 'test'])
  expect(testOf(['Package.swift'])).toEqual(['swift', 'test'])
  expect(testOf(['Gemfile', '.rspec', 'spec'])).toEqual(['bundle', 'exec', 'rspec'])
  expect(testOf(['deno.json'])).toEqual(['deno', 'test'])
  expect(testOf(['pyproject.toml', 'tests'], { 'pyproject.toml': '[project]' })).toEqual(['python3', '-m', 'unittest', 'discover', '-s', 'tests', '-t', '.'])
  expect(testOf(['pyproject.toml', '.venv', 'uv.lock'], { 'pyproject.toml': 'pytest' })).toEqual(['.venv/bin/python', '-m', 'pytest', '-q'])
  expect(testOf(['pytest.ini', 'poetry.lock'])).toEqual(['poetry', 'run', 'python', '-m', 'pytest', '-q'])
  // An Xcode project needs a scheme and a simulator: no command is safe to guess.
  expect(testOf(['App.xcodeproj', 'App'])).toBeNull()
  expect(spawnArgv(['.venv/bin/python', '-m', 'pytest'], true)).toEqual(['cmd', '/c', '.venv\\Scripts\\python', '-m', 'pytest'])
})

test('rspec, XCTest, unittest, Deno and Maven counts are read', () => {
  const counts = (out: string, code = 0) => { const o = parseTests(out, code, CTX); return [o.passed, o.total] }
  expect(counts('12 examples, 1 failure', 1)).toEqual([11, 12])
  expect(counts('Executed 9 tests, with 2 failures (0 unexpected) in 0.1 seconds', 1)).toEqual([7, 9])
  expect(counts('Ran 5 tests in 0.002s\n\nFAILED (failures=1, errors=1)', 1)).toEqual([3, 5])
  expect(counts('Ran 5 tests in 0.002s\n\nOK')).toEqual([5, 5])
  expect(counts('ok | 6 passed | 1 failed (20ms)', 1)).toEqual([6, 7])
  expect(counts('[ERROR] Tests run: 10, Failures: 1, Errors: 1, Skipped: 2', 1)).toEqual([6, 8])
  expect(counts('FAILURE: Build failed with an exception.\n\n42 tests completed, 1 failed, 2 skipped', 1)).toEqual([39, 40])
  expect(counts('5 tests completed, 2 failed', 1)).toEqual([3, 5])
})

test('only source files count as edits', () => {
  expect(isSource('/w/src/app.tsx')).toBe(true)
  expect(isSource('/w/main.go')).toBe(true)
  expect(isSource('/w/README.md')).toBe(false)
  expect(isSource('/w/.env')).toBe(false)
})

test('test counts are read from common runners', () => {
  const counts = (out: string, code = 0) => { const o = parseTests(out, code, CTX); return [o.passed, o.total, o.status] }
  expect(counts('Tests:       1 failed, 41 passed, 42 total', 1)).toEqual([41, 42, 'fail'])
  expect(counts(' \u001b[32mTests\u001b[39m  42 passed (42)')).toEqual([42, 42, 'pass'])
  expect(counts('==== 40 passed, 2 failed in 1.20s ====', 1)).toEqual([40, 42, 'fail'])
  expect(counts('test result: ok. 3 passed; 0 failed; 0 ignored\ntest result: ok. 2 passed; 0 failed;')).toEqual([5, 5, 'pass'])
  expect(counts('  7 passing (20ms)\n  1 failing', 1)).toEqual([7, 8, 'fail'])
  expect(counts('# tests 4\n# pass 4\n# fail 0')).toEqual([4, 4, 'pass'])
  expect(counts(' 12 pass\n 0 fail\nRan 12 tests')).toEqual([12, 12, 'pass'])
  expect(counts('OK (42 tests, 80 assertions)')).toEqual([42, 42, 'pass'])
  expect(counts('Tests: 10, Assertions: 20, Failures: 2.', 1)).toEqual([8, 10, 'fail'])
  // go test counts packages, not tests: no count is shown rather than "1 test failed" for a package.
  expect(counts('ok  \texample.com/a\t0.1s\nFAIL\texample.com/b\t0.2s\nFAIL', 1)).toEqual([null, null, 'fail'])
  expect(counts('ok  \texample.com/a\t0.1s')).toEqual([null, null, 'pass'])
  expect(counts('something went wrong', 2)).toEqual([null, null, 'fail'])
})

// Amber "no tests ran" only when the output says nothing was collected and nothing went wrong; a crash or a bad path is red.
test('each runner tells zero tests apart from a crash, a bad path and a failure', () => {
  const state = (out: string, code: number) => { const o = parseTests(out, code, CTX); return o.status === 'pass' && o.total === 0 ? 'none' : o.status }
  const none = [
    ['collected 0 items\n\n===== no tests ran in 0.01s =====', 5],
    ['No tests found, exiting with code 1\nRun with `--passWithNoTests` to exit with code 0\nPattern:  - 0 matches', 1],
    ['No tests found, exiting with code 0\nPattern:  - 0 matches', 0],
    ['No test files found, exiting with code 1\n\ninclude: **/*.test.ts', 1],
    ['?   \texample.com/a\t[no test files]', 0],
    ['ok  \texample.com/a\t0.1s [no tests to run]\n?   \texample.com/b\t[no test files]', 0],
    ['running 0 tests\n\ntest result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 4 filtered out', 0],
    ['bun test v1.3.14\nerror: 0 test files matching **{.test,.spec,_test_,_spec_}.{js,ts,jsx,tsx} in --cwd="/w"', 1],
    [' 0 pass\n 0 fail\nRan 0 tests across 1 file. [7.00ms]', 0],
    ['No tests ran.', 79],
  ] as const
  const failed = [
    ['INTERNALERROR> Traceback (most recent call last):\nINTERNALERROR> KeyError: \'x\'\n\nno tests ran in 0.20s', 3],
    ['ERROR: file or directory not found: tests/test_nope.py\n\nno tests ran in 0.00s', 4],
    ['ERROR: usage: pytest [options] [file_or_dir]\npytest: error: unrecognized arguments: --nope', 4],
    ['==== ERRORS ====\nE   ImportError: x\n==== 1 error in 0.12s ====\nInterrupted: 1 error during collection', 2],
    ['!!!!!!!!!! KeyboardInterrupt !!!!!!!!!!\n===== no tests ran in 0.31s =====', 2],
    ['!!!!! _pytest.outcomes.Exit: stop here !!!!!\n===== no tests ran in 0.02s =====', 2],
    ['No tests found, exiting with code 1\nPattern: tests/nope - 0 matches', 1],
    ['No test files found, exiting with code 1\n\nfilter:  tests/nope\ninclude: **/*.test.ts', 1],
    ['Error: Cannot find module \'x\'\nNo test files found, exiting with code 1', 1],
    ['The following filters did not match any test files in --cwd="/w":\n nope', 1],
    ['go: warning: "./nope/..." matched no packages\nno packages to test', 1],
    // go test exits 0 when no package has tests; a non-zero exit (here go vet after &&) broke something else.
    ['?   \texample.com/b\t[no test files]\n# example.com/a\nvet: a.go:3:2: unreachable code', 1],
    ['error[E0425]: cannot find value `x`\nerror: could not compile `app`', 101],
    ['FAILURE: Build failed with an exception.\n> No tests found for given includes: [x](--tests filter)', 1],
    ['Test directory "test" not found.', 1],
    ['No tests ran.\nNo tests match regular expression "nope".', 79],
  ] as const
  for (const [out, code] of none) expect([out, state(out, code)]).toEqual([out, 'none'])
  for (const [out, code] of failed) expect([out, state(out, code)]).toEqual([out, 'fail'])
  expect(state('==== 40 passed, 2 failed in 1.20s ====', 1)).toBe('fail')
})

test('lint errors are read from eslint, tsc and phpstan', () => {
  expect(parseLint('✖ 3 problems (2 errors, 1 warning)', 1, CTX).errors).toBe(2)
  expect(parseLint('Found 1 error in src/a.ts:3', 2, CTX).errors).toBe(1)
  expect(parseLint(' [ERROR] Found 4 errors', 1, CTX).errors).toBe(4)
  expect(parseLint('', 0, CTX)).toMatchObject({ status: 'pass', errors: 0 })
  expect(parseLint('boom', 1, CTX)).toMatchObject({ status: 'fail', errors: null })
})

const outcome = (over: object) => ({ status: 'pass' as const, passed: null, total: null, errors: null, failures: [], tail: [], ...over })

test('the badge reads like "testler 41/42 · yazım kuralları: 2 hata · 4 sn önce"', () => {
  setLang('tr')
  const badge = {
    tests: outcome({ status: 'fail', passed: 41, total: 42 }),
    lint: outcome({ status: 'fail', errors: 2 }),
    root: '/w', finishedAt: 1000, durationMs: 3000, isRunning: false,
  }
  expect(badgeText(badge, 5000)).toBe('testler 41/42 · yazım kuralları: 2 hata · 4 sn önce')
  expect(badgeText({ ...badge, isRunning: true }, 5000)).toBe('testler 41/42 · yazım kuralları: 2 hata · çalışıyor…')
  expect(badgeText({ ...badge, tests: null, lint: outcome({ status: 'timeout' }) }, 125_000)).toBe('yazım kuralları çok uzun sürdü · 2 dk önce')
  expect(badgeText({ ...badge, tests: outcome({}), lint: outcome({ errors: 0 }) }, 1000)).toBe('testler geçti · yazım kuralları tamam · 0 sn önce')
  // A coverage gate fails a run whose every test passed: the status line says it failed, not 42/42.
  expect(badgeText({ ...badge, tests: outcome({ status: 'fail', passed: 42, total: 42 }), lint: null }, 2000)).toBe('testler başarısız · 1 sn önce')
})

test('a failure row opens VS Code at the line, or the configured command, never through a shell', () => {
  expect(openCandidates('', { path: '/w/a.ts', line: 12 })[0]).toEqual(['code', '-g', '/w/a.ts:12'])
  expect(openCandidates('cursor -g {file}:{line}', { path: '/w/my file.ts', line: 3 })).toEqual([['cursor', '-g', '/w/my file.ts:3']])
})

test('Windows: no nice or /bin/sh, scripts go through cmd, and a path cmd would misread is not handed to it', () => {
  expect(spawnArgv(['npm', 'test'], false)).toEqual(['nice', '-n', '10', 'npm', 'test'])
  expect(spawnArgv(['npm', 'run', '--silent', 'test'], true)).toEqual(['cmd', '/c', 'npm', 'run', '--silent', 'test'])
  expect(spawnArgv(['/bin/sh', '-c', 'make check'], true)).toEqual(['cmd', '/c', 'make check'])
  expect(spawnArgv(['python3', '-m', 'pytest', '-q'], true)).toEqual(['cmd', '/c', 'python', '-m', 'pytest', '-q'])
  expect(spawnArgv(['vendor/bin/phpunit'], true)).toEqual(['cmd', '/c', 'vendor\\bin\\phpunit'])
  expect(openCandidates('', { path: 'C:/w/a.ts', line: 3 }, true)[0]).toEqual(['cmd', '/c', 'code', '-g', 'C:/w/a.ts:3'])
  expect(openCandidates('', { path: 'C:/w/a&calc.ts', line: 3 }, true)).toEqual([])
  expect(relative('C:\\w\\src\\a.ts', { root: 'C:\\w', goModule: null })).toBe('src/a.ts')
  expect(pathOf({ suite: 'unit', file: 'D:/o/a.ts', line: 1, name: 'x', message: '' }, 'C:/w')).toBe('D:/o/a.ts')
  expect(parseLint('C:\\w\\src\\a.ts\n   3:7  error  bad  rule', 1, { root: 'C:\\w', goModule: null }).failures[0]?.file).toBe('src/a.ts')
})
