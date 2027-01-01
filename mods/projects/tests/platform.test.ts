import { expect, test } from 'claude-code/testing'

import { platformFrom } from '../hooks/platform'

const asking = (over: { os?: string; told?: unknown; uname?: string } = {}) => {
  const ran: string[] = []

  return {
    ran,
    ask: {
      os: async () => over.os,
      told: async () => {
        if (!('told' in over)) throw new TypeError('no such call')
        return over.told
      },
      uname: async () => (ran.push('uname'), over.uname ?? ''),
    },
  }
}

test('the system is taken from the engine, and no program is started for it', async () => {
  for (const [told, name] of [['windows', 'win32'], ['macos', 'darwin'], ['linux', 'linux']] as const) {
    const { ask, ran } = asking({ told })
    expect(await platformFrom(ask)).toBe(name)
    expect(ran).toEqual([])
  }
  const windows = asking({ os: 'Windows_NT' })
  expect(await platformFrom(windows.ask)).toBe('win32')
  expect(windows.ran).toEqual([])
})

test('an engine that does not say is asked through uname', async () => {
  expect(await platformFrom(asking({ uname: 'Darwin\n' }).ask)).toBe('darwin')
  expect(await platformFrom(asking({ uname: 'Linux\n' }).ask)).toBe('linux')
  expect(await platformFrom(asking().ask)).toBe('linux')
})
