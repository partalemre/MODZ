// The hover cards' previews (kit/file-glue.ts) for the files the desktop page lists, kept in state so this mod's
// own pane and the MODZ hub's Files page draw them alike without reading anything themselves. Read in the
// background a moment after the tree or the turn changes; written only when what the page shows changed. A row
// the pointer rests on is read apart (`hoverPeek`) and saved nowhere: its card goes back to that row's Client alone.
import type { Host } from './host'
import { peekPaths } from './desk-items'
import { fileGlue, type GlueIo } from './kit/file-glue'
import type { Peek } from './kit/file-peek'
import { words } from './words'

const glue = fileGlue()

function ioOf(h: Host): GlueIo {
  return {
    run: (argv, init) => h.run(argv, init),
    stat: path => h.stat(path, { resolve: true }),
    read: async path => String(await h.read(path)),
    readBytes: path => h.readBytes(path),
    env: { os: () => h.osEnv(), home: () => h.homeEnv(), tmp: () => h.tmpdir(), openWith: () => h.openWithEnv() },
    after: (ms, fn) => void h.after(ms, fn),
    save: peeks => h.setPeeks(peeks),
    say: text => h.toast(text),
    words: { gone: path => words().fileGone(path), failed: path => words().notOpened(path) },
  }
}

/** Asks for the cards of what the page lists to be read soon. */
export async function wantPeeks(h: Host): Promise<void> {
  const [t, turn, now] = await Promise.all([h.tree(), h.turn(), h.now()])
  if (t.root) glue.want(ioOf(h), peekPaths(t, turn), now)
}

/** The card of a row the pointer rests on, read now and saved nowhere: a hover writes no state a page reads. */
export async function hoverPeek(h: Host, path: string): Promise<Peek | undefined> {
  return glue.peekOne(ioOf(h), path, await h.now())
}

/** The editor the rule picks for text, once learned: the cards' foot names it. */
export const peekEditor = (): string | undefined => glue.editor()
