// The session crab's dress is decided in one place and told to the other chats (hooks/home-dress.ts).
import { expect } from 'claude-code/testing'

import type { AgentRun } from '../types'
import { scanOf } from '../hooks/chats'
import { dressIn, homeDress, sharedDressOf } from '../hooks/home-dress'
import { leadDress } from '../hooks/strip-scene'
import { test } from './fixtures'

const main = (more: Partial<AgentRun> = {}): AgentRun =>
  ({ id: 'main', isMain: true, type: 'main', description: 'Fix the tests', model: 'claude-fable-5-2', status: 'running', trade: 'test', startedAt: 0, contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 1, round: 1, toolCount: 1, ...more }) as AgentRun

test('the session crab wears its work at work and the everyday outfit at rest, the same creature both times', () => {
  const atWork = homeDress([main()])
  const atRest = homeDress([main({ status: 'done' })])

  expect(atWork.costume).toBe('test')
  expect(atRest.costume).toBe('other')
  expect(atWork.look?.kind).toBe('fable')
  expect(atRest.look?.kind).toBe('fable')
  expect(atRest.look?.shell).toBe(atWork.look?.shell)
  // Before its first request the session has no model: the crab as it always was.
  expect(homeDress([]).look?.kind).toBeUndefined()
  // Its own scene dresses it from the same place.
  expect(leadDress({ crew: [main()], mood: 'working', home: 'fable' })).toEqual(atWork)
  expect(leadDress({ crew: [], mood: 'happy', home: 'fable' })).toEqual({ ...atRest, mood: 'happy' })
})

test('a dress told to the other chats comes back the same; a malformed one is left out', () => {
  const worn = homeDress([main()])
  const told = sharedDressOf(worn)

  expect(JSON.parse(JSON.stringify(told))).toEqual(told)
  expect(dressIn(told, 'Other chat')).toEqual({ ...worn, look: { ...worn.look, name: 'Other chat' } })
  for (const bad of [undefined, 'test', {}, { ...told, shell: 'url(#x)' }, { ...told, costume: '<g>' }, { ...told, eyes: 'big' }]) expect(dressIn(bad, '')).toBeUndefined()
  // An unknown creature or accent is dropped, the rest kept.
  expect(dressIn({ ...told, kind: 'dragon', accent: 'red' }, '')?.look?.kind).toBeUndefined()
})

test('another chat`s heartbeat carries its dress to the list the village reads, checked on the way', () => {
  const beat = { project: 'w', title: 'T', state: 'working', since: 0, at: 1000 }
  const told = sharedDressOf(homeDress([main()]))
  const { chats } = scanOf([['sessions/a', { ...beat, dress: told }], ['sessions/b', { ...beat, dress: { costume: 'x', shell: 'nope', eyes: 'dot' } }], ['sessions/c', beat]], 'sessions/me', 2000)

  expect(chats.find(chat => chat.id === 'a')?.dress).toEqual(told)
  expect(chats.find(chat => chat.id === 'b')?.dress).toBeUndefined()
  expect(chats.find(chat => chat.id === 'c')?.dress).toBeUndefined()
})
