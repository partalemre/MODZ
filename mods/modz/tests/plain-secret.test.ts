// A detail card never shows a secret, nor offers one to copy: each shape the review named, one case a line. The
// made-up keys are joined at run time, so the repository's own secret guard does not take them for real ones.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { peekOf } from '../hooks/plain-peek'
import { isSecret } from '../hooks/kit/secret'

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
// Added in the second review (2026-12-07).
test('DB_PASS=', () => hides(made('DB_PA', 'SS=hunter22 npm start')))
test('a PWD name', () => hides(made('export MYSQL_P', 'WD=hunter22')))
test('mysql -p<password>', () => hides(made('mysql -u root -p', 'hunter22 shop')))
test('psql -p<password>', () => hides(made('psql -h db -U me -p', 'hunter22')))
test('sk_live_', () => hides(made('echo ', 'sk', '_live_', TOKEN)))
test('rk_live_', () => hides(made('echo ', 'rk', '_live_', TOKEN)))
test('hf_', () => hides(made('echo ', 'h', 'f_', TOKEN)))
test('whsec_', () => hides(made('echo ', 'wh', 'sec_', TOKEN)))
test('Cookie: header', () => hides(made('curl -H "Coo', 'kie: session=abc123" https://x.example.com')))
test('password= unquoted', () => hides(made('./run --conf pass', 'word=hunter22')))
test('api_key= unquoted', () => hides(made('./run api', '_key=', TOKEN)))
test('db.password=', () => hides(made("printf 'db.pass", "word=hunter22' >> app.properties")))
test('an upper-case key name with a long value', () => hides(made('export OPENAI_API', '_KEY=', TOKEN)))
test('what came back is checked before it is cut', () => {
  const lines = Array.from({ length: 200 }, (_, at) => `line ${at}`)
  const output = [...lines, made('API', '_KEY=', TOKEN)].join('\n')
  expect(peekOf({ tool: 'Bash', input: { command: 'cat .config/app' }, output: { stdout: output } }, 'tr')?.fact).toBe(HIDDEN)
})
test('a secret file named inside a command', () => {
  for (const command of ['cat ~/.aws/credentials | head', 'source .env && npm start', 'cat .envrc', 'openssl x509 -in ./certs/server.key -text', 'cp ~/.npmrc /tmp/x']) hides(command)
})
test('a key set with spaces round =, quoted, letters and digits', () => {
  hides(made('STRIPE_SECRET', '_KEY = "', 'abcd1234efgh5678ijkl', '"'))
  hides(made("GITHUB_TO", "KEN = '", TOKEN, "'"))
})
test('what came back may name a secret file without hiding the card: a listing, a status, a public key', () => {
  const listed = (stdout: string) => peekOf({ tool: 'Bash', input: { command: 'ls -la' }, output: { stdout } }, 'tr')?.fact
  for (const stdout of ['-rw-r--r--  1 me  staff  120 Dec  7 10:00 .env', '\tmodified:   .env.example', 'PWD=/Users/me/Projects']) expect(listed(stdout)).not.toBe(HIDDEN)
  expect(isSecret(['cat ~/.ssh/id_ed25519.pub'])).toBe(false)
  expect(isSecret(['cat ~/.ssh/id_ed25519'])).toBe(true)
})
test('plain code that names a key, a token or a password is no secret', () => {
  const code = ['const MAX_TOKENS = 3', 'SORT_KEY = "name"', 'password: string', 'apiKey: string', 'passwordLabel: "Şifre"', 'const PAGE_KEY = 12', 'apiKey?: Secret', 'secret: boolean', 'token: abc', "const STORE_KEY = 'session-budget.enabled'", 'grep -rn credentials mods/', 'if (e.key === "x") return', 'const k = props.key', "const HISTORY_KEY = 'hud-pro.history.v2-2026'"]
  for (const line of code) expect([line, isSecret([line])]).toEqual([line, false])
})
test('plain code that only names a key or a token stays shown', () => {
  for (const code of ['<Box key="plain-0">', 'const tokens = 3', "author: 'x'", '{ key: 1 }', 'const skip = true', 'https://example.com/a?page=2']) expect(isSecret([code])).toBe(false)
})
