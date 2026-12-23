import type { Io } from './collect'
import { emptyLedger, normal } from './ledger'
import { changeLedger, freshLedger } from './ledger-io'
import type { LedgerIo } from './ledger-io'
import { ledgerPath } from './page-key'
import { oldNames } from './roots'
import type { Ledger, RequestRow } from '../types'

// On Windows one project's requests may have been kept under two spellings of its folder. The rows of the other
// spellings move into the project's own list; their old file is copied aside and then emptied, not removed, so a chat
// still on an older version of the mod can go on writing there and is taken over again.

const sameRow = (one: RequestRow, other: RequestRow): boolean => one.at === other.at && one.chat === other.chat && normal(one.text) === normal(other.text)

/** `ledger` with the rows of `old` it does not hold yet, under new ids; a second go adds nothing. */
export function withRowsOf(ledger: Ledger, old: Ledger): Ledger {
  const missing = old.requests.filter(row => !ledger.requests.some(held => sameRow(held, row)))
  const requests = [...ledger.requests, ...missing.map((row, index) => ({ ...row, id: `R${ledger.nextId + index}` }))]
  const skipped = [...new Set([...(ledger.skipped ?? []), ...(old.skipped ?? [])])]

  return { ...ledger, nextId: ledger.nextId + missing.length, requests, ...(skipped.length > 0 ? { skipped } : {}) }
}

/** Takes over what was kept under other spellings of `root`. A list that is busy or cannot be read stays where it is
 * for the next time. */
export async function adoptSpellings(io: LedgerIo & Pick<Io, 'log'>, own: string, root: string): Promise<void> {
  for (const name of oldNames(root)) {
    const path = ledgerPath(own, name)
    try {
      if (!(await io.exists(path)) || (await freshLedger(io, path, name)).requests.length === 0) continue
      await changeLedger(io, { path, project: name }, async old => {
        await io.write(`${path}.${await io.now()}.moved`, JSON.stringify(old))
        await changeLedger(io, { path: ledgerPath(own, root), project: root }, ledger => ({ ledger: withRowsOf(ledger, old) }))

        return { ledger: { ...emptyLedger(name), nextId: old.nextId } }
      })
    } catch (error) {
      io.log?.(`projects: requests kept under ${name} not taken over (${error instanceof Error ? error.message : String(error)})`)
    }
  }
}
