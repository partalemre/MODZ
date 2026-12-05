import { expect, test } from 'claude-code/testing'

import { english, fresh, start } from './setup'

// A push by any spelling is judged as `git push`; a refused push names the folder to push from; a command that
// only prints, or writes text the line itself holds, is no reason to refuse.

const call = async ($: any, command: string) => $.tool.call({ tool: 'Bash', command })
const contextOf = (ran: any): string => (ran.context ?? []).join(' ')
const GH = `ghp_${'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'}`
const SHIP = 'git add -A && git commit -m x && git push'

test('the writer refusal speaks Turkish too, with the folder to push from', async ($, on) => {
  const setup = fresh('Bir kez izin ver')
  await start($, on, setup)

  const ran: any = await call($, `./gen.sh && ${SHIP}`)
  expect(ran.deny).toContain('yazmış olabilir')
  expect(ran.deny).toContain('git -C /work push')
})
