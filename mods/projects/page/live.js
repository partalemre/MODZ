// Who is still live when the board draws. data.js is rewritten only while the pane reads; after it closes the last
// file stays, so a live mark older than build.ts's LIVE_MS is taken off here, as withLiveNow does in the pane.
const BOARD_LIVE_MS = 180000

function boardNow(board, nowMs) {
  if (!board || nowMs - board.at < BOARD_LIVE_MS) return board
  const still = one => ({ ...one, isLive: false })
  return { ...board, projects: board.projects.map(p => ({ ...still(p), chats: (p.chats ?? []).map(still), runs: (p.runs ?? []).map(still) })) }
}

// A script's functions are already the page's; the tests import this file as a module, where they are not.
globalThis.boardNow = boardNow
