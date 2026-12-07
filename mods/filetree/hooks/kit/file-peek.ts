// MODZ kit — what a file is, said small enough for a hover card (file-ref.tsx draws it, file-peek-read.ts reads
// it). Pure: a path and what was read in, the card's words out, in English or Turkish (lang.ts).
import { pick } from './lang'
import { fileType } from './tokens'

export type PeekState = 'text' | 'image' | 'binary' | 'secret' | 'missing' | 'folder' | 'other'

/** One file as the card shows it: what it is, its size and age, its first lines or its picture. */
export type Peek = {
  path: string
  state: PeekState
  size?: number
  mtimeMs?: number
  lines?: string[]
  pixels?: { width: number; height: number }
  // A small JPEG, base64: what the desktop card draws inside an Svg.
  thumb?: string
  // Where a symlink leads, when it is not the path itself.
  realPath?: string
}

// The caps one card keeps to: a page of 30 files stays well inside one drawing's 100000 characters.
export const PEEK = { lines: 8, cols: 72, headBytes: 4096, wholeMax: 16_384, thumbPx: 240, thumbMax: 48_000, pathCols: 48 } as const

// Names that hold keys and passwords (as secret-guard reads them), and the shell's start files, which often export
// them: never read, never shown.
const SECRET_NAME = /^(\.env(?!\.(example|sample|template|dist)$)(\..+)?|\.envrc|\.dev\.vars|\.vault-token|\.netrc|\.npmrc|\.pypirc|\.pgpass|\.git-credentials|\.credentials\.json|\.claude\.json|\.htpasswd|\.zshrc|\.zprofile|\.zshenv|\.bashrc|\.bash_profile|\.profile|terraform\.tfstate(\..+)?|id_(rsa|dsa|ecdsa|ed25519)(\..+)?|credentials(\..+)?|secrets?(\..+)?|.*\.(pem|key|p12|pfx|jks|keystore|ovpn|kdbx|asc|gpg|tfvars)|service[-_]?account.*\.json)$/i
// Folders of keys, gh's login file, and Claude's own settings files (they can hold tokens and env values).
const SECRET_DIR = /(^|\/)(\.ssh|\.gnupg|\.aws|\.docker|\.kube)\/|(^|\/)\.config\/gh\/hosts\.yml$|(^|\/)\.claude\/settings[^/]*\.json$/i
// A provider's token shape: a private key block, OpenAI and Stripe keys, GitHub, Slack, AWS, a JWT.
const TOKEN_SHAPE = /-----BEGIN |\bsk-[A-Za-z0-9_-]{16,}|\bsk_(live|test)_[A-Za-z0-9]{10,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bxox[abprs]-[A-Za-z0-9-]{10,}|\bAKIA[0-9A-Z]{16}\b|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/
// A name that holds a key word: token, secret, password, passwd, auth (not "author"), or key as part of a longer
// name (apiKey, api_key, KEY_ID); a bare `key` is React's and a map's, not a secret.
const KEY_NAME = String.raw`[\w.-]*(?:token|secret|passw(?:or)?d|auth(?!or(?:s|ed)?\b)|[a-z0-9][_.-]?key\b|\bkey[_.-]\w)[\w.-]*`
// The value: 4+ characters in quotes, or bare to the line's end (a comment may follow); a type name or a plain
// number is code, not a secret.
const CODE_WORD = 'string|number|boolean|any|unknown|null|undefined|true|false|none'
const KEY_VALUE = String.raw`(?:["'][^"'\n]{4,}["']|(?!(?:${CODE_WORD})\b)(?![\d_.]+[ \t]*$)[^\s"'#,;(){}<>]{4,}[ \t]*(?:#.*)?$)`
// `NAME=value`, `name: value`, `"name": "value"` (JSON and YAML), in any case.
const KEY_LINE = new RegExp(String.raw`["']?${KEY_NAME}["']?\s*[:=]\s*${KEY_VALUE}`, 'im')
const IMAGE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp)$/i
// Read as bytes, these are never lines a person reads: the card says what they are instead.
const KNOWN_BINARY = /\.(pdf|zip|gz|tgz|bz2|xz|7z|rar|tar|mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg|woff2?|ttf|otf|ico|icns|dmg|pkg|exe|dll|so|dylib|wasm|sqlite3?|db|jar|class|o|a|bin|psd|sketch|fig|docx?|xlsx?|pptx?|numbers|pages|flp)$/i
// Every control character but tab and newline: a drawn text admits no other.
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029]/g
const TAB = /\t/g
const TAB_SPACES = '  '
const KIB = 1024
const MIB = KIB * KIB
const DAY_MS = 86_400_000
const MONTH_DAYS = 30
const YEAR_DAYS = 365

export const isSecretPath = (path: string): boolean => SECRET_NAME.test(path.split('/').pop() ?? path) || SECRET_DIR.test(path)
export const isImagePath = (path: string): boolean => IMAGE.test(path)
export const isKnownBinary = (path: string): boolean => KNOWN_BINARY.test(path)
export const looksSecret = (text: string): boolean => TOKEN_SHAPE.test(text) || KEY_LINE.test(text)
// A NUL in the first bytes, or many replacement characters: bytes, not text.
// More than one character in this many unreadable is bytes, not text with a stray one.
const BAD_CHAR_SHARE = 50
export const looksBinary = (text: string): boolean => text.includes('\u0000') || (text.match(/\uFFFD/g)?.length ?? 0) > text.length / BAD_CHAR_SHARE

/** The first lines of a text, safe to draw: control characters gone, tabs as spaces, each cut with an ellipsis. */
export function firstLines(text: string, cap: { lines: number; cols: number } = PEEK): string[] {
  // A read cut mid-character leaves half a character at the end: the last line may be partial anyway.
  const lines = text.replace(/\r\n?/g, '\n').split('\n', cap.lines + 1).slice(0, cap.lines)
  const kept = lines.map(line => {
    const clean = line.replace(TAB, TAB_SPACES).replace(CONTROL, '').trimEnd()
    const chars = [...clean]
    return chars.length > cap.cols ? `${chars.slice(0, cap.cols - 1).join('')}…` : clean
  })
  while (kept.length > 0 && kept[kept.length - 1] === '') kept.pop()
  return kept
}

// A cut path keeps more of its end, where the file's name is.
const TAIL_SHARE = 0.6

/** A path cut in its middle so both ends show: `src/…/deep/memory.ts`. */
export function shortMiddle(path: string, max: number = PEEK.pathCols): string {
  const chars = [...path]
  if (chars.length <= max) return path
  const tail = Math.ceil((max - 1) * TAIL_SHARE)
  return `${chars.slice(0, max - 1 - tail).join('')}…${chars.slice(chars.length - tail).join('')}`
}

export function sizeText(bytes: number): string {
  const dec = pick({ en: '.', tr: ',' })
  const one = (n: number) => (n < 10 ? n.toFixed(1).replace('.', dec) : String(Math.round(n)))
  if (bytes < KIB) return `${bytes} B`
  return bytes < MIB ? `${one(bytes / KIB)} KB` : `${one(bytes / MIB)} MB`
}

export function ageText(mtimeMs: number, now: number): string {
  const days = Math.floor((now - mtimeMs) / DAY_MS)
  if (days < 1) return pick({ en: 'changed today', tr: 'bugün değişti' })
  if (days === 1) return pick({ en: 'changed yesterday', tr: 'dün değişti' })
  if (days < MONTH_DAYS * 2) return pick({ en: `changed ${days} days ago`, tr: `${days} gün önce değişti` })
  const months = Math.floor(days / MONTH_DAYS)
  if (days < YEAR_DAYS) return pick({ en: `changed ${months} months ago`, tr: `${months} ay önce değişti` })
  const years = Math.floor(days / YEAR_DAYS)
  return pick({ en: `changed ${years === 1 ? 'a year' : `${years} years`} ago`, tr: `${years} yıl önce değişti` })
}

const KIND_WORDS: Record<PeekState, { en: string; tr: string }> = {
  text: { en: 'text', tr: 'metin' },
  image: { en: 'picture', tr: 'resim' },
  binary: { en: 'file', tr: 'dosya' },
  secret: { en: 'file', tr: 'dosya' },
  missing: { en: 'file', tr: 'dosya' },
  folder: { en: 'folder', tr: 'klasör' },
  other: { en: 'file', tr: 'dosya' },
}

/** The card's words: its path, one line of facts, and a note where no lines are shown. */
export type PeekCard = { path: string; facts: string; note: string | null; lines: string[] }

export function peekCard(peek: Peek, now: number): PeekCard {
  const label = fileType(peek.path).label
  const kind = peek.state === 'folder' ? pick(KIND_WORDS.folder) : `${label} ${pick(KIND_WORDS[peek.state])}`
  const pixels = peek.pixels ? `${peek.pixels.width}×${peek.pixels.height}` : ''
  const facts = [kind, pixels, peek.size === undefined || peek.state === 'folder' ? '' : sizeText(peek.size), peek.mtimeMs === undefined ? '' : ageText(peek.mtimeMs, now)]
  return { path: shortMiddle(peek.path), facts: peek.state === 'missing' ? '' : facts.filter(Boolean).join(' · '), note: noteOf(peek), lines: peek.state === 'text' ? (peek.lines ?? []) : [] }
}

function noteOf(peek: Peek): string | null {
  if (peek.state === 'missing') return pick({ en: 'This file is no longer there.', tr: 'Bu dosya artık yok.' })
  if (peek.state === 'secret') return pick({ en: 'May hold secrets, no preview.', tr: 'Gizli olabilir, önizleme yok.' })
  if (peek.state === 'binary') return pick({ en: 'Not text: press to open it.', tr: 'Metin değil: açmak için bas.' })
  if (peek.state === 'text' && (peek.lines ?? []).length === 0) return pick({ en: 'Empty.', tr: 'Boş.' })
  return null
}

// MODZ_PREVIEW=off draws every file name without its hover card: the way out if a surface refuses the card.
export const isPreviewOff = (value: unknown): boolean => typeof value === 'string' && /^(off|0|no|false)$/i.test(value.trim())
