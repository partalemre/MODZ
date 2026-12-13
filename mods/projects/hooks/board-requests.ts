import { requestCounts } from './ledger'
import { readLedger } from './ledger-io'
import { ledgerPath } from './page-key'
import type { Io } from './collect'
import type { Snapshot } from '../types'

/** Each project with its ledger's counts, read fresh; a project whose ledger has no rows has none. */
export async function withRequests(io: Pick<Io, 'read'>, own: string, snapshot: Snapshot): Promise<Snapshot> {
  const projects = await Promise.all(snapshot.projects.map(async project => {
    const { requests: _old, ...rest } = project
    const counts = requestCounts(await readLedger(io, ledgerPath(own, project.root), project.root))

    return counts === undefined ? rest : { ...rest, requests: counts }
  }))

  return { ...snapshot, projects }
}
