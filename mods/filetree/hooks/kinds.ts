// What kind of file a tree row holds, and the colour of the small mark before its name. The name itself is a link
// the app draws in its accent colour (it takes no colour of ours), so the variety lives around it: folders in plain
// ink with an arrow of their own, files with a mark per kind. The kind colours keep clear of the states' (amber
// changed, green new, red deleted), which are said by a dot and a word at the row's right.
import type { Palette } from './theme'
import { mix } from './theme'

export type DeskKind = 'code' | 'test' | 'doc' | 'data' | 'image' | 'other'

// One quiet shape for every kind, the colour says which: a square, not the round dot a change is marked by.
export const KIND_MARK = '■'

const EXT_KIND: Record<string, DeskKind> = {}
const EXTS: Record<Exclude<DeskKind, 'test' | 'other'>, string> = {
  code: 'ts tsx js jsx mjs cjs mts cts py pyi rb go rs swift kt java c h cc cpp hpp cs php sh bash zsh fish css scss less html vue svelte dart lua sql',
  doc: 'md mdx txt rst pdf doc docx rtf tex',
  data: 'json jsonc json5 yaml yml toml csv tsv xml lock ini env plist cfg conf',
  image: 'png jpg jpeg gif svg webp ico heic avif bmp tiff',
}
for (const [kind, list] of Object.entries(EXTS)) for (const ext of list.split(' ')) EXT_KIND[ext] = kind as DeskKind

const TEST_NAME = /(\.|_|-)(test|spec)s?\.[^.]+$|^test_/i
const TEST_DIR = /\/(tests?|__tests__|spec)\//i

/** A file's kind by its name and where it sits: a test before its language, then its extension. */
export function deskKind(id: string): DeskKind {
  const name = id.split('/').pop() ?? id
  if (TEST_NAME.test(name) || TEST_DIR.test(id)) return 'test'
  const dot = name.lastIndexOf('.')
  return dot > 0 ? (EXT_KIND[name.slice(dot + 1).toLowerCase()] ?? 'other') : 'other'
}

// A teal between the read blue and the ok green, so data is neither code nor "new".
const TEAL_SHARE = 0.5
// The folder arrow: a warm sand, the accent's quiet cousin, so a folder is told apart before its name is read.
const SAND_SHARE = 0.45

/** The colour of a kind's mark on this palette. */
export function kindInk(kind: DeskKind, pal: Palette): string {
  const { roles } = pal
  const inks: Record<DeskKind, string> = {
    code: roles.read.fg,
    test: roles.run.fg,
    doc: pal.mid,
    data: mix(roles.read.fg, roles.ok.fg, TEAL_SHARE),
    image: roles.plan.fg,
    other: pal.lo,
  }
  return inks[kind]
}

/** The colour of a folder's arrow. */
export const folderInk = (pal: Palette): string => mix(pal.roles.warn.fg, pal.mid, SAND_SHARE)
