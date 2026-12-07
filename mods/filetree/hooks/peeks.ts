// The hover cards' previews (kit/file-peek-read.ts) for the files the desktop page lists, kept in state so this
// mod's own pane and the MODZ hub's Files page draw them alike without reading anything themselves. Read in the
// background a moment after the tree or the turn changes; written only when a card has something new.
import type { Host } from './host'
import { peekPaths } from './desk-items'
import { cachedPeeks, peekCache, type PeekIo, warmPeeks } from './kit/file-peek-read'
import { osName } from './platform'

const cache = peekCache()
// A burst of changes (a turn's reads, a git refresh) is read once, after it settles.
const SETTLE_MS = 250
// `saved`: the cards last written, so other files shown again (a folder opened twice) are saved though none changed.
const pending = { isQueued: false, hasDir: false, saved: '' }

async function ioOf(h: Host): Promise<PeekIo> {
  const tmp = ((await h.tmpdir()) ?? '').replace(/\/+$/, '')
  return {
    os: await osName(h),
    stat: path => h.stat(path, { resolve: true }),
    read: async path => String(await h.read(path)),
    readBytes: path => h.readBytes(path),
    run: argv => h.run(argv, { timeoutMs: 5_000 }),
    ...(tmp ? { thumbDir: `${tmp}/modz-thumbs` } : {}),
  }
}

async function warm(h: Host): Promise<void> {
  const [t, turn, now] = await Promise.all([h.tree(), h.turn(), h.now()])
  if (!t.root) return
  const paths = peekPaths(t, turn)
  const io = await ioOf(h)
  if (io.thumbDir && !pending.hasDir) pending.hasDir = (await h.run(['mkdir', '-p', '--', io.thumbDir], { timeoutMs: 2_000 }).catch(() => null))?.exitCode === 0
  if (!pending.hasDir) delete io.thumbDir
  await warmPeeks(cache, io, { paths, now })
  const cards = cachedPeeks(cache, paths)
  const said = JSON.stringify(cards)
  if (said === pending.saved) return
  pending.saved = said
  await h.setPeeks(cards)
}

/** Asks for the cards to be read again soon; many asks in a burst read once. */
export function wantPeeks(h: Host): void {
  if (pending.isQueued) return
  pending.isQueued = true
  h.after(SETTLE_MS, () => {
    pending.isQueued = false
    // A failed read leaves the cards as they were; the next change asks again.
    void warm(h).catch(() => (pending.saved = ''))
  })
}
