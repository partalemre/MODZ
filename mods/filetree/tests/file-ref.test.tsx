// The kit's file reference (kit/file-peek.ts, file-peek-read.ts, file-ref.tsx): what a hover card says, what is read
// for it and how little, and the element every mod draws a file name with.
import { expect, test } from 'claude-code/testing'

import { firstLines, isSecretPath, looksBinary, looksSecret, peekCard, shortMiddle, sizeText } from '../hooks/kit/file-peek'
import { fileHrefs, fileLinkProps, fileLinksKey, pathOfHref } from '../hooks/kit/file-links'
import { fileLink, fileSide, learnAddedFolder, learnRealFolder } from '../hooks/kit/file-side'
import { cachedPeeks, peekCache, type PeekIo, PEEK_LIMITS, warmPeeks } from '../hooks/kit/file-peek-read'
import { setLang } from '../hooks/kit/lang'
import { readSessionCwd } from '../hooks/kit/session-dirs'

const NOW = 1_800_000_000_000
const DAY = 86_400_000

type Disk = Record<string, { text?: string; size?: number; kind?: string }>

// A disk and a log of every call made against it.
function ioOf(disk: Disk, os: PeekIo['os'] = 'darwin') {
  const calls: string[] = []
  const io: PeekIo = {
    os,
    stat: async path => {
      calls.push(`stat ${path}`)
      const f = disk[path]
      if (!f) throw new Error(`ENOENT ${path}`)
      return { kind: f.kind ?? 'file', size: f.size ?? f.text?.length ?? 0, mtimeMs: NOW - 2 * DAY }
    },
    read: async path => {
      calls.push(`read ${path}`)
      return disk[path]?.text ?? ''
    },
    readBytes: async path => {
      calls.push(`bytes ${path}`)
      return 'AAAA'
    },
    run: async argv => {
      calls.push(argv.join(' '))
      if (argv[0] === 'head') return { exitCode: 0, stdout: (disk[argv.at(-1) ?? '']?.text ?? '').slice(0, Number(argv[2])) }
      if (argv[0] === 'sips' && argv[1] === '-g') return { exitCode: 0, stdout: 'pixelWidth: 800\n  pixelHeight: 600\n' }
      return { exitCode: 0, stdout: '' }
    },
    thumbDir: '/tmp/modz-thumbs',
  }
  return { io, calls }
}

test('the pure helpers: secrets by name, binary bytes, lines made safe, a path cut in its middle', () => {
  const secret = ['/w/.env', '/w/.env.local', '/w/.envrc', '/w/id_ed25519', '/w/keys/server.pem', '/h/.ssh/config', '/w/credentials.json', '/h/.credentials.json', '/h/.pgpass', '/w/prod.tfvars', '/h/.config/gh/hosts.yml', '/h/.claude.json', '/h/.netrc', '/h/.zshrc', '/h/.zprofile', '/h/.bashrc', '/h/.bash_profile', '/h/.profile']
  for (const path of secret) expect(isSecretPath(path)).toBe(true)
  for (const path of ['/w/.env.example', '/w/src/env.ts', '/w/README.md']) expect(isSecretPath(path)).toBe(false)
  expect(looksBinary('ab\u0000cd')).toBe(true)
  expect(looksBinary('plain words')).toBe(false)
  expect(firstLines('a\tb\r\nc\u001b[31mred\n\n\n', { lines: 8, cols: 72 })).toEqual(['a  b', 'c[31mred'])
  expect(firstLines('x'.repeat(100), { lines: 1, cols: 10 })).toEqual([`${'x'.repeat(9)}…`])
  const cut = shortMiddle('mods/savvy-progress/hooks/deep/inside/memory.ts', 24)
  expect([...cut].length).toBe(24)
  expect(cut).toContain('…')
  expect(cut.endsWith('memory.ts')).toBe(true)
  expect(sizeText(2048)).toBe('2.0 KB')
})

test('a line that looks like a key hides the whole card; ordinary code does not', () => {
  // Made up and put together here, so no scanner takes this file for one holding keys.
  const fake = (head: string, body: string) => `${head}${body}`
  const lines = [fake('OPENAI=sk', '-abcdefghijklmnop1234'), fake('token gh', 'p_abcdefghijklmnopqrstuvwxyz12'), fake('xox', 'b-123456789012-abc'), fake('AK', 'IAABCDEFGHIJKLMNOP'), fake('-----BEGIN RSA PRIV', 'ATE KEY-----'), fake('API_KEY', '=hunter2hunter2'), fake('GITHUB_TOKEN', ': abcd1234'), fake('DB_PASSWORD', ' = "pa55word"')]
  for (const line of lines) expect(looksSecret(`x\n${line}\n`)).toBe(true)
  for (const line of ['password: string', 'const key = map.get(k)', 'export const TOKEN_TTL_MS = 5_000']) expect(looksSecret(line)).toBe(false)
})

test('the card says what a file is, in Turkish too, and what it cannot show', () => {
  setLang('tr')
  const text = peekCard({ path: '/w/a.ts', state: 'text', size: 2048, mtimeMs: NOW - 3 * DAY, lines: ['const a = 1'] }, NOW)
  expect(text.facts).toBe('TS metin · 2,0 KB · 3 gün önce değişti')
  expect(text.lines).toEqual(['const a = 1'])
  expect(peekCard({ path: '/w/.env', state: 'secret' }, NOW).note).toBe('Gizli olabilir, önizleme yok.')
  expect(peekCard({ path: '/w/gone.ts', state: 'missing' }, NOW).note).toBe('Bu dosya artık yok.')
  setLang('en')
  expect(peekCard({ path: '/w/p.png', state: 'image', size: 10, pixels: { width: 800, height: 600 } }, NOW).facts).toContain('800×600')
})

test('reading: a secret-looking file is never read, a missing one says so, a big one is read only at its head', async () => {
  const big = `${'line\n'.repeat(5000)}`
  const { io, calls } = ioOf({ '/w/.env': { text: 'KEY=1' }, '/w/big.log': { text: big }, '/w/a.ts': { text: 'export const a = 1\n' }, '/w/bin.dat': { text: 'MZ\u0000\u0000' } })
  const cache = peekCache()
  expect(await warmPeeks(cache, io, { paths: ['/w/.env', '/w/gone.ts', '/w/big.log', '/w/a.ts', '/w/bin.dat'], now: NOW })).toBe(true)
  const got = cachedPeeks(cache, ['/w/.env', '/w/gone.ts', '/w/big.log', '/w/a.ts', '/w/bin.dat'])
  expect(got['/w/.env']?.state).toBe('secret')
  expect(calls.some(c => c.includes('/w/.env') && !c.startsWith('stat'))).toBe(false)
  expect(got['/w/gone.ts']?.state).toBe('missing')
  expect(got['/w/big.log']?.lines).toHaveLength(8)
  expect(calls).toContain('head -c 4096 -- /w/big.log')
  expect(calls).not.toContain('read /w/big.log')
  expect(got['/w/a.ts']).toMatchObject({ state: 'text', lines: ['export const a = 1'] })
  expect(got['/w/bin.dat']?.state).toBe('binary')
})

test('reading: a private key is caught by its first line, a picture gets its size and a small thumbnail', async () => {
  const { io, calls } = ioOf({ '/w/notes.txt': { text: `-----BEGIN OPENSSH PRIV${'ATE KEY'}-----\nabc` }, '/w/p.png': { size: 90_000 } })
  const cache = peekCache()
  await warmPeeks(cache, io, { paths: ['/w/notes.txt', '/w/p.png'], now: NOW })
  const got = cachedPeeks(cache, ['/w/notes.txt', '/w/p.png'])
  expect(got['/w/notes.txt']).toMatchObject({ state: 'secret' })
  expect(got['/w/notes.txt']?.lines).toBeUndefined()
  expect(got['/w/p.png']).toMatchObject({ state: 'image', pixels: { width: 800, height: 600 }, thumb: 'AAAA' })
  expect(calls.some(c => c.startsWith('sips -Z 240'))).toBe(true)
})

test('a .env reached through a link is a secret: never read, its card empty', async () => {
  const { io, calls } = ioOf({ '/w/config.txt': { text: 'KEY=1' } })
  const linked: PeekIo = { ...io, stat: async path => ({ ...(await io.stat(path)), realPath: '/w/.env' }) }
  const cache = peekCache()
  await warmPeeks(cache, linked, { paths: ['/w/config.txt'], now: NOW })
  expect(cachedPeeks(cache, ['/w/config.txt'])['/w/config.txt']?.state).toBe('secret')
  expect(calls.some(call => call.startsWith('read'))).toBe(false)
})

test('reading is cached by size and age: a second ask within a few seconds reads nothing, an unchanged file is not read again', async () => {
  const { io, calls } = ioOf({ '/w/a.ts': { text: 'a' } })
  const cache = peekCache()
  await warmPeeks(cache, io, { paths: ['/w/a.ts'], now: NOW })
  const after = calls.length
  expect(await warmPeeks(cache, io, { paths: ['/w/a.ts'], now: NOW + 1_000 })).toBe(false)
  expect(calls.length).toBe(after)
  expect(await warmPeeks(cache, io, { paths: ['/w/a.ts'], now: NOW + 60_000 })).toBe(false)
  expect(calls.slice(after)).toEqual(['stat /w/a.ts'])
})

test('a secret-looking file is stat\'ed again, never read, and an unchanged one is no news', async () => {
  const { io, calls } = ioOf({ '/w/.env': { text: 'KEY=1' } })
  const cache = peekCache()
  expect(await warmPeeks(cache, io, { paths: ['/w/.env'], now: NOW })).toBe(true)
  expect(await warmPeeks(cache, io, { paths: ['/w/.env'], now: NOW + 60_000 })).toBe(false)
  expect(calls.every(call => call.startsWith('stat'))).toBe(true)
})

test('reading is capped: at most a page of files, and Windows reads no head of a big file', async () => {
  const disk: Disk = Object.fromEntries(Array.from({ length: PEEK_LIMITS.files + 20 }, (_, i) => [`/w/f${i}.ts`, { text: 'x' }]))
  const { io } = ioOf(disk)
  const cache = peekCache()
  await warmPeeks(cache, io, { paths: Object.keys(disk), now: NOW })
  expect(cache.entries.size).toBe(PEEK_LIMITS.files)
  const win = ioOf({ 'C:/w/big.log': { text: 'y'.repeat(50_000) } }, 'win32')
  const winCache = peekCache()
  await warmPeeks(winCache, win.io, { paths: ['C:/w/big.log'], now: NOW })
  expect(cachedPeeks(winCache, ['C:/w/big.log'])['C:/w/big.log']?.state).toBe('other')
  expect(win.calls.some(c => c.startsWith('head') || c.startsWith('read'))).toBe(false)
})

test('a read that fails leaves the facts and keeps the page drawing', async () => {
  const { io } = ioOf({ '/w/a.ts': { text: 'a' } })
  const broken: PeekIo = { ...io, read: async () => { throw new Error('EACCES') } }
  const cache = peekCache()
  await warmPeeks(cache, broken, { paths: ['/w/a.ts'], now: NOW })
  expect(cachedPeeks(cache, ['/w/a.ts'])['/w/a.ts']).toMatchObject({ state: 'other', size: 1 })
})

test('a Markdown\'s file links: inside the session left to the app, outside taken; every way a link is written', () => {
  const cwd = '/w'
  const text = [
    'in: [r.md](<file:///w/my%20r.md>)', 'spaced: [a](<file:///o/a b.swift>)', 'titled: [c](file:///o/c.ts "C")',
    'host: [d](<file://localhost/o/d%20e.md> \'t\')', 'web: [site](https://example.test)', `long: [l](file:///o/${'q'.repeat(3000)})`,
  ].join('\n')
  const opened: string[] = []
  const props = fileLinkProps(text, { cwd, open: path => opened.push(path) })
  // The inside link is not the mod's: the app opens it in Claude. Too long a link is never pressable.
  expect(props.pressableLinks).toEqual(['file:///o/a b.swift', 'file:///o/a%20b.swift', 'file:///o/c.ts', 'file://localhost/o/d%20e.md'])
  for (const href of ['file:///o/a%20b.swift', 'file://localhost/o/d e.md', 'file:///w/my%20r.md', 'file:///etc/passwd']) props.onLinkPress?.({ href })
  expect(opened).toEqual(['/o/a b.swift', '/o/d e.md'])
  // No outside link: no press at all (an onLinkPress with no list would take the inside ones too).
  expect(fileLinkProps('[x](<file:///w/x.ts>)', { cwd, open: () => undefined })).toEqual({})
  expect(fileLinkProps('no links here', { cwd, open: () => undefined })).toEqual({})
  expect(pathOfHref('file:///x%23y')).toBe('/x#y')
  expect(fileLinksKey('a')).not.toBe(fileLinksKey('b'))
})

test('which side of the session a file is on: folder, scratchpad, a link out, a relative path', () => {
  const cwd = '/Users/k/MODZ'
  expect(fileSide('/Users/k/MODZ/a.ts', { cwd })).toBe('inside')
  expect(fileSide('src/a.ts', { cwd })).toBe('inside')
  expect(fileSide('../other/a.ts', { cwd })).toBe('outside')
  expect(fileSide('/Users/k/MODZ-links/a.ts', { cwd })).toBe('outside')
  expect(fileSide('/private/tmp/claude-501/s/694/scratchpad/n.md', { cwd })).toBe('inside')
  expect(fileSide('/tmp/claude-501/s/694/scratchpad/n.md', { cwd })).toBe('inside')
  expect(fileSide('/tmp/other/n.md', { cwd })).toBe('outside')
  // A name in the project whose link leads out of it is opened as outside.
  expect(fileSide('/Users/k/MODZ/link.md', { cwd, realPath: '/etc/hosts' })).toBe('outside')
  expect(fileLink('[id]_x.tsx', '/a/b c.ts')).toBe('[\\[id\\]\\_x.tsx](<file:///a/b c.ts>)')
  // A folder added to the session (/add-dir) and the session folder's real place count as inside.
  expect(fileSide('/Users/k/Projects/x/a.md', { cwd })).toBe('outside')
  learnAddedFolder('/Users/k/Projects')
  expect(fileSide('/Users/k/Projects/x/a.md', { cwd })).toBe('inside')
  expect(fileSide('/Users/k/MODZ/a.md', { cwd, realPath: '/Volumes/work/MODZ/a.md' })).toBe('outside')
  learnRealFolder(cwd, '/Volumes/work/MODZ')
  expect(fileSide('/Users/k/MODZ/a.md', { cwd, realPath: '/Volumes/work/MODZ/a.md' })).toBe('inside')
})

test('a file name can neither end its link nor make another: exactly one link, to that file', () => {
  const names = ['a\rb.md', 'a\nb.md', 'x](https://evil.test)', '100%.md', 'a%20b.md', 'x#y.md', 'q?.md', 'www.evil.test', 'a>b.md', 'c\\d.md']
  for (const name of names) {
    const path = `/w/${name}`
    const text = fileLink(name, path)
    expect(fileHrefs(text)).toHaveLength(1)
    expect(pathOfHref(fileHrefs(text)[0] ?? '')).toBe(path)
    // No second link: every bracket, colon and dot of the label is escaped, so no scheme starts a link of its own.
    expect(text.slice(0, text.indexOf('](<')).replace(/\\./g, '')).not.toMatch(/https?:|www\./)
    // The label holds no bracket that is not escaped: the first `](<` is the link's own.
    expect(text.slice(1, text.indexOf('](<')).replace(/\\./g, '')).not.toMatch(/[[\]<>]/)
    expect(text).not.toMatch(/[\r\n]/)
  }
})

test('the secrets table: names and lines that are refused, and the code that is not', () => {
  // Built from parts, so the repository's own secret guard does not take the test for a key.
  const yes = [
    'PASS' + 'WORD=hunter22', 'api_key: abcd1234', '"apiKey": "abcd1234"', "  password: 'hunter22'", 'db_passwd=s3cr3tval',
    '//registry.npmjs.org/:_auth' + 'Token=npm_abcdefgh', '"npmAuth' + 'Token": "abcd1234"', 'authorization: "Bearer abcdefgh"',
    'SECRET_KEY = "x9y8z7w6"', 'Token: abcd # set me', 'gith' + 'ub_pat_' + 'A'.repeat(24), 'sk_' + 'live_' + 'a'.repeat(16),
    'sk_' + 'test_' + 'a'.repeat(16), 'ey' + 'J' + 'a'.repeat(10) + '.' + 'b'.repeat(10) + '.' + 'c'.repeat(10),
    'npm' + '_' + 'a'.repeat(36), 'AI' + 'za' + 'b'.repeat(35), 'Authorization: Bear' + 'er abcdefgh12', 'postgres://admin:hun' + 'ter22@db.local/app',
    'mysql -u root -phun' + 'ter22 app', 'PASS' + 'WORD=12345678', 'auth_' + 'token: abcd1234', 'X_API_KEY: "abcd"',
  ]
  const no = [
    'author: Mehmet Kaya', '"author": "Mehmet"', '<Box key="tool-files">', 'key: string', 'tokens: 4096', 'keyboard: "qwerty"', 'const token = getToken()',
    'maxTokens: number;', 'apiKey={props.apiKey}', 'monkey: "banana"', 'turkey = "roasted"', 'hockey: "puck"', 'password: user.name',
    'token = requireLogin', 'passwordHint: "your pet"', 'tokenLabel = "Token"', 'secretTooltip: "hidden"', 'passwordPlaceholder: "••••"',
    'auth: "basic"', 'export const TOKEN_TTL_MS = 5_000',
  ]
  expect(yes.filter(line => !looksSecret(line))).toEqual([])
  expect(no.filter(line => looksSecret(line))).toEqual([])
  const names = ['/a/.dev.vars', '/a/terraform.tfstate', '/a/terraform.tfstate.backup', '/h/.vault-token', '/h/.claude/settings.json', '/h/.claude/settings.local.json', '/h/.CLAUDE/Settings.json', '/h/.claude.json', '/h/.SSH/id']
  expect(names.filter(path => !isSecretPath(path))).toEqual([])
  expect(['/h/.claude/agents/x.json', '/a/settings.json'].filter(isSecretPath)).toEqual([])
})

test('a folder the session already had when the mod loaded counts as inside (the engine\'s own list)', async () => {
  const cwd = '/Users/k/MODZ'
  const engine: any = {
    session: { cwd: async () => cwd },
    state: { get: async () => ({ value: { rules: [], directories: [{ path: '/Users/k/Earlier', source: 'session' }] } }) },
    fs: { stat: async () => null },
  }
  expect(fileSide('/Users/k/Earlier/a.md', { cwd })).toBe('outside')
  expect(await readSessionCwd(engine)).toBe(cwd)
  expect(fileSide('/Users/k/Earlier/a.md', { cwd })).toBe('inside')
  // A host that serves no list (the value undefined) changes nothing and does not fail.
  engine.state.get = async () => ({ value: undefined })
  expect(await readSessionCwd(engine)).toBe(cwd)
})
