import { expect, test } from 'claude-code/testing'

import { english, fresh, start } from './setup'

// Where a git step runs when the line itself moves, makes or names the folder: never a refusal for a folder an
// earlier step may make, never a silent scan of the wrong one.

const call = async ($: any, command: string) => $.tool.call({ tool: 'Bash', command })
const contextOf = (ran: any): string => (ran.context ?? []).join(' ')

test('a folder an earlier command on the line makes is never a reason to refuse an add or a commit', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/wt', '/work/app', '/work/site', '/work/a/b', '/work/x'], gitDirs: [] as string[] }
  await start($, on, setup)

  for (const command of [
    'git worktree add -b feat ../wt && cd ../wt && git add .',
    'git init -b main app && cd app && git add .',
    'git clone --depth 1 https://x/y/site.git && cd site && git add . && git commit -m x',
    'cp -R tpl app && cd app && git init && git add .',
    'mkdir -p a/b && cd a/b && git add .',
    'mkdir -p ./app/ && cd app && git commit -m x',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
    expect([command, contextOf(ran)]).toEqual([command, expect.stringContaining('did not scan')])
    // Only what is true: the commit stays here, and a push of its own is the one that is scanned.
    expect([command, contextOf(ran)]).toEqual([command, expect.stringContaining('git push as its own command')])
    expect([command, contextOf(ran)]).not.toEqual([command, expect.stringContaining('will be scanned')])
  }
  // The folder is surely the new one: the session's is never scanned in its place.
  expect(setup.gitDirs).not.toContain('/work')
})

test('a push into a folder the same line makes is refused: its files could not be checked before they leave', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/x', '/work/site', '/work/app', '/work/repo'] }
  await start($, on, setup)

  for (const command of [
    'mkdir x && cd x && git init && cp ../.env . && git add . && git commit -m x && git push',
    'git clone --depth 1 https://x/y/site.git && cd site && git add . && git push',
    'git clone https://x/y/repo && cd repo && echo KEY=1 > .env && git add -A && git commit -m x && git push',
    'mkdir -p ./app/ && cd app && git push',
    'cd $(mktemp -d) && git init && git add . && git commit -m x && git push',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('leave the computer')])
    // The folder to push from by its full path; a mktemp one has none before the line runs.
    const folder = command.includes('mktemp') ? "<that folder's full path>" : `/work/${/cd (?:\.\/)?(\w+)/.exec(command)?.[1]}`
    expect([command, ran.deny]).toEqual([command, expect.stringContaining(`git -C ${folder} push as its own command`)])
  }
})

test('a folder some other earlier command may make is scanned where git would land, and Claude is told', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/site-1.0', '/work/out'], gitDirs: [] as string[] }
  await start($, on, setup)

  const unpacked: any = await call($, 'tar xzf site.tgz && cd site-1.0 && git add . && git commit -m x')
  const scripted: any = await call($, './setup.sh; cd out; git add .')

  for (const ran of [unpacked, scripted]) {
    expect(ran.deny).toBeUndefined()
    expect(contextOf(ran)).toContain('may make')
    expect(contextOf(ran)).toContain('git push as its own command')
  }
  // If the folder is never made, `cd` fails and git runs where the line was: that folder is the one scanned.
  expect(setup.gitDirs).toContain('/work')
  // A push there is refused all the same: it would send what the folder holds once made, never read.
  for (const command of ['tar xzf site.tgz && cd site-1.0 && git push', './setup.sh; cd out; git push', './build.sh && cd out && git add . && git commit -m x && git push']) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('leave the computer')])
  }
})

test('the refusal of an unscanned push speaks Turkish too', async ($, on) => {
  const setup = { ...fresh('Bir kez izin ver'), missing: ['/work/x'] }
  await start($, on, setup)

  const ran: any = await call($, 'mkdir x && cd x && git init && git add . && git commit -m x && git push')
  expect(ran.deny).toContain('bilgisayardan çıkmadan önce')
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

test('a push after a commit of what an earlier command wrote unseen is refused; a check before it is not', async ($, on) => {
  const setup = english('Allow once')
  await start($, on, setup)

  // The scan reads the work tree before the line runs: a script, a build, a copy or a download writes after that.
  for (const command of ['./gen.sh && git add . && git commit -m x && git push', 'npm run build && git add -A && git commit -m x && git push', 'cp ~/.env . && git add . && git commit -m x && git push', 'git add . && bash make-config.sh && git commit -am x && git push',
    // A word that looks like a check or an install counts only where a known runner reads it.
    './gen.sh -i && git add . && git commit -m x && git push',
    './gen.sh test && git add . && git commit -m x && git push',
    'make install && git add . && git commit -m x && git push',
    'curl -i -o cfg.json https://x/c && git add . && git commit -m x && git push',
    'python3 gen.py -c prod.yml && git add . && git commit -m x && git push',
    'node build.js -p && git add . && git commit -m x && git push',
    // A reader redirected from outside the folder, and an env file the scan never reads, copied in.
    'cat ~/.env > conf.txt && git add . && git commit -m x && git push',
    'cp .env .env.bak && git add -A && git commit -m x && git push']) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('git -C /work push as its own command')])
  }
  // Nothing new is committed, the commit is not pushed, or what ran before only checks or reads, or edits with code
  // the line itself holds.
  for (const command of [
    './gen.sh && git push',
    'npm run build && git add -A && git commit -m x',
    'bun test && git commit -am x && git push',
    'timeout 300 npm test 2>&1 | grep -E "pass|fail" && git add -A && git commit -m x && git push',
    'corepack pnpm lint 2>&1 | tail -2 && corepack pnpm exec vitest run && git commit -am x && git push',
    "python3 - <<'PY'\nopen('a','w').write('b')\nPY\ngit commit -am x && git push",
    "sed -i '' 's/a/b/' x.md && git commit -am x && git push",
    'git add . && git commit -m x && git push',
    'git commit -am x && git push && ./deploy.sh',
    'mkdir -p d && echo "# d" > d/README.md && git add d && git commit -m x && git push',
    'corepack pnpm exec prettier --write a.md && git commit -am x && git push',
    'npm i -s left-pad && git commit -am x && git push',
    'cp -r tpl/a tpl/b && cp ~/notes.md /tmp/x/ && git add tpl && git commit -m x && git push',
    'I=$(gh issue create --title t) && git commit -am "x $I" && git push',
    'node --check a.js && npx tsc --noEmit && python3 -m pytest -q && git commit -am x && git push',
    'corepack pnpm add left-pad && bun add x && git commit -am x && git push',
    // A plain commit takes the index as the scan read it, whatever a script wrote to the work tree.
    './gen.sh && git commit -m x && git push',
    'git add . && ./gen.sh && git commit -m x && git push',
    'bin/modz check modz; git commit -q -m x && git push',
    // A runner's valued option does not hide what it runs.
    'pnpm --filter app test && git commit -am x && git push',
    'npm --prefix web test && git commit -am x && git push',
    'yarn workspace app test && git commit -am x && git push',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
  }
})
