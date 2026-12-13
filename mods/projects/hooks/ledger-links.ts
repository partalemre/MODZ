import type { Ask, Ledger, RequestRow } from '../types'

// Where a chat-recorded row hangs on the project page. The chat stores only what it knows for sure (itself, the time,
// the plan steps it named); which of the owner's messages that was, and which list holds those steps, is the
// transcript reader's to say, so the links are found here from the reader's asks. Nothing found, no link: never a
// guessed one. Rows the compile wrote keep the ask ids it gave them.

const later = (a: Ask, b: Ask): number => a.at.localeCompare(b.at)

// The chat that first recorded the row: its later changes may be the owner's, who has no chat.
const recorderOf = (row: RequestRow): string => row.history[0]?.chat || row.chat

// The message a thread starts from: up the `follows` links within the chat.
function startOf(ask: Ask, byId: ReadonlyMap<string, Ask>): Ask {
  let at = ask
  for (let depth = 0; depth < byId.size && at.follows !== '' && byId.has(at.follows); depth += 1) at = byId.get(at.follows) as Ask

  return at
}

// Each named step in the newest list of the chat that holds it.
function stepsOf(names: readonly string[], chatAsks: readonly Ask[]): RequestRow['steps'] {
  const found: RequestRow['steps'] = []
  for (const name of names) {
    search: for (const ask of [...chatAsks].reverse()) {
      for (let list = ask.lists.length - 1; list >= 0; list -= 1) {
        const step = ask.lists[list]?.steps.findIndex(one => one.subject === name) ?? -1
        if (step >= 0) {
          found.push({ ask: ask.id, list, step })
          break search
        }
      }
    }
  }

  return found
}

function linked(row: RequestRow, chatAsks: readonly Ask[], byId: ReadonlyMap<string, Ask>): RequestRow {
  const current = chatAsks.filter(ask => ask.at <= row.at).at(-1)
  const asks = current === undefined ? [] : [...new Set([startOf(current, byId).id, current.id])]
  const names = row.stepNames ?? []

  return { ...row, asks: [...new Set([...row.asks, ...asks])], steps: names.length === 0 ? row.steps : stepsOf(names, chatAsks) }
}

// The part of an ask's id that is the message's own: a chat that was resumed or forked carries its earlier messages
// again under its own id, and the reader keeps one copy of each.
const messageOf = (id: string): string => id.slice(id.indexOf(':') + 1)

// The ids as the reader has them: one it does not hold becomes the copy of the same message it does hold.
function present(ids: readonly string[], byId: ReadonlyMap<string, Ask>, byMessage: ReadonlyMap<string, string>): string[] {
  return [...new Set(ids.map(id => (byId.has(id) ? id : (byMessage.get(messageOf(id)) ?? id))))]
}

/** A copy of the ledger whose rows name the reader's asks: chat-recorded rows carry the asks and steps found for them,
 * and a message held under another copy's id (a resumed or forked chat) is named as the reader holds it, so it is
 * shown under its row and never sent to a compile again. */
export function resolveLinks(ledger: Ledger, asks: readonly Ask[]): Ledger {
  const byId = new Map(asks.map(ask => [ask.id, ask]))
  const byMessage = new Map<string, string>()
  for (const ask of asks) if (!byMessage.has(messageOf(ask.id))) byMessage.set(messageOf(ask.id), ask.id)
  const byChat = new Map<string, Ask[]>()
  for (const ask of [...asks].sort(later)) byChat.set(ask.chat, [...(byChat.get(ask.chat) ?? []), ask])
  const requests = ledger.requests.map(stored => {
    const row = { ...stored, asks: present(stored.asks, byId, byMessage) }
    const chat = recorderOf(row)
    if (row.by === 'compile' || chat === '') return row

    return linked(row, byChat.get(chat) ?? [], byId)
  })

  return { ...ledger, requests, ...(ledger.skipped === undefined ? {} : { skipped: present(ledger.skipped, byId, byMessage) }) }
}
