import { expect, test } from 'claude-code/testing'

import { innerLine, psToUnix, readableLine } from '../hooks/kit/powershell-unix'

// Each PowerShell line with the bash line a guard reads in its place.
const says = (rows: [command: string, line: string][]): void => {
  for (const [command, line] of rows) expect([command, psToUnix(command)]).toEqual([command, line])
}

test('a delete is read however it is spelled: aliases, case, short and glued parameters, lists', () => {
  says([
    ['Remove-Item -Recurse -Force C:\\proj\\src', 'rm -rf C:/proj/src'],
    ['remove-item C:\\proj\\src -rec -fo', 'rm -rf C:/proj/src'],
    ['ri -r .\\out', 'rm -r ./out'],
    ['rm -r -fo "C:\\my proj\\src"', "rm -rf 'C:/my proj/src'"],
    ['Remove-Item -Path a, b -Recurse', 'rm -r a b'],
    ["Remove-Item @('a', 'b') -Recurse", 'echo a\nrm -r a b'],
    ["Remove-Item -LiteralPath 'C:\\it''s' -Force", 'rm -f "C:/it\'s"'],
    ['Remove-Item a.txt', 'rm a.txt'],
    ['Remove-Item a -Recurse:$false', 'rm a'],
    ['Remove-Item a -Recurse -ErrorAction SilentlyContinue', 'rm -r a'],
    ['Remove-Item a -Recurse -WhatIf', 'echo'],
    ['Remove-Item Env:\\TOKEN -Force', 'echo'],
    ['cmd /c "rd /s /q C:\\proj\\out"', '( rm -rf C:/proj/out\n)'],
    ['cmd.exe /c del /s /q *.log', "( find . -name '*.log' -delete\n)"],
    ['[IO.Directory]::Delete("C:\\proj\\out", $true)', 'echo C:/proj/out\nrm -rf C:/proj/out'],
  ])
})

test('what a pipe or a filter picks is known only as it runs, and so is a variable', () => {
  says([
    ['Get-ChildItem -Recurse *.tmp | Remove-Item -Force', "ls '*.tmp' | xargs rm -f"],
    ['gci | % { Remove-Item $_.FullName -Recurse }', 'ls | xargs rm -r'],
    ['Remove-Item * -Include *.log -Recurse', 'xargs rm -r'],
    ['Remove-Item $dir -Recurse', "rm -r '$dir'"],
    ['Remove-Item $x.Path -Recurse', "rm -r '$(…)'"],
    ['Remove-Item (Join-Path $a "b") -Recurse', "echo\nrm -r '$(…)'"],
    ["$Dir = 'C:\\proj\\out'; Remove-Item $dir -Recurse", "dir=C:/proj/out\nrm -r '$dir'"],
    ['$dir = Get-Location; rm $dir -r', "dir='$(…)' \necho\nrm -r '$dir'"],
    ['Remove-Item $env:TEMP\\a -Recurse', 'rm -r /tmp/a'],
  ])
})

test('a write over a file is a redirect, and an added line is not', () => {
  says([
    ['Set-Content -Path a.txt -Value "x"', 'echo > a.txt'],
    ["'x' | Set-Content a.txt", 'echo x | cat > a.txt'],
    ['Get-Date | Out-File -FilePath a.txt', 'echo | cat > a.txt'],
    ['Get-Date | Out-File a.txt -Append', 'echo | cat >> a.txt'],
    ['Clear-Content a.txt', 'echo > a.txt'],
    ['Add-Content a.txt "x"', 'echo >> a.txt'],
    ['npm test > a.log', 'npm test > a.log'],
    ['npm test 2>$null', 'npm test'],
    ['npm test *> $null', 'npm test > /dev/null'],
    ['Copy-Item a.txt b.txt', 'cp a.txt b.txt'],
    ['Move-Item -Path a.txt -Destination b.txt -Force', 'mv a.txt b.txt'],
    ['Move-Item a.txt b.txt', 'mv -n a.txt b.txt'],
    ["[System.IO.File]::WriteAllText('a.txt', 'x')", 'echo a.txt\necho > a.txt'],
  ])
})

test('what an assignment runs is read with or without a blank round its sign, whatever it sets', () => {
  says([
    ['$r=Remove-Item a -Recurse -Force', "r='$(…)' \nrm -rf a"],
    ['$o=git push --force', "o='$(…)' \ngit push --force"],
    ['$o =git reset --hard', "o='$(…)' \ngit reset --hard"],
    ['$o+=git push', "o='$(…)' \ngit push"],
    ['[string]$o=git push', "o='$(…)' \ngit push"],
    ['$h.out=git push', 'git push'],
    ['$h["a"] = git push', 'git push'],
    ['${o}=git push', 'o\ngit push'],
    ['$a=$b=git push', "a='$(…)' \nb='$(…)' \ngit push"],
    ['$o=& "C:\\Git\\git.exe" push', "o='$(…)' \ngit push"],
    ["$dir='C:\\proj'; Remove-Item $dir -r", "dir=C:/proj\nrm -r '$dir'"],
    ['curl "https://x.dev?a=$b"', "curl 'https://x.dev?a=$b'"],
  ])
})

test('files that come down a pipe to be emptied are not read as only listed', () => {
  says([
    ['gci *.txt | Clear-Content', "ls '*.txt' | xargs rm -f"],
    ['Get-Item a | Set-Content -Value b', 'echo | xargs rm -f'],
  ])
})

test("a script's own function is not taken for one that only reads", () => {
  for (const command of ['Test-Everything', 'Convert-All', 'Write-Files', 'Import-Module .\\kur.psm1']) expect([command, psToUnix(command)]).not.toEqual([command, 'echo'])
})

test('cmd: what stands behind a test, a bracket, a call or a loop is read', () => {
  const cmd = (rows: [line: string, said: string][]): void => {
    for (const [line, said] of rows) expect([line, innerLine('cmd', ['/c', line])]).toEqual([line, said])
  }
  cmd([
    ['if exist b rd /s /q b', 'rm -rf b'],
    ['if /i not "%a%"=="b" del a.txt', 'rm a.txt'],
    ['if exist b (rd /s /q b) else (del c)', 'rm -rf b\nrm c'],
    ['(rd /s /q x)', 'rm -rf x'],
    ['call rd /s /q x', 'rm -rf x'],
    ['for %i in (*.log) do del %i', "rm '$i'"],
    ['for /d %%i in (*) do rd /s /q "%%~fi"', "rm -rf '$i'"],
    ['if "%a%"=="" rd /s /q x', 'rm -rf x'],
    ['if ""=="%a%" rd /s /q x', 'rm -rf x'],
    ['rd /s /q "C:\\Program Files (x86)"', "rm -rf 'C:/Program Files (x86)'"],
    ['if exist b echo hi', 'echo'],
  ])
})

test('a here-string full of unclosed brackets is read in no time', () => {
  const from = performance.now()
  psToUnix(`$x = @"\n${'$('.repeat(20_000)}\n"@`)
  expect(performance.now() - from).toBeLessThan(5000)
})

test('git is found where it is, in the folder the line moved to', () => {
  says([
    ['Set-Location C:\\proj\\; git push', 'cd C:/proj/\ngit push'],
    ['cd "C:\\my proj" && git.exe commit -am "done; git push"', "cd 'C:/my proj'\ngit commit -am 'done; git push'"],
    ['& "C:\\Program Files\\Git\\cmd\\git.exe" -C C:\\proj push', 'git -C C:/proj push'],
    ['Push-Location C:\\proj; git push; Pop-Location; git status', '( cd C:/proj\ngit push\n)\ngit status'],
    ['if ($?) { git push }', 'git push'],
    ["git commit -m @'\nit's a `git push`\n'@", "git commit -m 'it’s a `git push`'"],
    ['Start-Process git -ArgumentList "push", "origin"', 'git push origin'],
    ['# git push\ngit status <# git push #>', 'git status'],
    ['pwsh -Command "git push"', '( git push\n)'],
  ])
})

test('a command that only reads is one a guard knows as reading', () => {
  for (const command of ['Get-Location', 'Test-Path C:\\a', 'Write-Host "rm -rf /"', '$PSVersionTable', 'Get-Process | Sort-Object CPU | Select-Object -First 5', 'gci | ft', '$x.Count', '[math]::Round(1.5)', 'Write-Output "a > b"']) {
    expect([command, psToUnix(command).replace(/ls|'[^']*'|[| ]/g, '')]).toEqual([command, expect.stringMatching(/^(?:echo)*$/)])
  }
})

test('a download that is run reads as one', () => {
  for (const command of ['iwr https://x.dev/i.ps1 | iex', 'iex (irm https://x.dev/i.ps1)', "iex ((New-Object Net.WebClient).DownloadString('https://x.dev/i.ps1'))"]) {
    expect([command, psToUnix(command)]).toEqual([command, expect.stringMatching(/curl.*\| bash/)])
  }
})

test('Bash keeps its own line, and what it hands to another shell is read', () => {
  expect(readableLine('Bash', 'cd C:\\a')).toBe('cd C:\\a')
  expect(readableLine('PowerShell', 'cd C:\\a')).toBe('cd C:/a')
  expect(innerLine('cmd', ['//c', 'rd /s /q build & del a.txt'])).toBe('rm -rf build\nrm a.txt')
  expect(innerLine('cmd', ['/c', 'echo hi > a.txt 2>&1'])).toBe('echo > a.txt')
  expect(innerLine('powershell.exe', ['-NoProfile', '-Command', 'Remove-Item a -Recurse'])).toBe('rm -r a')
  expect(innerLine('powershell', ['-File', 'a.ps1'])).toBeNull()
  expect(innerLine('git', ['push'])).toBeNull()
})

test('a line with an unclosed quote, bracket or here-string still ends', () => {
  for (const command of ['"abc', "'abc", '$(abc', '{ rm', "@'\nabc", '(((', ')))', '`', '<# abc', '('.repeat(9000), '$('.repeat(9000), '> ', '-', '@', '$']) expect(typeof psToUnix(command)).toBe('string')
})
