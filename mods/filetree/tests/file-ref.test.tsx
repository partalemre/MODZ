// The kit's file reference (kit/file-peek.ts, file-peek-read.ts, file-ref.tsx): what a hover card says, what is read
// for it and how little, and the element every mod draws a file name with.
import { expect, test } from 'claude-code/testing'

import { firstLines, isSecretPath, looksBinary, peekCard, shortMiddle, sizeText } from '../hooks/kit/file-peek'
import { cachedPeeks, peekCache, type PeekIo, PEEK_LIMITS, warmPeeks } from '../hooks/kit/file-peek-read'
import { setLang } from '../hooks/kit/lang'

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
  for (const path of ['/w/.env', '/w/.env.local', '/w/id_ed25519', '/w/keys/server.pem', '/h/.ssh/config', '/w/credentials.json']) expect(isSecretPath(path)).toBe(true)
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
  const { io, calls } = ioOf({ '/w/notes.txt': { text: '-----BEGIN OPENSSH PRIVATE KEY-----\nabc' }, '/w/p.png': { size: 90_000 } })
  const cache = peekCache()
  await warmPeeks(cache, io, { paths: ['/w/notes.txt', '/w/p.png'], now: NOW })
  const got = cachedPeeks(cache, ['/w/notes.txt', '/w/p.png'])
  expect(got['/w/notes.txt']).toMatchObject({ state: 'secret' })
  expect(got['/w/notes.txt']?.lines).toBeUndefined()
  expect(got['/w/p.png']).toMatchObject({ state: 'image', pixels: { width: 800, height: 600 }, thumb: 'AAAA' })
  expect(calls.some(c => c.startsWith('sips -Z 240'))).toBe(true)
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
  const disk: Disk = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`/w/f${i}.ts`, { text: 'x' }]))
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
