// MODZ kit — whether a file's first lines look like they hold a key (file-peek.ts then shows nothing of it). Two
// kinds of line: a provider's token shape anywhere, and a `name = value` / `name: value` / `"name": "value"` whose
// name holds a key word as a whole part and whose value is not code.

// A private key block; OpenAI, Stripe, GitHub, Slack, AWS, npm and Google keys; a JWT; a bearer header; a password
// in an address (`scheme://user:pass@host`); a database client's `-p<password>`.
const TOKEN_SHAPE = new RegExp([
  '-----BEGIN ', String.raw`\bsk-[A-Za-z0-9_-]{16,}`, String.raw`\bsk_(live|test)_[A-Za-z0-9]{10,}`,
  String.raw`\bgh[pousr]_[A-Za-z0-9]{20,}`, String.raw`\bgithub_pat_[A-Za-z0-9_]{20,}`, String.raw`\bxox[abprs]-[A-Za-z0-9-]{10,}`,
  String.raw`\bAKIA[0-9A-Z]{16}\b`, String.raw`\bnpm_[A-Za-z0-9]{36}\b`, String.raw`\bAIza[0-9A-Za-z_-]{35}\b`,
  String.raw`\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}`, String.raw`\bauthorization:\s*bearer\s+\S{8,}`,
  String.raw`\b[a-z][a-z0-9+.-]*://[^\s:/@]+:[^\s/@]{3,}@`, String.raw`\b(mysql|mysqldump|psql)\b[^\n]*\s-p\S{3,}`,
].join('|'), 'i')

// Each `name: value` or `name = value` on a line, the name maybe quoted, the value quoted or bare.
const PAIR = /["']?([A-Za-z_][\w.-]*)["']?\s*[:=]\s*("[^"\n]*"|'[^'\n]*'|[^\s,;#(){}<>]+)/g
const KEY_WORDS = new Set(['key', 'token', 'secret', 'password', 'passwd', 'authorization'])
// A name about a secret but holding none: its hint, label, tooltip, placeholder.
const ABOUT = /^(hint|label|too.*|placeholder)$/
// Type names and plain words code uses as a value.
const CODE_WORDS = new Set(['string', 'number', 'boolean', 'any', 'unknown', 'null', 'undefined', 'true', 'false', 'none'])
const MIN_VALUE = 4

// The name's parts, split at `_`, `-`, `.` and a change of case: `npmAuthToken` → npm, auth, token.
const partsOf = (name: string): string[] =>
  name.split(/[_.-]+/).flatMap(part => part.split(/(?<=[a-z0-9])(?=[A-Z])/)).map(part => part.toLowerCase()).filter(Boolean)

function isKeyName(name: string): boolean {
  const parts = partsOf(name)
  const last = parts.at(-1) ?? ''
  // A bare `key` is React's and a map's; `auth` alone is not a key word, `authToken` is through its `token`.
  if (parts.length === 1 && last === 'key') return false
  return parts.some(part => KEY_WORDS.has(part)) && !ABOUT.test(last)
}

// Code, not a secret: a type name, a call or member read (`user.name`, `requireLogin`), a number under a name that
// does not end in its key word (`TOKEN_TTL_MS = 5_000`).
function isCodeValue(value: string, name: string): boolean {
  if (/^["']/.test(value)) return false
  if (CODE_WORDS.has(value.toLowerCase())) return true
  if (/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/.test(value) || /^[a-z]+[A-Z]\w*$/.test(value)) return true
  return /^[\d_.]+$/.test(value) && !KEY_WORDS.has(partsOf(name).at(-1) ?? '')
}

const isKeyPair = (name: string, value: string): boolean =>
  isKeyName(name) && value.replace(/^["']|["']$/g, '').length >= MIN_VALUE && !isCodeValue(value, name)

/** Whether the text holds a line that looks like a key. */
export const looksSecret = (text: string): boolean =>
  TOKEN_SHAPE.test(text) || [...text.matchAll(PAIR)].some(([, name = '', value = '']) => isKeyPair(name, value))
