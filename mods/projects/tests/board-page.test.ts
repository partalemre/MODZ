import { expect, test } from 'claude-code/testing'

import '../page/live.js'

type Live = { isLive: boolean }
type Board = { at: number; projects: (Live & { chats: Live[]; runs: Live[] })[] }
// A plain browser script with no exports: it hands its function to the page through the global object.
const { boardNow } = globalThis as unknown as { boardNow: (board: Board | undefined, nowMs: number) => Board }

const at = Date.parse('2026-11-20T12:00:00.000Z')
const run = { isLive: true }
const board = { at, projects: [{ isLive: true, chats: [{ isLive: true }], runs: [run] }] }

test('the board stops calling a project live once its data is older than a live mark lasts', () => {
  expect(boardNow(board, at + 60_000)).toBe(board)
  const later = boardNow(board, at + 30 * 60_000)
  expect(later.projects[0]?.isLive).toBe(false)
  expect(later.projects[0]?.chats[0]?.isLive).toBe(false)
  expect(later.projects[0]?.runs[0]?.isLive).toBe(false)
  expect(board.projects[0]?.isLive).toBe(true)
  expect(boardNow(undefined, at)).toBeUndefined()
})
