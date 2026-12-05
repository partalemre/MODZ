import { expect, test } from 'claude-code/testing'

import { english, start } from './setup'

// Where a git step runs when the line itself moves, makes or names the folder: never a refusal for a folder an
// earlier step may make, never a silent scan of the wrong one.

const call = async ($: any, command: string) => $.tool.call({ tool: 'Bash', command })
const contextOf = (ran: any): string => (ran.context ?? []).join(' ')

test('a folder an earlier command on the line makes is never a reason to refuse', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/wt', '/work/app', '/work/site', '/work/a/b'], gitDirs: [] as string[] }
  await start($, on, setup)

  for (const command of [
    'git worktree add -b feat ../wt && cd ../wt && git add .',
    'git init -b main app && cd app && git add .',
    'git clone --depth 1 https://x/y/site.git && cd site && git add . && git push',
    'cp -R tpl app && cd app && git init && git add .',
    'mkdir -p a/b && cd a/b && git add .',
    'mkdir -p ./app/ && cd app && git push',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
    expect([command, contextOf(ran)]).toEqual([command, expect.stringContaining('did not scan')])
  }
  // The folder is surely the new one: the session's is never scanned in its place.
  expect(setup.gitDirs).not.toContain('/work')
})

test('a folder some other earlier command may make is scanned where git would land, and Claude is told', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/site-1.0', '/work/out'], gitDirs: [] as string[] }
  await start($, on, setup)

  const unpacked: any = await call($, 'tar xzf site.tgz && cd site-1.0 && git push')
  const scripted: any = await call($, './setup.sh; cd out; git push')

  for (const ran of [unpacked, scripted]) {
    expect(ran.deny).toBeUndefined()
    expect(contextOf(ran)).toContain('may make')
  }
  // If the folder is never made, `cd` fails and git runs where the line was: that folder is the one scanned.
  expect(setup.gitDirs).toContain('/work')
})

test('a folder only a cd or a command that makes nothing names is still refused when it is not there', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/typo'] }
  await start($, on, setup)

  // A command after the cd cannot have made the folder the cd went into.
  const quiet = ['cd typo && git push', 'mkdir build && cd typo && git push', 'echo hi; cd typo; git push', 'git status && cd typo && git push']
  for (const command of [...quiet, 'cd typo && npm test && git push', 'cd typo; mkdir typo; git push']) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringMatching(/is not there/)])
  }
})

test('env -C and sudo -D move only their own command, and the scan with it', async ($, on) => {
  const setup = { ...english('Allow once'), gitDirs: [] as string[] }
  await start($, on, setup)

  for (const command of ['env -C /x git push', 'env --chdir=/x git push', 'sudo -D /x git push', 'sudo --chdir=/x git push']) {
    setup.gitDirs.splice(0)
    await call($, command)
    expect([command, [...new Set(setup.gitDirs)]]).toEqual([command, ['/x']])
  }
  setup.gitDirs.splice(0)
  await call($, 'env -C /x true && git push')
  expect([...new Set(setup.gitDirs)]).toEqual(['/work'])
})

test('a folder a command substitution names is not refused: the session folder is scanned and Claude is told', async ($, on) => {
  const setup = { ...english('Allow once'), gitDirs: [] as string[] }
  await start($, on, setup)

  // git rev-parse answers nothing here, as outside a repository: the folder cannot be known before the line runs.
  for (const command of ['cd "$(git rev-parse --show-toplevel)" && git commit -m x', 'cd /a && cd "$(git rev-parse --show-toplevel)" && git push', 'git -C "$(pwd)" commit -m x', 'cd `pwd` && git push']) {
    setup.gitDirs.splice(0)
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
    expect([command, contextOf(ran)]).toEqual([command, expect.stringContaining("session folder's repository")])
    expect([command, [...new Set(setup.gitDirs)]]).toEqual([command, ['/work']])
  }
  // A variable is not a substitution: it may name any repository, so it is still refused.
  const variable: any = await call($, 'cd "$REPO" && git push')
  expect(variable.deny).toMatch(/could not tell which folder/)
})
