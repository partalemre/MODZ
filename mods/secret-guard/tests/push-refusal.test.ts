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

test('the writer refusal speaks Turkish too, with the folder to push from', async ($, on) => {
  const setup = fresh('Bir kez izin ver')
  await start($, on, setup)

  const ran: any = await call($, `./gen.sh && ${SHIP}`)
  expect(ran.deny).toContain('yazmış olabilir')
  expect(ran.deny).toContain('git -C /work push')
})
