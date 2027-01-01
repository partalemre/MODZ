import { standalone } from './card'
import type { CardSpec } from './card'
import { H, W } from './film-parts'
import { openCommand } from './kit/file-open'
import { windowsImage } from './share-windows'
import { summaryPic } from './story'
import { panelWords } from './story-words'
import { personaName } from './words'
import type { Shared } from '../types'

// Sharing: one press puts the image on the clipboard, ready to paste anywhere; a second opens a post with the words
// filled in. Nothing is uploaded: the person sends it from their own browser, and masked names stay masked.

const SCALE = 2
const TIMEOUT_MS = 30_000
// The post's address; the words themselves say nothing of projects.
const REPO = 'https://github.com/partalemre/MODZ'
const POST_URL = 'https://x.com/intent/post'

// The session's hands, handed in: the engine follows `$` only within one file.
export type ShareIo = {
  home: () => Promise<unknown>
  isWindows: () => Promise<boolean>
  write: (path: string, text: string) => Promise<void>
  run: (argv: string[], timeoutMs: number, env?: Record<string, string>) => Promise<{ exitCode: number }>
}

const why = (error: unknown): string => (error instanceof Error ? error.message : String(error))

type Image = { path: string; isCopied: boolean }

// PNG through macOS's own `sips`, clipboard through its `osascript`; where either is missing the file's path is what
// the person gets, the SVG when there is no PNG.
async function macImage(io: ShareIo, stem: string): Promise<Image> {
  const made = await io.run(['sips', '-s', 'format', 'png', '-z', String(H * SCALE), String(W * SCALE), `${stem}.svg`, '--out', `${stem}.png`], TIMEOUT_MS).catch(() => null)
  if (made?.exitCode !== 0) return { path: `${stem}.svg`, isCopied: false }
  const script = `set the clipboard to (read (POSIX file ${JSON.stringify(`${stem}.png`)}) as «class PNGf»)`
  const ran = await io.run(['osascript', '-e', script], TIMEOUT_MS).catch(() => null)

  return { path: `${stem}.png`, isCopied: ran?.exitCode === 0 }
}

async function winImage(io: ShareIo, stem: string): Promise<Image> {
  const done = await windowsImage(io.run, { svg: `${stem}.svg`, png: `${stem}.png`, width: W, height: H, scale: SCALE })

  return { path: `${stem}.${done === 'none' ? 'svg' : 'png'}`, isCopied: done === 'copied' }
}

async function savedImage(io: ShareIo, spec: CardSpec): Promise<Image> {
  const home = await io.home()
  if (typeof home !== 'string' || home === '') throw new Error('HOME is not set')
  const isWindows = await io.isWindows()
  const name = `wrapped-${spec.wrapped.year}`
  // The path is shown to the person, so it is written as their system writes it.
  const stem = isWindows ? `${home.replace(/\//g, '\\')}\\Downloads\\${name}` : `${home}/Downloads/${name}`
  await io.write(`${stem}.svg`, standalone(summaryPic(spec)))

  return isWindows ? winImage(io, stem) : macImage(io, stem)
}

export function postUrl(spec: CardSpec): string {
  const w = spec.wrapped
  const text = panelWords().post(w.year, personaName(w.persona), w.prompts, w.activeDays, w.agentRuns)

  return `${POST_URL}?text=${encodeURIComponent(text)}&url=${encodeURIComponent(REPO)}`
}

export async function copyImage(io: ShareIo, spec: CardSpec): Promise<Shared> {
  try {
    const { path, isCopied } = await savedImage(io, spec)

    return { kind: isCopied ? 'copied' : 'copyFailed', path }
  } catch (error) {
    return { kind: 'failed', reason: why(error) }
  }
}

export async function shareOnX(io: ShareIo, spec: CardSpec): Promise<Shared> {
  const copied = await copyImage(io, spec)
  if (copied.kind === 'failed') return copied
  const isWindows = await io.isWindows()
  const open = openCommand(isWindows ? 'win32' : 'darwin', postUrl(spec))
  const ran = await io.run(open.argv, open.init.timeoutMs, open.init.env).catch(() => null)

  // "Posted" tells the person to paste the image: only true when it really is on the clipboard.
  return ran?.exitCode === 0 && copied.kind === 'copied' ? { kind: 'posted', path: copied.path, pasteKey: isWindows ? 'Ctrl+V' : 'Cmd+V' } : copied
}

export function sharedLine(shared: Shared): string {
  const t = panelWords()
  if (shared.kind === 'failed') return shared.reason
  if (shared.kind === 'making') return t.makingImage
  if (shared.kind === 'copied') return t.copiedImage(shared.path)

  return shared.kind === 'posted' ? t.sharedX(shared.pasteKey) : t.copyFailed(shared.path)
}
