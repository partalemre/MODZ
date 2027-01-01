import { expect, test } from 'claude-code/testing'

import { isTooBroad } from '../hooks/broad'
import { plainDisk } from '../hooks/disk'
import type { DiskIo } from '../hooks/disk'
import { dropStale, locate, prune, snapshot, storeTree } from '../hooks/git'
import type { Run } from '../hooks/git'
import { scopeOf } from '../hooks/key'
import { isWrite } from '../hooks/turn'
import { fakeFor, listed, newFake, ok, stub } from './stubs'
import type { Fake } from './stubs'

// A machine with git and none of the Unix tools, and how long a write waits for its restore point.

const PROMPT = { context: [], wait: false, origin: { kind: 'composer' } }
const lines = (fake: Fake) => fake.calls.map(call => call.argv.join(' '))
const DAY = 86_400_000
const NOW = 100 * DAY

type Node = { kind: 'file' | 'dir'; size: number; mtimeMs: number }

// A disk in memory: `C:/…` paths to what is there.
function diskOf(nodes: Record<string, Partial<Node>>, tasks = '') {
  const files = new Map(Object.entries(nodes).map(([path, node]) => [path, { kind: 'file', size: 1, mtimeMs: NOW, ...node } as Node]))
  const slept: number[] = []
  const under = (dir: string) => [...files.keys()].filter(path => path.startsWith(`${dir}/`) && !path.slice(dir.length + 1).includes('/'))
  const need = (path: string): Node => {
    const node = files.get(path)
    if (node === undefined) throw new Error(`fs failed: ENOENT: ${path}`)

    return node
  }
  const io: DiskIo = {
    copy: async (from, to) => void files.set(to, need(from)),
    remove: async path => {
      need(path)
      if (under(path).length > 0) throw new Error(`fs failed: ENOTEMPTY: ${path}`)
      files.delete(path)
    },
    write: async path => void files.set(path, { kind: 'file', size: 1, mtimeMs: NOW }),
    read: async path => (need(path), '4242 host'),
    stat: async path => need(path),
    list: async path => (need(path), under(path).map(each => ({ name: each.slice(path.length + 1), kind: need(each).kind }))),
    run: async argv => ({ stdout: argv[0] === 'tasklist' ? tasks : '' }),
    now: async () => NOW,
    sleep: async ms => (slept.push(ms), void files.delete('C:/s/gc.pid')),
  }

  return { io, files, slept }
}

// Only git runs here; anything else is not on the machine.
const gitOnly = (fake: Fake): Run => async (argv, init) => {
  if (argv[0] !== 'git') throw new Error(`spawn ${argv[0]} ENOENT`)

  return fakeFor(fake)([...argv], init as never)
}
const REPO = { root: 'C:/proj', gitDir: 'C:/proj/.git', isShadow: false, bin: 'git', scope: 'refs/checkpoints/k/s/' }

test('a restore point is saved with git alone, its private index copied and taken away', async () => {
  const { io, files } = diskOf({ 'C:/proj/.git/index': {}, 'C:/proj/video.mp4': { size: 6 * 1024 * 1024 }, 'C:/proj/a.ts': {} })
  const fake = newFake({ big: 'video.mp4\na.ts\n' })
  const repo = { ...REPO, disk: plainDisk(io, REPO.root) }

  expect(await snapshot(gitOnly(fake), repo, { ref: '1', label: 'fix' })).toEqual({ commit: 'commit1', big: ['video.mp4'] })
  expect(lines(fake)).toContain('git add -A -- . :(exclude,literal)video.mp4')
  expect(lines(fake)).toContain('git update-ref refs/checkpoints/k/s/1 commit1')
  expect(fake.calls.find(call => call.argv[1] === 'add')?.env.GIT_INDEX_FILE).toMatch(/^C:\/proj\/\.git\/checkpoint-[a-z0-9]+\.index$/)
  expect([...files.keys()].filter(path => path.includes('checkpoint-'))).toEqual([])
})

test('a repository with no index yet is saved; one that cannot be read is a failure, never an empty tree', async () => {
  const bare = diskOf({})
  expect((await storeTree(gitOnly(newFake()), { ...REPO, disk: plainDisk(bare.io, REPO.root) })).index).toBeNull()

  const locked = diskOf({ 'C:/proj/.git/index': {} })
  locked.io.copy = async () => Promise.reject(new Error('fs failed: EBUSY'))
  const fake = newFake()
  await expect(storeTree(gitOnly(fake), { ...REPO, disk: plainDisk(locked.io, REPO.root) })).rejects.toThrow('EBUSY')
  expect(lines(fake).some(line => line.includes(' add '))).toBe(false)
})

test('files are removed one by one: one already gone is no failure, one that will not go is', async () => {
  const { io, files } = diskOf({ 'C:/proj/a.ts': {}, 'C:/proj/b.ts': {} })
  const disk = plainDisk(io, REPO.root)
  await disk.removeFiles(['gone.ts', 'a.ts'])
  expect([...files.keys()]).toEqual(['C:/proj/b.ts'])

  io.remove = async () => Promise.reject(new Error('fs failed: EBUSY'))
  await expect(disk.removeFiles(['b.ts'])).rejects.toThrow('EBUSY')
})

test('a store git is collecting is waited for; one left by a process that died is not', async () => {
  const live = diskOf({ 'C:/s/gc.pid': {} }, 'git.exe   4242 Console')
  await plainDisk(live.io, 'C:/proj').waitForGc('C:/s')
  expect(live.slept).toEqual([1000])

  for (const dead of [diskOf({ 'C:/s/gc.pid': {} }, 'INFO: No tasks are running'), diskOf({ 'C:/s/gc.pid': { mtimeMs: NOW - DAY } }, 'git.exe 4242'), diskOf({})]) {
    await plainDisk(dead.io, 'C:/proj').waitForGc('C:/s')
    expect(dead.slept).toEqual([])
  }
})

test('stores not written for 30 days go whole, and nothing else', async () => {
  const store = 'C:/Users/x/.cache/claude-checkpoint'
  const dir = (days: number): Partial<Node> => ({ kind: 'dir', mtimeMs: NOW - days * DAY })
  const { io, files } = diskOf({
    [store]: dir(0), [`${store}/old.git`]: dir(40), [`${store}/old.git/objects`]: dir(40), [`${store}/old.git/objects/ab`]: {},
    [`${store}/new.git`]: dir(2), [`${store}/new.git/HEAD`]: {}, [`${store}/notes`]: dir(90),
  })
  await dropStale(gitOnly(newFake()), 'C:\\Users\\x', plainDisk(io, 'C:/Users/x'))
  expect([...files.keys()]).toEqual([store, `${store}/new.git`, `${store}/new.git/HEAD`, `${store}/notes`])

  await dropStale(gitOnly(newFake()), 'C:\\Users\\x', plainDisk(diskOf({}).io, 'C:/Users/x'))
})

test('a folder outside a repository gets a store, but never a drive, the home folder or a catch-all one', async () => {
  const home = 'C:\\Users\\x'
  for (const broad of ['C:\\', 'D:/', 'C:', 'C:\\Users', home, 'c:/users/X/', `${home}\\Downloads`, 'C:/Users/x/desktop', `${home}\\Documents\\`, `${home}\\OneDrive\\Desktop`]) expect([broad, isTooBroad(broad, home)]).toEqual([broad, true])
  for (const project of [`${home}\\notes`, `${home}\\Desktop\\site`, 'D:\\work', 'C:\\Users\\xy']) expect([project, isTooBroad(project, home)]).toEqual([project, false])
  expect(isTooBroad('/', '/Users/x')).toBe(true)
  expect(isTooBroad('/Users', '/Users/x')).toBe(false)

  const { io, files } = diskOf({})
  const fake = newFake({ isRepo: false })
  const repo = await locate(gitOnly(fake), { cwd: `${home}\\notes`, home, bin: 'git', diskAt: root => plainDisk(io, root) })
  expect(repo).toMatchObject({ root: 'C:/Users/x/notes', isShadow: true, gitDir: expect.stringMatching(/^C:\/Users\/x\/\.cache\/claude-checkpoint\/[^\\]+\.git$/) })
  expect([...files.keys()]).toEqual([`${repo?.gitDir}/info/exclude`])
  expect(lines(fake)).toContain(`git --git-dir=${repo?.gitDir} config core.autocrlf false`)
})

test('a PowerShell command that may write takes the point; one that only reads does not', () => {
  for (const command of ['Remove-Item a.ts', 'Set-Content a.ts x', 'npm run gen', '(Get-Content a.ts) -replace "a","b" | Set-Content a.ts', 'git checkout -- .', 'Add-Content a x', '"x" >> a', 'New-Item a.ts', 'Move-Item a b', 'ren a b', 'mkdir x', 'Expand-Archive a.zip', 'iwr https://x.dev/a -OutFile a', '$x | Export-Csv a.csv', '[IO.File]::WriteAllText("a", "b")', '$doc.Save("a.xml")', 'gci | % { $_.Delete() }', 'gci | % Delete', '& .\\gen.ps1', '.\\build.cmd', 'Start-Process x.exe', 'Invoke-Expression $s', 'gci | % { Set-Content $_ x }', 'Remove-Item x -Recurse -WhatIf:$false', 'Foo-Bar a', 'cmd /c build', 'gci *.txt | Clear-Content', 'Write-Files', '$r=Remove-Item a']) expect([command, isWrite({ tool: 'PowerShell', command })]).toEqual([command, true])
  for (const command of ['Get-ChildItem', 'Get-Content a.ts', 'git status', 'Get-ChildItem | Select-String foo']) expect([command, isWrite({ tool: 'PowerShell', command })]).toEqual([command, false])
})

async function begin($: any, on: any, fake: Fake, onRun?: (argv: string[]) => unknown, seen: any[] = []) {
  stub(on, fake, { seen, onRun })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  await $.prompt.submit({ text: 'go', ...PROMPT })

  return seen
}

test('a write waits for the tree and nothing more: the point is named behind it', async ($: any, on: any) => {
  let release = () => {}
  const gate = new Promise<void>(resolve => (release = resolve))
  const fake = newFake()
  const all: any[] = []
  await begin($, on, fake, argv => {
    all.push(argv.join(' '))

    return argv[1] === 'commit-tree' ? gate.then(() => ok('commit1')) : undefined
  }, all)
  // The point cannot be named yet, and the write goes on.
  await $.tool.call({ tool: 'Write', file_path: '/w/a.ts' })
  const before = all.map(each => (typeof each === 'string' ? each : String(each.tool)))
  const write = before.indexOf('Write')
  for (const needed of ['git write-tree', 'git add -A -- .', 'git rev-parse --verify -q HEAD']) {
    expect([needed, before.lastIndexOf(needed) > -1 && before.lastIndexOf(needed) < write]).toEqual([needed, true])
  }
  // The private index stays while the point has no name: a collection of the store waits for it.
  expect(before.some(line => line.startsWith('rm -f') || line.startsWith('git update-ref'))).toBe(false)

  release()
  await listed($)
  expect(lines(fake).some(line => line.startsWith('git update-ref'))).toBe(true)
  expect(lines(fake).some(line => line.startsWith('rm -f /w/.git/checkpoint-'))).toBe(true)
})

test('before git cleans its store the point has its name: until then nothing keeps its files', async ($: any, on: any) => {
  let release = () => {}
  const gate = new Promise<void>(resolve => (release = resolve))
  const fake = newFake()
  const seen = await begin($, on, fake, argv => (argv[1] === 'commit-tree' ? gate.then(() => ok('commit1')) : undefined))
  const cleaned = $.tool.call({ tool: 'Bash', command: 'git gc --prune=now' })
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  expect(seen.map(e => e.tool).filter(Boolean)).toEqual(['Read'])
  release()
  await cleaned
  expect(seen.map(e => e.tool).filter(Boolean)).toEqual(['Read', 'Bash'])
  expect(lines(fake).some(line => line.startsWith('git update-ref'))).toBe(true)
})

test('a tree that is slow to store holds the write until it is there', async ($: any, on: any) => {
  let release = () => {}
  const gate = new Promise<void>(resolve => (release = resolve))
  const fake = newFake()
  const seen = await begin($, on, fake, argv => (argv[1] === 'add' ? gate.then(() => ok()) : undefined))
  const wrote = $.tool.call({ tool: 'Write', file_path: '/w/a.ts' })
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  expect(seen.map(e => e.tool).filter(Boolean)).toEqual(['Read'])
  release()
  await wrote
  expect(seen.map(e => e.tool).filter(Boolean)).toEqual(['Read', 'Write'])
})

test('a point that cannot be saved is told once, in a toast, and the write goes on', async ($: any, on: any) => {
  const fake = newFake({ fails: 'git add' })
  const seen = await begin($, on, fake)
  await $.tool.call({ tool: 'Write', file_path: '/w/a.ts' })
  await $.prompt.submit({ text: 'again', ...PROMPT })
  await $.tool.call({ tool: 'Write', file_path: '/w/b.ts' })
  await listed($)

  expect(fake.asked).toEqual(["toast:Geri dönüş noktası kaydedilemedi: Claude'un şimdi yaptığı değişiklikler buradan geri alınamaz."])
  expect(seen.filter(e => e.tool === 'Write')).toHaveLength(2)
})

test('old points gather a few turns before they are dropped, then all at once', async () => {
  const refs = (count: number) => Array.from({ length: count }, (_, i) => `${scopeOf('/w', 's')}${i}\tc${i}\t${1000 - i}\tturn`).join('\n')
  const repo = { root: '/w', gitDir: '/w/.git', isShadow: false, bin: 'git', scope: scopeOf('/w', 's') }
  const few = newFake({ refs: refs(34) })
  expect(await prune(gitOnly(few), repo, 4)).toHaveLength(34)
  expect(lines(few).some(line => line.includes('--stdin'))).toBe(false)

  const many = newFake({ refs: refs(35) })
  expect(await prune(gitOnly(many), repo, 4)).toHaveLength(30)
  expect(many.calls.find(call => call.argv.includes('--stdin'))?.stdin?.split('\n').filter(Boolean)).toHaveLength(5)
})

test('in a plain Windows folder the hooks save a point with git alone, leaving out what tools rebuild', async ($: any, on: any) => {
  const wrote: string[] = []
  const fake = newFake({ env: { USERPROFILE: 'C:\\Users\\x', MODZ_LANG: 'tr' }, isRepo: false, cwd: 'C:\\work' })
  on('fs.write', (_: any, e: any) => (wrote.push(`${e.path}: ${e.text.split('\n')[0]}`), { value: undefined }))
  on('fs.stat', () => ({ deny: 'fs.stat failed: ENOENT' }))
  on('fs.remove', () => ({ value: undefined }))
  on('fs.list', () => ({ value: [] }))
  await begin($, on, fake)
  await $.tool.call({ tool: 'PowerShell', command: 'Set-Content a.ts x' })
  await listed($)

  expect(fake.asked).toEqual([])
  expect(wrote).toEqual([expect.stringMatching(/claude-checkpoint[\\/].+\.git[\\/]info[\\/]exclude: node_modules\/$/)])
  expect(lines(fake).filter(line => !line.startsWith('git '))).toEqual([])
  expect(lines(fake).some(line => line.includes(' update-ref refs/checkpoints/'))).toBe(true)
})
