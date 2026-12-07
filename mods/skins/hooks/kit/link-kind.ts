// MODZ kit — what a link leads to, and the theme key its words take (DESIGN.md §2, "Bağlantı renkleri"). The same
// kind is always the same colour, so a colour means something: a file, a change to review, code, a page, Claude
// itself, or a link to be wary of. Theme keys, never hex (rule A): the app's own theme gives each one its shade on
// dark and on light, so the hook never needs to know the scheme.
export type LinkKind = 'file' | 'change' | 'code' | 'web' | 'claude' | 'risky'

export const LINK_INK: Readonly<Record<LinkKind, string>> = {
  file: 'claude',
  change: 'permission',
  code: 'suggestion',
  web: 'success',
  claude: 'merged',
  risky: 'error',
}

const CODE_HOSTS = new Set(['github.com', 'gist.github.com', 'gitlab.com', 'bitbucket.org', 'codeberg.org'])
// A pull request, merge request or issue on one of the code hosts.
const CHANGE_PATH = /^\/[^/]+\/[^/]+(?:\/-)?\/(?:pull|pulls|issues|merge_requests|pull-requests)\/\d+/
const CLAUDE_HOSTS = new Set(['claude.ai', 'claude.com'])
const CLAUDE_PATH = /^\/(?:chat|code|project|artifact|share)s?\//
// Plain http is only safe on this machine: a dev server.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const SCHEME = /^([a-z][a-z0-9+.-]*):/i

function webKind(url: URL): LinkKind {
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (CLAUDE_HOSTS.has(host) && CLAUDE_PATH.test(url.pathname)) return 'claude'
  if (CODE_HOSTS.has(host)) return CHANGE_PATH.test(url.pathname) ? 'change' : 'code'
  if (url.protocol === 'http:' && !LOCAL_HOSTS.has(host)) return 'risky'

  return 'web'
}

/** The kind of place `href` leads to, as written in a reply: a path with no scheme is a file. */
export function linkKind(href: string): LinkKind {
  const scheme = SCHEME.exec(href)?.[1]?.toLowerCase()
  // A Windows drive (`C:\…`) reads as a one-letter scheme.
  if (scheme === undefined || scheme.length === 1) return href.trim() === '' ? 'risky' : 'file'
  if (scheme === 'file') return 'file'
  if (scheme === 'claude') return 'claude'
  if (scheme === 'mailto') return 'web'
  if (scheme !== 'http' && scheme !== 'https') return 'risky'
  try {
    return webKind(new URL(href))
  } catch {
    // A web address that does not parse is broken.
    return 'risky'
  }
}
