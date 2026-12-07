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

// The owner's opening rule (kit/file-open.ts, file-open-mac.ts): an editor that really opens files, never Xcode.
import { forgetApps } from '../hooks/kit/file-open-mac'
import { chosenEditor, openArgv, openAtLine, openPath } from '../hooks/kit/file-open'

// A Mac: the paths that exist, the apps whose Info.plist declares document types, each app's bundle id.
type Mac = { there: string[]; opensFiles: string[]; ids?: Record<string, string>; okClis?: string[] }
const mac = (m: Mac, seen: string[][] = []) => {
  forgetApps()
  return {
    os: 'darwin' as const,
    home: '/Users/k',
    stat: async (p: string) => {
      if (!m.there.includes(p)) throw new Error(`ENOENT ${p}`)
      return { kind: /\.(app|xcodeproj)$|\/src$/.test(p) ? 'dir' : 'file' }
    },
    run: async (argv: string[]) => {
      seen.push(argv)
      if (argv[0] === '/usr/libexec/PlistBuddy') {
        const app = (argv[3] ?? '').replace('/Contents/Info.plist', '')
        if (argv[2] === 'Print :CFBundleIdentifier') return { exitCode: 0, stdout: `${m.ids?.[app] ?? 'com.example.app'}\n`, stderr: '' }
        return { exitCode: m.opensFiles.includes(app) ? 0 : 1, stdout: '', stderr: '' }
      }
      if (argv[0] === 'code' || argv[0] === 'cursor') return { exitCode: m.okClis?.includes(argv[0]) ? 0 : 127, stdout: '', stderr: '' }
      return { exitCode: 0, stdout: '', stderr: '' }
    },
  }
}
const AG = '/Applications/Antigravity.app'
const CURSOR = '/Applications/Cursor.app'
const TEXTEDIT = '/System/Applications/TextEdit.app'
const XCODE = '/Applications/Xcode.app'
const last = (seen: string[][]) => seen.filter(a => a[0] === 'open').at(-1)

test('Antigravity opens the file only when its Info.plist says it opens documents; else Cursor does', async () => {
  const seen: string[][] = []
  await openPath(mac({ there: ['/w/a.md', AG, CURSOR, TEXTEDIT], opensFiles: [AG, CURSOR, TEXTEDIT] }, seen), { target: '/w/a.md' })
  expect(last(seen)).toEqual(['open', '-a', 'Antigravity', '--', '/w/a.md'])
  // Antigravity 2.38 declares no document types: it only came forward without the file.
  await openPath(mac({ there: ['/w/a.md', AG, CURSOR, TEXTEDIT], opensFiles: [CURSOR, TEXTEDIT] }, seen), { target: '/w/a.md' })
  expect(last(seen)).toEqual(['open', '-a', 'Cursor', '--', '/w/a.md'])
  await openPath(mac({ there: ['/w/a.md', TEXTEDIT], opensFiles: [TEXTEDIT] }, seen), { target: '/w/a.md' })
  expect(last(seen)).toEqual(['open', '-a', 'TextEdit', '--', '/w/a.md'])
})

test('with no editor that opens files, a file is refused rather than handed to open -t', async () => {
  const seen: string[][] = []
  const done = await openPath(mac({ there: ['/w/a.md', XCODE], opensFiles: [XCODE] }, seen), { target: '/w/a.md' })
  expect(done.ok).toBe(false)
  expect(seen.some(a => a[0] === 'open')).toBe(false)
})

test('Xcode is never chosen: not by name, not by an app that is Xcode under another name, not for an .xcodeproj', async () => {
  for (const name of ['Xcode', 'Xcode.app', 'xcode-beta', '']) expect(chosenEditor(name)).toBe('Antigravity')
  expect(chosenEditor('Zed.app')).toBe('Zed')
  const seen: string[][] = []
  const renamed = '/Applications/Zed.app'
  await openPath(mac({ there: ['/w/a.ts', renamed, CURSOR], opensFiles: [renamed, CURSOR], ids: { [renamed]: 'com.apple.dt.Xcode' } }, seen), { target: '/w/a.ts', setting: 'Zed' })
  expect(last(seen)).toEqual(['open', '-a', 'Cursor', '--', '/w/a.ts'])
  const proj = '/w/App.xcodeproj'
  expect((await openPath(mac({ there: [proj], opensFiles: [] }, seen), { target: proj })).ok).toBe(false)
  await openPath(mac({ there: [proj, CURSOR], opensFiles: [CURSOR] }, seen), { target: proj })
  expect(last(seen)).toEqual(['open', '-a', 'Cursor', '--', proj])
})

test('a folder opens in the editor, never TextEdit; with none, Finder shows it', async () => {
  const seen: string[][] = []
  await openPath(mac({ there: ['/w/src', CURSOR], opensFiles: [CURSOR] }, seen), { target: '/w/src' })
  expect(last(seen)).toEqual(['open', '-a', 'Cursor', '--', '/w/src'])
  await openPath(mac({ there: ['/w/src', TEXTEDIT], opensFiles: [TEXTEDIT] }, seen), { target: '/w/src' })
  expect(last(seen)).toEqual(['open', '--', '/w/src'])
})

test('pictures go to Preview, video to QuickTime, a beat or a document to the Mac\'s own opener, never an editor', async () => {
  const seen: string[][] = []
  const world = mac({ there: ['/w/p.png', '/w/a.pdf', '/w/v.mp4', '/w/b.flp', '/w/d.docx', CURSOR], opensFiles: [CURSOR] }, seen)
  await openPath(world, { target: '/w/p.png' })
  expect(last(seen)).toEqual(['open', '-a', 'Preview', '--', '/w/p.png'])
  await openPath(world, { target: '/w/a.pdf' })
  expect(last(seen)).toEqual(['open', '-a', 'Preview', '--', '/w/a.pdf'])
  await openPath(world, { target: '/w/v.mp4' })
  expect(last(seen)).toEqual(['open', '-a', 'QuickTime Player', '--', '/w/v.mp4'])
  for (const p of ['/w/b.flp', '/w/d.docx']) {
    await openPath(world, { target: p })
    expect(last(seen)).toEqual(['open', '--', p])
  }
})

test('a path with spaces and a leading dash stays one argument after --; the setting names the app', async () => {
  const seen: string[][] = []
  const zed = '/Applications/Zed.app'
  await openPath(mac({ there: ['/w/-rf my file.ts', zed, CURSOR], opensFiles: [zed, CURSOR] }, seen), { target: '/w/-rf my file.ts', setting: 'Zed' })
  expect(last(seen)).toEqual(['open', '-a', 'Zed', '--', '/w/-rf my file.ts'])
})

test('openPath: a web address goes to the browser, a missing or relative path is not opened', async () => {
  const seen: string[][] = []
  const world = mac({ there: [CURSOR], opensFiles: [CURSOR] }, seen)
  await openPath(world, { target: 'https://example.test/x' })
  expect(last(seen)).toEqual(['open', '--', 'https://example.test/x'])
  expect(await openPath(world, { target: '/w/gone.ts' })).toEqual({ ok: false, why: 'missing' })
  expect(await openPath(world, { target: 'a.ts' })).toEqual({ ok: false, why: 'relative' })
})

test('a failing test opens at its line through code -g, then cursor -g, else by the rule', async () => {
  const seen: string[][] = []
  await openAtLine(mac({ there: ['/w/a.ts', CURSOR], opensFiles: [CURSOR], okClis: ['code'] }, seen), { target: '/w/a.ts', line: 12 })
  expect(seen.at(-1)).toEqual(['code', '-g', '/w/a.ts:12'])
  await openAtLine(mac({ there: ['/w/a.ts', CURSOR], opensFiles: [CURSOR], okClis: ['cursor'] }, seen), { target: '/w/a.ts', line: 3 })
  expect(seen.at(-1)).toEqual(['cursor', '-g', '/w/a.ts:3'])
  await openAtLine(mac({ there: ['/w/a.ts', CURSOR], opensFiles: [CURSOR] }, seen), { target: '/w/a.ts', line: 3 })
  expect(seen.at(-1)).toEqual(['open', '-a', 'Cursor', '--', '/w/a.ts'])
})

test('Linux and Windows keep the system opener', async () => {
  const linux = await openArgv({ ...mac({ there: ['/w/a.ts'], opensFiles: [] }), os: 'linux' }, { target: '/w/a.ts' })
  expect('argv' in linux && linux.argv[0]).toBe('sh')
})
