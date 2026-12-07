// A detail card never shows a secret, nor offers one to copy: each shape the review named, one case a line. The
// made-up keys are joined at run time, so the repository's own secret guard does not take them for real ones.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { peekOf } from '../hooks/plain-peek'
import { isSecret } from '../hooks/plain-secret'

const HIDDEN = 'gizli bilgi olabilir, gösterilmiyor'
const made = (...parts: string[]): string => parts.join('')
const TOKEN = made('abcdefghij', 'klmnopqrst', 'uvwxyz0123', '456789')
const bash = (command: string) => peekOf({ tool: 'Bash', input: { command }, output: { stdout: 'ok' } }, 'tr')
const hides = (command: string) => {
  const peek = bash(command)
  expect(peek?.fact).toBe(HIDDEN)
  expect(peek?.parts).toEqual([])
  expect(peek?.copy).toBeUndefined()
}

test('YAML password left unquoted', () => hides(made('printf "pass', 'word: hunter2\\n" > cfg.yml')))
test('npm _authToken=', () => hides(made('echo "//registry.npmjs.org/:_auth', 'Token=', TOKEN, '" >> npm.txt')))
test('X-Api-Key header', () => hides(made('curl -H "X-Api', '-Key: 123" https://api.example.com')))
test('Authorization header', () => hides(made('curl -H "Author', 'ization: Basic 123" https://api.example.com')))
test('curl -u user:pass', () => hides(made('curl -u admin', ':hunter2 https://api.example.com')))
test('user and token in a web address', () => hides(made('git clone https://me', ':tok123@github.com/x/y')))
test('?token= in a web address', () => hides(made('curl "https://x.example.com/a?to', 'ken=abc123"')))
test('?key= in a web address', () => hides(made('curl "https://x.example.com/a?k', 'ey=abc123"')))
test('?access_token= in a web address', () => hides(made('curl "https://x.example.com/a?b=1&access_to', 'ken=abc123"')))
test('AWS key', () => hides(made('aws configure set id ', 'AK', 'IA', 'ABCDEFGHIJKLMNOP')))
test('github_pat_', () => hides(made('echo ', 'github', '_pat_', TOKEN)))
test('ghp_', () => hides(made('echo ', 'gh', 'p_', TOKEN)))
test('gho_', () => hides(made('echo ', 'gh', 'o_', TOKEN)))
test('glpat-', () => hides(made('echo ', 'gl', 'pat-', TOKEN)))
test('Google key', () => hides(made('echo ', 'AI', 'za', TOKEN)))
test('npm_…', () => hides(made('echo ', 'np', 'm_', TOKEN)))
test('Slack xox…', () => hides(made('echo ', 'xo', 'xb-', '1234567890-abcdef')))
test('sk-…', () => hides(made('echo ', 's', 'k-', TOKEN)))
test('a JWT', () => hides(made('echo ', 'ey', 'JhbGciOiJIUzI1NiJ9', '.', 'eyJzdWIiOiIxMjM0NTY3', '.', 'dozjgNryP4J3jVmNHl0w5N')))
for (const name of ['.envrc', 'keys/app.jks', 'certs/client.p12', 'certs/server.pem', 'gcp/service-account-prod.json', '.npmrc', '.netrc', '.pgpass']) {
  test(`a secret file by its name: ${name}`, () => {
    expect(peekOf({ tool: 'Read', input: { file_path: `/w/${name}` }, output: { file: { content: 'x' } } }, 'tr')?.fact).toBe(HIDDEN)
  })
}
test('a search for a secret, or in a secret file, hides its card', () => {
  expect(peekOf({ tool: 'Grep', input: { pattern: made('gh', 'p_', TOKEN) }, output: 'a.ts' }, 'tr')?.fact).toBe(HIDDEN)
  expect(peekOf({ tool: 'Grep', input: { pattern: 'x', path: '/w/.env' }, output: 'a' }, 'tr')?.fact).toBe(HIDDEN)
  expect(peekOf({ tool: 'Glob', input: { pattern: '*.ts', path: '/w/.npmrc' }, output: 'a' }, 'tr')?.fact).toBe(HIDDEN)
})
test('plain code that only names a key or a token stays shown', () => {
  for (const code of ['<Box key="plain-0">', 'const tokens = 3', "author: 'x'", '{ key: 1 }', 'const skip = true', 'https://example.com/a?page=2']) expect(isSecret([code])).toBe(false)
})
