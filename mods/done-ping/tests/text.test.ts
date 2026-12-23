import { expect, test } from 'claude-code/testing'

import { afplayArgv, asnOf, frontBundleOf, osascriptArgv, soundOf, terminalNotifierArgv } from '../hooks/notifier'
import { donePing, durationText, editedPath, isTestCommand, parseSeconds, permissionPing, plainSnippet, projectOf, questionPing } from '../hooks/ping'
import { setLang } from '../hooks/lang'
import { appMessage } from '../hooks/ring'

test('a done ping: outcome in the title, the project as subtitle, facts in the body', () => {
  setLang('tr')
  expect(durationText(134_000)).toBe('2 dk 14 sn')
  expect(durationText(3_720_000)).toBe('1 sa 2 dk')
  expect(durationText(45_000)).toBe('45 sn')
  expect(projectOf('/Users/me/code/eliti')).toBe('eliti')
  expect(projectOf('C:\\work\\eliti')).toBe('eliti')
  expect(projectOf('/')).toBe('Claude')
  expect(donePing({ project: 'eliti', durationMs: 134_000, files: 3, tests: 'pass' })).toEqual({
    kind: 'done', project: 'eliti', title: 'Tur bitti', subtitle: 'eliti', body: 'testler geçti · 3 dosya', detail: 'testler geçti · 3 dosya değişti · 2 dk 14 sn',
  })
})

test('with no facts the body says how long it took; failing tests say so', () => {
  setLang('tr')
  expect(donePing({ project: 'x', durationMs: 61_000, files: 0, tests: null })).toMatchObject({ body: '1 dk 1 sn sürdü', detail: '1 dk 1 sn' })
  expect(donePing({ project: 'x', durationMs: 61_000, files: 1, tests: 'fail' })).toMatchObject({ kind: 'fail', body: 'testler başarısız · 1 dosya' })
  expect(isTestCommand('npm run test -- --watch=false')).toBe(true)
  expect(isTestCommand('pnpm test')).toBe(true)
  expect(isTestCommand('go test ./...')).toBe(true)
  expect(isTestCommand('ls -la')).toBe(false)
})

test('the body is cut to 80 characters and code blocks are left out', () => {
  const snippet = plainSnippet(`${'kelime '.repeat(30)}`)
  expect(snippet.length).toBe(80)
  expect(snippet.endsWith('…')).toBe(true)
  expect(plainSnippet('Bak:\n```ts\nconst a = 1\n```\n[doküman](https://x.dev) hazır')).toBe('Bak: doküman hazır')
})

test('a waiting ping names the tool but never shows a command or code', () => {
  setLang('tr')
  expect(permissionPing('eliti', 'Bash', { command: 'curl -H "Authorization: sk-123" x' })).toMatchObject({ title: 'Onay bekliyor', subtitle: 'eliti', body: 'komut çalıştırma izni' })
  expect(permissionPing('eliti', 'Edit', { file_path: '/w/src/app.ts' }).body).toBe('dosya düzenleme · app.ts')
  expect(permissionPing('eliti', 'WebFetch', { url: 'https://docs.example.com/a?token=1' }).body).toBe('web sayfası · docs.example.com')
  expect(permissionPing('eliti', 'Mystery', {}).body).toBe('Mystery izni')
  expect(permissionPing('eliti', 'mcp__plugin_x__do_thing', {}).body).toBe('do thing izni')
  expect(permissionPing('eliti', 'mcp__github__create_issue', { path: '/w/a.md' }).body).toBe('create issue · a.md')
  expect(questionPing('eliti', { questions: [{ question: 'Hangi kütüphane? `rm -rf` mi?' }] })).toMatchObject({ title: 'Cevap bekliyor', body: 'Hangi kütüphane? mi?' })
  expect(appMessage(permissionPing('eliti', 'Bash', { command: 'ls' }))).toBe('Onay bekliyor · eliti\nkomut çalıştırma izni')
})

test('tool names read as plain words in English too', () => {
  setLang('en')
  expect(permissionPing('eliti', 'Write', { file_path: '/w/a.ts' }).body).toBe('file write · a.ts')
  expect(permissionPing('eliti', 'Bash', { command: 'ls' }).body).toBe('permission to run a command')
  expect(permissionPing('eliti', 'mcp__plugin_x__do_thing', {}).body).toBe('do thing permission')
  setLang('tr')
})

test('the notification text goes in as argv, never inside the script', () => {
  const ping = { kind: 'done' as const, project: 'p', title: 'T', subtitle: 'S', body: 'say "hi" & rm -rf', detail: '' }
  const argv = osascriptArgv(ping, { kind: 'name', name: 'Glass' })
  expect(argv[0]).toBe('osascript')
  expect(argv.slice(0, 7).join(' ')).not.toContain('rm -rf')
  expect(argv.slice(7)).toEqual(['say "hi" & rm -rf', 'T', 'S', 'Glass'])
  expect(argv[4]).toContain('subtitle (item 3 of argv) sound name (item 4 of argv)')
  expect(osascriptArgv(ping, { kind: 'none' })[4]).not.toContain('sound name')
})

test('sounds: a system name, a legacy system path, a file, or none', () => {
  expect(soundOf('Hero')).toEqual({ kind: 'name', name: 'Hero' })
  expect(soundOf('/System/Library/Sounds/Glass.aiff')).toEqual({ kind: 'name', name: 'Glass' })
  expect(soundOf('/Users/me/ding.wav')).toEqual({ kind: 'file', path: '/Users/me/ding.wav' })
  expect(soundOf('none')).toEqual({ kind: 'none' })
  expect(afplayArgv(soundOf('/Users/me/ding.wav'))).toEqual(['afplay', '/Users/me/ding.wav'])
  expect(afplayArgv(soundOf('Glass'))).toBeNull()
})

test('terminal-notifier carries the host app as sender and groups by project', () => {
  const ping = { kind: 'wait' as const, project: 'p', title: 'Cevap bekliyor', subtitle: 'p', body: 'Hangisi?', detail: 'Hangisi?' }
  const argv = terminalNotifierArgv({ path: '/opt/homebrew/bin/terminal-notifier', ping, sound: { kind: 'name', name: 'Glass' }, sender: 'com.anthropic.claudefordesktop' })
  expect(argv).toEqual([
    '/opt/homebrew/bin/terminal-notifier', '-title', 'Cevap bekliyor', '-subtitle', 'p', '-message', 'Hangisi?',
    '-group', 'done-ping:p', '-sender', 'com.anthropic.claudefordesktop', '-activate', 'com.anthropic.claudefordesktop', '-sound', 'Glass',
  ])
})

test('the frontmost app is read from lsappinfo', () => {
  expect(asnOf('ASN:0x0-0x68f68f:\n')).toBe('ASN:0x0-0x68f68f')
  expect(frontBundleOf('"CFBundleIdentifier"="com.apple.Terminal"')).toBe('com.apple.Terminal')
  expect(frontBundleOf('[ NULL ] ASN:0x0-0x1: (in front)\n    bundleID="com.anthropic.claudefordesktop"')).toBe('com.anthropic.claudefordesktop')
  expect(frontBundleOf('')).toBeNull()
})

test('thresholds parse as seconds or minutes, and only edit tools count as changes', () => {
  expect(parseSeconds('90')).toBe(90)
  expect(parseSeconds('2m')).toBe(120)
  expect(parseSeconds('3dk')).toBe(180)
  expect(parseSeconds('soon')).toBeNull()
  expect(editedPath({ tool: 'Edit', file_path: 'a.ts' })).toBe('a.ts')
  expect(editedPath({ tool: 'Read', file_path: 'a.ts' })).toBeNull()
})

test('a permission to run a command reads the same in either shell, and a Windows file by its name', () => {
  setLang('en')
  const bash = permissionPing('eliti', 'Bash', { command: 'dir' })
  expect(permissionPing('eliti', 'PowerShell', { command: 'dir' })).toEqual(bash)
  expect(permissionPing('eliti', 'Write', { file_path: 'C:\\work\\eliti\\a.ts' }).body).toContain('a.ts')
  expect(permissionPing('eliti', 'Write', { file_path: 'C:\\work\\eliti\\a.ts' }).body).not.toContain('work')
})
