import { requestCounts } from './ledger'
import { readLedger } from './ledger-io'
import { ledgerPath, pacePath } from './page-key'
import { parsePace, withWork } from './pace'
import type { Io } from './collect'
import type { RequestCounts, Snapshot } from '../types'

/** A project's ledger as the board counts it, with the time its open work would take where its page measured a pace. */
export async function readCounts(io: Pick<Io, 'read'>, own: string, root: string): Promise<RequestCounts | undefined> {
  const counts = requestCounts(await readLedger(io, ledgerPath(own, root), root))
  if (counts === undefined) return undefined

  return withWork(counts, parsePace(await io.read(pacePath(own, root)).catch(() => '')))
}

/** Each project with its ledger's counts, read fresh; a project whose ledger has no rows has none. */
export async function withRequests(io: Pick<Io, 'read'>, own: string, snapshot: Snapshot): Promise<Snapshot> {
  const projects = await Promise.all(snapshot.projects.map(async project => {
    const { requests: _old, ...rest } = project
    const counts = await readCounts(io, own, project.root)

    return counts === undefined ? rest : { ...rest, requests: counts }
  }))

  return { ...snapshot, projects }
}
