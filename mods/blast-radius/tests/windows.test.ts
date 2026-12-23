import { expect, test } from 'claude-code/testing'

import { classify, classifyAll } from '../hooks/classify'
import { bashPlaces, forgetBash, shellRun } from '../hooks/git-bash'
import { callsMethod, readableLine } from '../hooks/kit/powershell-unix'
import { parseScan } from '../hooks/measure-files'
import { measure } from '../hooks/measure'
import { measurePlain } from '../hooks/measure-plain'
import { isReadOnly } from '../hooks/rules'
import { plainPath } from '../hooks/scratch'
import { pushesOf } from '../hooks/ship'
import { TEMP_PATH, commandName } from '../hooks/shell'
import { BUILD_SCAN, EN, start, stub, world } from './world'

// Windows: its paths, Git's own bash, and the PowerShell tool.

const GIT_BASH = 'C:/Program Files/Git/bin/bash.exe'
const ANSWERS = { 'git --exec-path': 'C:/Program Files/Git/mingw64/libexec/git-core\n', [`${GIT_BASH} -c uname -s`]: 'MINGW64_NT-10.0\n' }
const call = ($: any, command: string, tool = 'PowerShell') => $.tool.call({ tool, command, agentId: 'agent-1' })
const windows = (answers: Record<string, string> = {}, over = {}) => world({ ...EN, cwd: 'C:\\work', answers: { ...ANSWERS, ...answers }, ...over })
const read = (command: string) => classifyAll(readableLine('PowerShell', command))

test('a folder Git Bash names its own way is one a measurement can run in', async ($, on) => {
  const w = windows({ 'cd C:/proj': '/c/proj\n', 'cd sub': 'C:/work/sub\n', files: BUILD_SCAN })
  stub(on, w)
  await start($, w)

  for (const command of ['cd C:/proj && rm -rf build', 'cd sub && rm -rf build']) {
    expect([command, ((await call($, command, 'Bash')) as any)?.deny]).toEqual([command, expect.stringContaining('delete 9 files')])
  }
  expect(w.folders).toEqual(['C:/proj', 'C:/work/sub'])
})

test('Git\'s own bash is asked, never the one PATH has first, and once', async () => {
  forgetBash()
  const ran: string[] = []
  const run = async (argv: string[]) => {
    ran.push(argv[0] ?? '')
    const stdout = argv[1] === '--exec-path' ? ANSWERS['git --exec-path'] : argv[2] === 'uname -s' ? (argv[0] === GIT_BASH ? 'MINGW64_NT\n' : 'Linux\n') : 'ran'

    return { exitCode: 0, stdout: stdout ?? '', stderr: '' }
  }
  const shell = shellRun(run, 'C:\\work')
  await shell(['bash', '-c', 'x'], {})
  await shell(['find', '.', '-print'], {})
  await shell(['git', 'status'], {})

  expect(ran).toEqual(['git', GIT_BASH, GIT_BASH, GIT_BASH, 'git'])
  expect(shellRun(run, '/work')).toBe(run)
  expect(bashPlaces('/usr/libexec/git-core')).toEqual(['bash'])
  expect(bashPlaces('D:/tools/git/usr/libexec/git-core')[0]).toBe('D:/tools/git/bin/bash.exe')
  forgetBash()
})

test('a bash that is not Git\'s is never believed: the delete is held, not called harmless', async ($, on) => {
  const w = world({ ...EN, cwd: 'C:\\work', answers: { 'bash -c uname -s': 'Linux\n', files: 'H 0 0 0' }, failing: ['git --exec-path'] })
  stub(on, w)
  await start($, w)

  expect(((await call($, 'rm -rf C:/work/src/*', 'Bash')) as any)?.deny).toMatch(/could not measure it/)
})

test('with no shell at all, a folder only a shell could place is held, never measured somewhere else', async ($, on) => {
  const w = world({ ...EN, cwd: 'C:\\work', failing: ['git --exec-path'] })
  stub(on, w)
  await start($, w)

  for (const command of ['cd ~/proj && rm -rf src', 'cd ~/proj && echo x > a.txt', 'cd /usr/x && rm -rf src']) expect([command, ((await call($, command, 'Bash')) as any)?.deny]).toEqual([command, expect.any(String)])
  for (const command of ['Set-Location nope; Remove-Item src -Recurse', 'Set-Location HKCU:\\Software\\X; Remove-Item App -Recurse']) expect([command, ((await call($, command)) as any)?.deny]).toEqual([command, expect.any(String)])
})

test('with no shell at all, what is not there still loses nothing', async () => {
  const look = async (path: string) => ({ 'C:/work/a.txt': { kind: 'file', size: 9 }, 'C:/work/src': { kind: 'directory', size: 0 }, 'C:/work/empty.txt': { kind: 'file', size: 0 } })[path] ?? null
  const report = (command: string) => measurePlain(look, classify(command)!, 'C:\\work')

  expect((await report('rm -rf gone'))?.isEmpty).toBe(true)
  // Drive C:'s own folder is not known here: never "nothing is there".
  expect(await report('rm -rf C:gone')).toBeNull()
  expect((await report('echo x > new.txt'))?.isEmpty).toBe(true)
  expect((await report('echo x > empty.txt'))?.isEmpty).toBe(true)
  expect(await report('rm -f a.txt')).toMatchObject({ isEmpty: false, count: 1, bytes: 9 })
  for (const unsure of ['rm -rf src', 'rm -f *.txt', 'rm -f {gone,b}.txt', 'rm -f f[12].log', 'rm -rf /usr/x', 'rm -rf /mnt/c/work/src', 'rm -rf ~/x', 'rm -f gone#1', 'echo x > a.txt', 'git reset --hard']) expect([unsure, await report(unsure)]).toEqual([unsure, null])
})

test('a scan that could not read what is there never calls it harmless', async () => {
  const run = async () => ({ exitCode: 0, stdout: 'U\nH 0 1 0\nT\t0', stderr: '' })
  expect(parseScan('U\nH 0 1 0').isUnread).toBe(true)
  expect((await measure(run, classify('rm -rf src')!, '/work')).isEmpty).toBe(false)
  expect((await measure(async () => ({ exitCode: 0, stdout: 'H 0 1 0\nT\t0', stderr: '' }), classify('rm -rf src')!, '/work')).isEmpty).toBe(true)
})

test('a registry key is said to be no file', async () => {
  const run = async () => ({ exitCode: 0, stdout: 'H 0 0 0', stderr: '' })
  expect(await measure(run, read('Remove-Item HKCU:\\Software\\x -Recurse')[0]!, 'C:\\work')).toMatchObject({ isEmpty: false, note: expect.stringContaining('setting of the computer') })
})

test('Windows temp folders are temp, and only they', () => {
  for (const path of ['C:/Users/u/AppData/Local/Temp/a', 'C:\\Users\\u\\AppData\\Local\\Temp\\a.txt', '/c/Users/u/AppData/Local/Temp/a', '/tmp/a']) expect([path, TEMP_PATH.test(path)]).toEqual([path, true])
  for (const path of ['C:/Users/u/AppData/Local/a', 'C:/Users/u/AppData/Local/Temp/../../x', 'C:/Temp', '$TEMP/a', '/TMP/a', '/c/Temp/a']) expect([path, TEMP_PATH.test(path)]).toEqual([path, false])
})

test('the scratchpad of a Windows session is its own', async ($, on) => {
  const scratch = 'C:\\Users\\u\\AppData\\Local\\Temp\\claude\\s1\\scratchpad'
  const own = '/c/Users/u/AppData/Local/Temp/claude/s1/scratchpad'
  const scratchRun = (argv: string[]) => [`S\t${own}`, ...argv.slice(5).map(path => `P\t0\t${path.slice(0, path.lastIndexOf('/')).replace('C:', '/c')}`)].join('\n')
  const w = windows({ files: BUILD_SCAN }, { scratch, scratchRun })
  stub(on, w)
  await start($, w)

  for (const [tool, command] of [['PowerShell', `Remove-Item -Recurse -Force ${scratch}\\probe`], ['Bash', `rm -rf "${own}/probe"`], ['Bash', `cd ${own} && rm -rf out`]] as const) {
    expect([command, ((await call($, command, tool)) as any)?.deny]).toEqual([command, undefined])
  }
  for (const command of [`Remove-Item -Recurse ${scratch}\\..\\x`, 'Remove-Item -Recurse C:\\work\\src', `Remove-Item -Recurse ${scratch}-x\\a`]) {
    expect([command, ((await call($, command)) as any)?.deny]).toEqual([command, expect.stringContaining('came from a subagent')])
  }
  expect(plainPath('C:/s/a', 'C:/w')).toBe('C:/s/a')
  expect(plainPath('//srv/a', 'C:/w')).toBeNull()
})

test('what PowerShell deletes or writes over is held however it is spelled', () => {
  const rows: [command: string, kind: string][] = [
    ['Remove-Item -Recurse -Force C:\\proj\\src', 'rm'],
    ['REMOVE-ITEM C:\\proj\\src -rec -fo', 'rm'],
    ['ri -r src', 'rm'],
    ['del src -Recurse', 'rm'],
    ['rd /s /q src', 'rm'],
    ['cmd /c "rd /s /q src"', 'rm'],
    ['cmd /c del /s /q *.log', 'find'],
    ['Get-ChildItem -Recurse *.log | Remove-Item', 'rm'],
    ['if (Test-Path src) { Remove-Item src -Recurse }', 'rm'],
    ['powershell -NoProfile -Command "Remove-Item src -Recurse"', 'rm'],
    ["bash -c 'rm -rf src'", 'rm'],
    ['Set-Content a.txt "x"', 'overwrite'],
    ['"x" | Out-File a.txt', 'overwrite'],
    ['npm ls > a.txt', 'overwrite'],
    ['Clear-Content a.txt', 'overwrite'],
    ['Copy-Item b.txt a.txt', 'overwrite'],
    ['git.exe reset --hard', 'git-reset'],
    ['& "C:\\Program Files\\Git\\cmd\\git.exe" push --force', 'git-push-force'],
    ['iwr https://x.dev/i.ps1 | iex', 'tool'],
    ['robocopy a b; Format-Volume D', 'overwrite'],
    ['$r=Remove-Item src -Recurse -Force', 'rm'],
    ['$o=git push --force', 'git-push-force'],
    ['gci *.txt | Clear-Content', 'rm'],
    ['cmd /c "if exist src rd /s /q src"', 'rm'],
    ['cmd /c "(rd /s /q src)"', 'rm'],
  ]
  for (const [command, kind] of rows) expect([command, read(command)[0]?.kind]).toEqual([command, kind])
  expect(read('Set-Location C:\\proj; Remove-Item src -Recurse')[0]).toMatchObject({ kind: 'rm', dir: 'C:/proj', targets: ['src'] })
  expect(classify('cd sub && rm -rf C:/proj/src')).toMatchObject({ targets: ['C:/proj/src'] })
  expect(classify('cd sub && cd C:/proj && rm -rf src')).toMatchObject({ dir: 'C:/proj' })
  expect(classify('cmd //c "rd /s /q src"')).toMatchObject({ kind: 'rm', targets: ['src'] })
  expect(classify('powershell.exe -Command "Remove-Item src -Recurse"')).toMatchObject({ kind: 'rm', targets: ['src'] })
  expect(commandName('C:\\Git\\usr\\bin\\rm.exe')).toBe('rm')
})

test('ordinary PowerShell commands are no risk at all', () => {
  for (const command of [
    'Get-ChildItem -Recurse -Force | Select-Object Name, Length',
    'Get-Content a.txt -Tail 20',
    'Test-Path C:\\proj\\src',
    'Remove-Item a.txt',
    'Remove-Item src -Recurse -WhatIf',
    'Remove-Item Env:\\TOKEN -Force',
    'New-Item -ItemType Directory -Force out',
    'Add-Content a.log "x"',
    'npm test 2>&1 | Tee-Object -Append a.log',
    'npm run build 2>$null; npm run migrate:status > $null',
    'git status; git add -A; git commit -m "Remove-Item -Recurse -Force src; rm -rf /"; git push',
    "git commit -m @'\nremove: rm -rf build\n\n`git reset --hard` is gone\n'@",
    'Write-Host "del /s /q C:\\"',
    '# Remove-Item src -Recurse\ngit status',
    'Get-Process node | Stop-Process -Force',
    'Get-Date | Out-File $env:TEMP\\now.txt',
    '$x = 5 -gt 3; if ($x) { "yes" }',
    'Select-String -Path *.ts -Pattern "rm -rf"',
    'Invoke-WebRequest https://x.dev/a.json | ConvertFrom-Json',
    'python -c "print(1 > 0)"',
    'docker ps; kubectl get pods',
    'cmd /c dir',
    'cmd /c "npm test"',
  ]) {
    const held = read(command)
    expect([command, held]).toEqual([command, []])
  }
})

test('a harmless PowerShell command runs with nothing measured; a lossy one is refused where no one can answer', async ($, on) => {
  const w = windows({ files: BUILD_SCAN, writes: '' })
  stub(on, w)
  await start($, w)

  expect(((await call($, 'Get-ChildItem | Select-Object -First 3')) as any)?.deny).toBeUndefined()
  expect(((await call($, 'Set-Content new.txt "x"')) as any)?.deny).toBeUndefined()
  expect(w.ran).toHaveLength(2)
  expect(((await call($, 'Remove-Item -Recurse -Force C:\\work\\build')) as any)?.deny).toMatch(/Command: Remove-Item -Recurse -Force C:\\work\\build\. It would have: delete 9 files/)
  expect(((await call($, 'Remove-Item $dir -Recurse')) as any)?.deny).toMatch(/paths decided at run time/)
  expect(((await call($, 'gci *.log | Remove-Item -Force')) as any)?.deny).toMatch(/on paths from its input/)
})

test('a guard that breaks refuses a risky PowerShell command and lets a plain one through', async ($, on) => {
  const w = windows({}, { cwd: '' })
  stub(on, w)
  await start($, { ...w, cwd: '/work' })

  expect(((await call($, 'Remove-Item src -Recurse')) as any)?.deny).toBeDefined()
  expect(((await call($, 'Get-Date')) as any)?.deny).toBeUndefined()
})

test('house rules and the push line read PowerShell too', () => {
  for (const command of ['Get-Content a.txt', 'git status', 'Get-ChildItem | Sort-Object Name']) expect([command, isReadOnly(readableLine('PowerShell', command))]).toEqual([command, true])
  expect(isReadOnly(readableLine('PowerShell', 'Invoke-Sqlcmd -Query x'))).toBe(false)
  expect(callsMethod('PowerShell', '$doc.Save("a")')).toBe(true)
  expect(pushesOf(readableLine('PowerShell', 'git.exe -C C:\\proj push up'))).toEqual([{ dir: 'C:/proj', remote: 'up' }])
})
