import { expect, test } from 'claude-code/testing'

import { english, fresh, start } from './setup'

// A push by any spelling is judged as `git push`; a refused push names the folder to push from; a command that
// only prints, or writes text the line itself holds, is no reason to refuse.

const call = async ($: any, command: string) => $.tool.call({ tool: 'Bash', command })
const contextOf = (ran: any): string => (ran.context ?? []).join(' ')
const GH = `ghp_${'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'}`
const SHIP = 'git add -A && git commit -m x && git push'

test('gh repo create --push into a folder the line makes is refused like git push, and says where to push from', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/x'] }
  await start($, on, setup)

  for (const command of [
    'mkdir x && cd x && git init && cp ../.env . && git add . && git commit -m x && gh repo create x --private --source=. --push',
    'npx create-next-app x && cd x && git add -A && git commit -m init && gh repo create x --source=. --push',
    'mkdir x && git -C x init && git -C x add . && git -C x commit -m x && gh repo create x --private --source x --push',
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('leave the computer')])
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('git -C /work/x push')])
    // The note that a commit stays on this computer is never said of a line whose push went out.
    expect([command, contextOf(ran)]).not.toEqual([command, expect.stringContaining('stays on this computer')])
  }
})

test('gh repo create --push after a writer is refused; in a folder that is there it is scanned like a push', async ($, on) => {
  const setup = { ...english('Allow once'), gitDirs: [] as string[] }
  await start($, on, setup)

  const blind: any = await call($, './gen.sh && git add . && git commit -m x && gh repo create x --private --source=. --push')
  expect(blind.deny).toContain('may have written files that could not be checked')
  expect(blind.deny).toContain('git -C /work push')

  const plain: any = await call($, 'gh repo create x --private --source=. --push')
  expect(plain.deny).toBeUndefined()
  expect(setup.gitDirs).toContain('/work')
  // Without --push nothing leaves the computer: nothing to scan.
  setup.gitDirs.splice(0)
  await call($, 'gh repo create x --private --source=.')
  expect(setup.gitDirs).toEqual([])
})

test('a folder with a space in its name is quoted in the push to run', async ($, on) => {
  const setup = { ...english('Allow once'), missing: ['/work/a b'] }
  await start($, on, setup)

  const ran: any = await call($, 'mkdir "a b" && cd "a b" && git init && git add . && git commit -m x && git push')
  expect(ran.deny).toContain(`git -C '/work/a b' push`)
})

test('the writer refusal speaks Turkish too, with the folder to push from', async ($, on) => {
  const setup = fresh('Bir kez izin ver')
  await start($, on, setup)

  const ran: any = await call($, `./gen.sh && ${SHIP}`)
  expect(ran.deny).toContain('yazmış olabilir')
  expect(ran.deny).toContain('git -C /work push')
})

test('a command that only prints, or writes text the line holds, does not refuse the push', async ($, on) => {
  const setup = english('Allow once')
  await start($, on, setup)

  for (const command of [
    `node --version && ${SHIP}`,
    `flutter --help && ${SHIP}`,
    `curl -s localhost:3000/health && ${SHIP}`,
    `curl -s localhost:3000/health | grep ok && ${SHIP}`,
    `wget -qO- https://x/y && ${SHIP}`,
    `ls && pwd && git status && git log -1 && git diff --stat && echo done && ${SHIP}`,
    'echo ".env" >> .gitignore && git add .gitignore && git commit -m x && git push',
    "printf '.env*\\n/dist\\n' >> .gitignore && git add .gitignore && git commit -m x && git push",
    "cat > src/x.ts <<'EOF'\nexport const a = '../x'\nEOF\ngit add -A && git commit -m x && git push",
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, undefined])
  }
  // The literal text is scanned as what the line commits.
  await call($, `echo "${GH}" > token.txt && git add token.txt && git commit -m x && git push`)
  expect(setup.asked.length).toBe(1)
})

test('dependency, format, download and environment writers still refuse the push', async ($, on) => {
  const setup = english('Allow once')
  await start($, on, setup)

  for (const command of [
    'flutter pub get && git add pubspec.lock && git commit -m x && git push',
    'go mod tidy && git add go.mod go.sum && git commit -m x && git push',
    'uv sync && git add uv.lock && git commit -m x && git push',
    'npm run format && git commit -am x && git push',
    'cargo fmt && git commit -am x && git push',
    `curl -sSLo cfg.json https://x/c && ${SHIP}`,
    `curl https://x/c > cfg.json && ${SHIP}`,
    `wget https://x/c.json && ${SHIP}`,
    `node --version > v.txt && ${SHIP}`,
    `echo $TOKEN > t.txt && ${SHIP}`,
    `cat ~/.env > conf.txt && ${SHIP}`,
    // A download piped on into a file is written all the same; a shell's -v runs what it is fed.
    `curl -s https://x/api | jq -r .token > token.txt && ${SHIP}`,
    `wget -qO- https://x/c | sed s/a/b/ > cfg.json && ${SHIP}`,
    `curl -s https://x/c | python3 -c 'import sys; print(sys.stdin.read())' > f && ${SHIP}`,
    `cat build.sh | bash -v && ${SHIP}`,
    `curl -s https://x/a && ./gen.sh && ${SHIP}`,
  ]) {
    const ran: any = await call($, command)
    expect([command, ran.deny]).toEqual([command, expect.stringContaining('could not be checked')])
  }
})
