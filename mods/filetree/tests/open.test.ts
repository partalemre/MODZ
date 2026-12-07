import { expect, test } from 'claude-code/testing'
import { openCommand } from '../hooks/open'

test('open keeps file and URL targets literal on every platform', () => {
  for (const os of ['linux', 'darwin', 'win32'] as const) {
    const target = os === 'win32' ? 'C:/Models/A & %NAME%/dax.ts' : '/work/A & B/dax.ts'
    const { argv, init } = openCommand(os, target)
    if (os === 'win32') {
      expect(init.env?.PANE_OPEN_TARGET).toBe('C:\\Models\\A & %NAME%\\dax.ts')
      expect(argv.at(-1)).toContain('UseShellExecute = $true')
      expect(argv.at(-1)).toContain("$ErrorActionPreference = 'Stop'")
      const url = 'https://example.test/path?q=a%20b&next=%NAME%'
      expect(openCommand(os, url).init.env?.PANE_OPEN_TARGET).toBe(url)
    } else {
      expect(argv.at(-1)).toBe(target)
      if (os === 'linux') expect(argv[2]).toContain('setsid -f -w')
    }
  }
})

// The owner's opening rule (kit/file-open.ts): the chosen editor, Antigravity by default, never Xcode.
import { chosenEditor, macArgv, openArgv, openPath } from '../hooks/kit/file-open'

const apps = (...names: string[]) => new Set(names)
const io = (there: string[], seen: string[][] = []) => ({
  os: 'darwin' as const,
  home: '/Users/k',
  stat: async (p: string) => {
    if (!there.some(t => p === t)) throw new Error(`ENOENT ${p}`)
    return { kind: p.endsWith('/') || p.endsWith('dir') ? 'dir' : 'file' }
  },
  run: async (argv: string[]) => {
    seen.push(argv)
    return { exitCode: 0, stderr: '' }
  },
})

test('a file opens in Antigravity when it is installed', () => {
  expect(macArgv('/w/a.md', { chosen: 'Antigravity', isDir: false, installed: apps('Antigravity', 'TextEdit') })).toEqual(['open', '-a', 'Antigravity', '--', '/w/a.md'])
})

test('without Antigravity the next installed editor opens it, TextEdit last, then the text editor', () => {
  expect(macArgv('/w/a.md', { chosen: 'Antigravity', isDir: false, installed: apps('Cursor', 'TextEdit') })).toEqual(['open', '-a', 'Cursor', '--', '/w/a.md'])
  expect(macArgv('/w/a.md', { chosen: 'Antigravity', isDir: false, installed: apps('TextEdit') })).toEqual(['open', '-a', 'TextEdit', '--', '/w/a.md'])
  expect(macArgv('/w/a.md', { chosen: 'Antigravity', isDir: false, installed: apps() })).toEqual(['open', '-t', '--', '/w/a.md'])
})

test('a folder opens in the editor, never TextEdit; with none, Finder shows it', () => {
  expect(macArgv('/w/src', { chosen: 'Antigravity', isDir: true, installed: apps('Antigravity') })).toEqual(['open', '-a', 'Antigravity', '--', '/w/src'])
  expect(macArgv('/w/src', { chosen: 'Antigravity', isDir: true, installed: apps('TextEdit') })).toEqual(['open', '--', '/w/src'])
})

test('a path with spaces and a leading dash stays one argument after --', () => {
  const argv = macArgv('/w/-rf my file.ts', { chosen: 'Antigravity', isDir: false, installed: apps('Antigravity') })
  expect(argv.slice(-2)).toEqual(['--', '/w/-rf my file.ts'])
})

test('Xcode is never chosen, whatever the setting says; another app named is', () => {
  expect(chosenEditor('Xcode')).toBe('Antigravity')
  expect(chosenEditor('Xcode.app')).toBe('Antigravity')
  expect(chosenEditor('')).toBe('Antigravity')
  expect(chosenEditor(undefined)).toBe('Antigravity')
  expect(chosenEditor('Zed.app')).toBe('Zed')
  expect(macArgv('/w/a.ts', { chosen: chosenEditor('xcode'), isDir: false, installed: apps('Xcode', 'Antigravity') })).toEqual(['open', '-a', 'Antigravity', '--', '/w/a.ts'])
})

test('openPath: the setting names the app, a web address goes to the browser, a missing or relative path is not opened', async () => {
  const seen: string[][] = []
  const world = io(['/w/a.ts', '/Applications/Zed.app', '/Applications/Antigravity.app'], seen)
  expect(await openPath(world, { target: '/w/a.ts', setting: 'Zed' })).toEqual({ ok: true })
  expect(seen.at(-1)).toEqual(['open', '-a', 'Zed', '--', '/w/a.ts'])
  await openPath(world, { target: 'https://example.test/x' })
  expect(seen.at(-1)).toEqual(['open', '--', 'https://example.test/x'])
  expect(await openPath(world, { target: '/w/gone.ts' })).toEqual({ ok: false, why: 'missing' })
  expect(await openPath(world, { target: 'a.ts' })).toEqual({ ok: false, why: 'relative' })
  expect(seen).toHaveLength(2)
})

test('TextEdit is found where macOS keeps it, so the chain never reaches the system default', async () => {
  const seen: string[][] = []
  await openPath(io(['/w/a.md', '/System/Applications/TextEdit.app'], seen), { target: '/w/a.md' })
  expect(seen.at(-1)).toEqual(['open', '-a', 'TextEdit', '--', '/w/a.md'])
})

test('Linux and Windows keep the system opener', async () => {
  const linux = await openArgv({ ...io(['/w/a.ts']), os: 'linux' }, { target: '/w/a.ts' })
  expect('argv' in linux && linux.argv[0]).toBe('sh')
})
