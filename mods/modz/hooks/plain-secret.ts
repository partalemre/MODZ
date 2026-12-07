// Whether something a detail card would show (a path, a command, a file's lines, what came back) may hold a secret:
// a card that does shows none of it and offers nothing to copy. By shape alone, no model call: a secret file by its
// name, a line that sets or sends a key, a token of a known service, credentials in a web address.

// Files that hold secrets by their name.
const SECRET_PATH = /(^|\/)\.env(rc)?(\.|$)|\.(pem|key|p12|pfx|jks)$|(^|\/)id_(rsa|dsa|ecdsa|ed25519)|credentials|secrets?\.(json|ya?ml|toml)$|(^|\/)service-account[^/]*\.json$|(^|\/)\.(npmrc|netrc|pgpass)$/i
// An env-style NAME_WITH_KEY=…, or npm's `_authToken=`.
const SECRET_ENV = /\b[A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD|PASSWD)[A-Z0-9_]*\s*=|_authToken\s*=/
// A secret's own name given a value: quoted in code, or bare in YAML or a config (`password: hunter2`). Plain code that
// only mentions a key or a token (`key="plain-0"`, `const tokens = 3`, `author: 'x'`) is no secret.
const SECRET_QUOTED = /\b\w*(api_?key|access_?token|auth_?token|secret|password|passwd)\w*\s*[=:]\s*['"`][^'"`\s]{6,}/i
const SECRET_YAML = /(^|[\s"'{,])["']?(password|passwd|secret|client_secret|api_?key|access_?token|auth_?token)["']?\s*:\s*[^\s'"`{[]/im
// Sent with a request: an auth header, a user and password on the command line or in a web address, a key in a query.
const SECRET_SENT = /authorization:|x-api-key:|bearer\s+\S|\s(-u|--user)\s+\S+:\S+|\b[a-z][\w+.-]*:\/\/[^\s/:@]+:[^\s/@]+@|[?&](token|key|access_token|api_key|apikey|secret|password)=[^&\s]+|--(token|password|api-key|secret)\b/i
// A known service's key by its shape: AWS, GitHub, GitLab, Google, npm, Slack, OpenAI-style, a private key, a JWT.
const SECRET_SHAPE = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bgithub_pat_\w{20,}|\bgh[pousr]_\w{20,}|\bglpat-[\w-]{20,}|\bAIza[\w-]{30,}|\bnpm_\w{30,}|\bxox[abprs]-[\w-]{8,}|\bsk-[\w-]{16,}|\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/
const PATTERNS = [SECRET_PATH, SECRET_ENV, SECRET_QUOTED, SECRET_YAML, SECRET_SENT, SECRET_SHAPE]

export const isSecret = (texts: readonly string[]): boolean => texts.some(text => PATTERNS.some(pattern => pattern.test(text)))
