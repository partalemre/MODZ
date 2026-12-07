// MODZ kit — whether something a card would show (a path, a command, a file's lines, what came back, an agent step's
// target) may hold a secret: a card that does shows none of it and offers nothing to copy. By shape alone, no model:
// a secret file by its name, a line that sets or sends a credential, a token of a known service. Plain code that only
// names a key or a token (`const MAX_TOKENS = 3`, `SORT_KEY = "name"`, `password: string`) is no secret.

// Files that hold secrets by their name, as a whole path or inside a command: a name starts after `/`, a space, a quote
// or `=`, and ends at a space, a quote, `|`, `;`, `)` or the end.
const AT = String.raw`(?:^|[/\s"'=])`
const END = String.raw`(?=[\s"'|;)]|$)`
const SECRET_PATH = new RegExp(
  [
    String.raw`${AT}\.env(rc)?(\.[\w.-]+)?${END}`,
    String.raw`${AT}[^\s"']*\.(pem|p12|pfx|jks)${END}`,
    // `.key` only after a folder: code says `e.key` and `props.key` all the time.
    String.raw`(^|/)[^/\s"']+\.key${END}`,
    String.raw`${AT}id_(rsa|dsa|ecdsa|ed25519)(?!\.pub)`,
    String.raw`${AT}[^/\s"']*credentials[^/\s"']*\.(json|ya?ml|toml|ini|xml)${END}`,
    String.raw`(^|/)credentials${END}`,
    String.raw`secrets?\.(json|ya?ml|toml)${END}`,
    String.raw`${AT}service-account[^/\s"']*\.json${END}`,
    String.raw`${AT}\.(npmrc|netrc|pgpass)${END}`,
  ].join('|'),
  'i',
)
// An upper-case env name set as a shell or `.env` file sets it, with no space round `=` (code's `const STORE_KEY = 'x'`
// has them): one that holds a key, token or secret given a long value that is not a number; one that holds a password
// (PASS, PWD) given any word of four or more that is not a path (`PWD=/Users/me`); npm's `_authToken=`. With spaces round `=` (TOML, a settings file) the
// value must be quoted, 16 or more, with letters and digits and no dot: a key, not a store's name.
const SECRET_ENV = /\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*=["']?(?!\d+\b)[^\s"'`]{12,}|\b[A-Z0-9_]*(PASSWORD|PASSWD|PASS|PWD)[A-Z0-9_]*=["']?(?!\d+\b)(?![/~$])[^\s"'`]{4,}|\b[A-Z0-9_]*(KEY|TOKEN|SECRET)[A-Z0-9_]*\s+=\s+["'](?=[^"'\s]*\d)(?=[^"'\s]*[A-Za-z])[^"'\s.]{16,}["']|_authToken\s*=/
// Sent with a request: an auth or cookie header, a user and password on the command line or in a web address, a key in
// a query, a database client's `-p<password>`.
const SECRET_SENT = /authorization:|x-api-key:|cookie:|bearer\s+\S|\s(-u|--user)\s+\S+:\S+|\b[a-z][\w+.-]*:\/\/[^\s/:@]+:[^\s/@]+@|[?&](token|key|access_token|api_key|apikey|secret|password)=[^&\s]+|--(token|password|api-key|secret)\b|\b(mysql|mysqldump|mysqladmin|psql)\b[^\n]*\s-p[^\s-]\S*/i
// A known service's key by its shape: AWS, GitHub, GitLab, Google, npm, Slack, Stripe, Hugging Face, webhook signing,
// OpenAI-style, a private key, a JWT.
const SECRET_SHAPE = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgithub_pat_\w{20,}|\bgh[pousr]_\w{20,}|\bglpat-[\w-]{20,}|\bAIza[\w-]{30,}|\bnpm_\w{30,}|\bxox[abprs]-[\w-]{8,}|\b[sr]k_live_\w{8,}|\bhf_\w{20,}|\bwhsec_\w{16,}|\bsk-[\w-]{16,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/
// A secret's own name given a value, in code, YAML or a config: `password: hunter22`, `api_key="…"`, `db.password=…`.
// The name ends the word (`passwordLabel` is no secret); the value is what decides.
const SECRET_NAMED = /(?:^|[^\w.])(?:db\.)?(?:password|passwd|secret|client_secret|api_?key|access_?token|auth_?token)["']?\s*[:=]\s*["'`]?([^\s"'`,;)}\]]+)/gi
// Values that are a type, not a secret: `password: string`, `apiKey: Secret`, and anything shorter than six.
const TYPE_WORD = /^(string|number|boolean|bigint|unknown|any|null|undefined|true|false|[A-Z][A-Za-z]*(\[\])?)$/
const NAMED_LEAST = 6

const isNamed = (text: string): boolean => [...text.matchAll(SECRET_NAMED)].some(found => {
  const value = found[1] ?? ''

  return value.length >= NAMED_LEAST && !TYPE_WORD.test(value)
})

const CONTENT = [SECRET_ENV, SECRET_SENT, SECRET_SHAPE]

/** Whether lines of content (what a file holds, what a command printed) hold a secret: a file's name there is only a
 *  name (`ls -la` lists `.env`), so the file-name rule is left out. */
export const isSecretContent = (texts: readonly string[]): boolean => texts.some(text => CONTENT.some(pattern => pattern.test(text)) || isNamed(text))

/** Whether a path, a command or a step's target may hold or name a secret: every rule, the file's name too. */
export const isSecret = (texts: readonly string[]): boolean => texts.some(text => SECRET_PATH.test(text)) || isSecretContent(texts)
