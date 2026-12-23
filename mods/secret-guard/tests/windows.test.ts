import { expect, test } from 'claude-code/testing'

import { isGuarded, isRiskyAsIs } from '../hooks/bash-writes'
import { pendingOf } from '../hooks/findings'
import { isEnvFile } from '../hooks/git'
import { envRootOf } from '../hooks/move'
import { skillGitCommand } from '../hooks/skill-shell'
import { resolvePath } from '../hooks/tools'
import { createVault } from '../hooks/vault'
import { english, start } from './setup'

// Windows: its paths, and the PowerShell tool. Neither may refuse a plain git command, or let a key through unread.

// Built from pieces so this file never holds a literal that a scanner would take for a real key.
const ANT = ['sk', 'ant', 'api03', 'Zx9Qw7Er5Ty3Ui1Op8As6Df4Gh2Jk'].join('-')
const ONE = ['⟦', 'secret:1', '⟧'].join('')
const call = async ($: any, command: string, tool = 'PowerShell') => $.tool.call({ tool, command })
const askedOf = (setup: { asked: string[] }) => setup.asked.filter(line => !line.startsWith('LOG'))

test('a folder named with a drive is the folder git is asked in, never one under the session folder', async ($, on) => {
  const setup = { ...english('Allow once'), cwd: 'C:\\work', gitDirs: [] as string[] }
  await start($, on, setup)

  const rows: [tool: string, command: string, folder: string][] = [
    ['Bash', 'cd C:/proj && git commit -m x', 'C:/proj'],
    ['Bash', 'cd "C:\\proj" && git commit -m x', 'C:/proj'],
    ['Bash', 'git -C C:/proj push', 'C:/proj'],
    ['Bash', 'cd /c/proj && git push', 'C:/proj'],
    ['Bash', 'cd sub && git push', 'C:/work/sub'],
    ['Bash', 'cd C:/proj && cd D:/other && git push', 'D:/other'],
    ['Bash', '"C:\\Program Files\\Git\\bin\\git.exe" -C C:/proj push', 'C:/proj'],
    ['PowerShell', 'Set-Location C:\\proj\\; git push', 'C:/proj'],
    ['PowerShell', 'cd C:\\proj; git add .; if ($?) { git commit -m "x" }', 'C:/proj'],
    ['PowerShell', '& "C:\\Program Files\\Git\\cmd\\git.exe" -C "C:\\proj" push', 'C:/proj'],
    ['PowerShell', '$dir = "C:\\proj"; Set-Location $dir; git push', 'C:/proj'],
  ]
  for (const [tool, command, folder] of rows) {
    setup.gitDirs.splice(0)
    const ran: any = await call($, command, tool)
    expect([command, ran.deny]).toEqual([command, undefined])
    expect([command, [...new Set(setup.gitDirs)]]).toEqual([command, [folder]])
  }
})

test('paths fold as before on macOS and Linux', () => {
  expect(resolvePath('/work', '../app/./a.ts')).toBe('/app/a.ts')
  expect(resolvePath('/work', '/c/proj')).toBe('/c/proj')
  expect(resolvePath('/work', 'a\\b')).toBe('/work/a\\b')
})

test('a home folder only USERPROFILE names is found', async ($, on) => {
  const setup = { ...english('Allow once'), gitDirs: [] as string[] }
  setup.env.USERPROFILE = '/profiles/u'
  await start($, on, setup)

  await call($, 'cd ~/site && git push', 'Bash')
  await call($, 'cd $HOME\\notes; git push')
  await call($, 'cd $env:USERPROFILE\\docs; git push')

  expect([...new Set(setup.gitDirs)]).toEqual(['/profiles/u/site', '/profiles/u/notes', '/profiles/u/docs'])
})

test('an env file is one whichever slash leads to it', () => {
  for (const path of ['C:\\proj\\.env', 'C:/proj/.env.local', '\\\\srv\\share\\.env', '.env', '/proj/.env']) expect([path, isEnvFile(path)]).toEqual([path, true])
  for (const path of ['C:\\proj\\.env.example', 'C:\\.env\\a.ts', '/proj/env']) expect([path, isEnvFile(path)]).toEqual([path, false])
})

test('the search for the repository of a file on a drive ends at the drive', async () => {
  const looked: string[] = []
  const exists = async (path: string) => looked.push(path) < 0
  expect(await envRootOf({ path: 'C:\\work\\src\\a.ts', cwd: 'C:\\work', exists })).toEqual({ root: 'C:\\work', isRepo: false })
  expect(looked).toEqual(['C:/work/src/.git', 'C:/work/.git', 'C:/.git'])
  const secret = { kind: 'x', label: 'Key', value: ANT, envName: 'KEY', line: 1, isMovable: true, where: '' } as any
  expect(pendingOf({ secrets: [secret], envFiles: [], path: 'C:\\work\\src\\a.ts', command: '' }, 'C:\\work').subject).toBe('src/a.ts')
})

test('a key PowerShell would write is held, and one it puts in .env is not', async ($, on) => {
  const setup = english('Cancel')
  await start($, on, setup)

  const held = [
    `Set-Content -Path src\\a.ts -Value 'const k = "${ANT}"'`,
    `'const k = "${ANT}"' | Out-File src\\a.ts -Encoding utf8`,
    `@'\nconst k = "${ANT}"\n'@ | Set-Content src\\a.ts`,
    `$body = @"\nconst k = "${ANT}"\n"@\nSet-Content src\\a.ts $body`,
    `"KEY=${ANT}" > config.txt`,
    `Add-Content config.txt "KEY=${ANT}"`,
    `[System.IO.File]::WriteAllText("C:\\proj\\a.ts", "k=${ANT}")`,
    `$k='${ANT}'; Set-Content x.ts $k`,
    `$k = '${ANT}'; Set-Content x.ts "KEY=$k"`,
    `$env:K = '${ANT}'; Set-Content x.ts $env:K`,
    `New-Item x.ts -Value '${ANT}'`,
    `cmd /c "echo ${ANT} > x.ts"`,
  ]
  for (const command of held) {
    setup.asked.splice(0)
    const ran: any = await call($, command)
    expect([command, askedOf(setup).length, ran.deny]).toEqual([command, 1, expect.stringContaining('blocked this call')])
    expect([command, isRiskyAsIs({ tool: 'PowerShell', command }, createVault())]).toEqual([command, true])
  }
  for (const command of [`Set-Content .\\.env "KEY=${ANT}"`, `"KEY=${ANT}" >> C:\\proj\\.env`, `$env:KEY = '${ANT}'`]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
  }
})

test('a commit PowerShell runs is scanned as one Bash runs, and a push of files written unseen is refused', async ($, on) => {
  const setup = english('Cancel')
  await start($, on, setup)
  const blind: any = await call($, '.\\gen.ps1; git add .; git commit -m x; git push')
  expect(blind.deny).toContain('git -C /work push as its own command')

  setup.git['diff --cached --name-only'] = 'src/a.ts\n'
  setup.git['diff --cached -U0 --no-color'] = `+++ b/src/a.ts\n+const k = "${ANT}"\n`
  const denied: any = await call($, 'git commit -m "add client"')
  expect(denied.deny).toContain('src/a.ts')
  expect(setup.ran).toHaveLength(0)

  expect(isGuarded({ tool: 'PowerShell', command: 'Set-Location C:\\proj\\; git push' })).toBe(true)
  for (const command of ['$o=git commit -m x', '$o=git push --force']) expect([command, isGuarded({ tool: 'PowerShell', command })]).toEqual([command, true])
  expect(skillGitCommand({ hook_event_name: 'PreSkillShellCommand', tool_name: 'PowerShell', tool_input: { command: 'cd C:\\proj\\; git push' } })).toBe('cd C:/proj/\ngit push')
})

test('a guard that breaks refuses a PowerShell commit', async ($, on) => {
  const setup = english('Cancel')
  setup.git['diff --cached --name-only'] = '.env\n'
  await start($, on, setup)
  Object.defineProperty(setup, 'surfaces', { get: () => { throw new Error('surfaces broke') } })

  const denied: any = await call($, 'git commit -m x')
  expect(denied.deny).toMatch(/secret-guard could not check/)
})

test('a placeholder is filled in for PowerShell too', async ($, on) => {
  const setup = english('Allow once')
  await start($, on, setup)
  await ($ as any).prompt.submit({ text: `use ${ANT}` }).catch(() => undefined)

  await call($, `curl.exe -H 'x-api-key: ${ONE}' https://x.dev`)
  expect(setup.ran.at(-1)?.command).toContain(ANT)
})

test('ordinary PowerShell work is never stopped', async ($, on) => {
  const setup = english('Cancel')
  await start($, on, setup)

  for (const command of [
    'Get-ChildItem -Recurse -Filter *.ts | Select-Object -First 20',
    'Get-Content package.json | ConvertFrom-Json | Select-Object -ExpandProperty scripts',
    'Test-Path C:\\proj\\a.ts',
    'npm test 2>&1 | Select-String "fail"; git add -A; git commit -m "fix: it\'s done"; git push',
    'New-Item -ItemType Directory -Force docs; Set-Content docs\\a.md "# a"; git add docs; git commit -m x; git push',
    'git status; git log --oneline -5',
    'Get-Content a.md | Out-File b.md; git add b.md; git commit -m x; git push',
    'Remove-Item old.txt; git add -A; git commit -m x; git push',
    'Copy-Item a.txt b.txt; git add .; git commit -m x; git push',
    "git commit -m @'\nfeat: x\n\nrun `git push` in C:\\proj; cd D:\\nowhere\n'@",
    '$env:NODE_ENV = "test"; npm test; git commit -am x; git push',
    'Get-Process node | Stop-Process; Start-Sleep 2; git commit -am x; git push',
    'python -m pytest -q; if ($LASTEXITCODE -eq 0) { git commit -am x; git push }',
    'foreach ($f in Get-ChildItem *.md) { Write-Host $f.Name }; git push',
    'Set-Content out.txt (Get-Date)',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
  }
  expect(askedOf(setup)).toEqual([])
})
