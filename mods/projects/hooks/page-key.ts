// A project's name on disk for its page data and its ledger: readable, and steady for a given root.

const HASH_SEED = 5381
const HASH_BASE = 36
const NAME_MAX = 40

// djb2 over the whole path, so two projects with the same folder name stay apart.
function hashOf(text: string): string {
  let hash = HASH_SEED
  for (let index = 0; index < text.length; index += 1) hash = ((hash << 5) + hash + text.charCodeAt(index)) >>> 0

  return hash.toString(HASH_BASE)
}

export function pageKey(root: string): string {
  const name = root.split(/[\\/]/).filter(Boolean).pop() ?? 'project'
  const safe = name.replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, NAME_MAX) || 'project'

  return `${safe}-${hashOf(root)}`
}

export const ledgerPath = (own: string, root: string): string => `${own}/ledger/${pageKey(root)}.json`
export const pageDataPath = (own: string, root: string): string => `${own}/p/${pageKey(root)}.js`
export const pacePath = (own: string, root: string): string => `${own}/pace/${pageKey(root)}.json`
// Outside the ledger folder, so nothing that lists the ledgers takes it for one.
export const compileLogPath = (own: string, root: string): string => `${own}/compiles/${pageKey(root)}.json`
