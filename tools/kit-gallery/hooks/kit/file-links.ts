// MODZ kit — the file links inside a `Markdown`: a link to a file inside the session is left to the app, which opens
// it in Claude's own file pane; one outside it is answered by the mod and opened by the editor rule (file-open.ts,
// never Xcode), as the app shows an empty tab for it (file-side.ts):
//
//   <Markdown key={fileLinksKey(text)} text={text} {...fileLinkProps(text, { cwd, open: path => open(path) })} />
//
// Only `file://` links outside the session are taken (`pressableLinks`); every other link keeps the app's behaviour.
import { fileSide } from './file-side'

// `](<file:///a b.swift>)`, `](file:///a.swift)`, either with a title after it (`"…"`, `'…'` or `(…)`).
const FILE_HREF = /\]\(\s*(?:<(file:\/\/[^>\n]+)>|(file:\/\/[^)\s]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g
const SCHEME = /^file:\/\/(localhost)?(?=\/)/i
// A drive path's address has one slash more than the path: `file:///C:/a.ts`.
const DRIVE_SLASH = /^\/(?=[A-Za-z]:\/)/
// The engine takes at most this many pressable links in one Markdown, each at most this long.
const MAX_LINKS = 256
const MAX_HREF = 2048

// A link as written and as a markdown reader may hand it back (spaces escaped): either may come with the press.
const spellings = (href: string): string[] => (href.includes(' ') ? [href, href.replace(/ /g, '%20')] : [href])

/** The `file://` targets a markdown text links to, as written (and escaped), each short enough to be pressable. */
export function fileHrefs(text: string): string[] {
  const hrefs = [...text.matchAll(FILE_HREF)].flatMap(match => spellings(match[1] ?? match[2] ?? ''))
  return [...new Set(hrefs)].filter(href => href !== '' && href.length <= MAX_HREF).slice(0, MAX_LINKS)
}

/** A link's file path: the `file://` (or `file://localhost`) address decoded; null for anything else. */
export function pathOfHref(href: string): string | null {
  if (!SCHEME.test(href)) return null
  try {
    const path = decodeURIComponent(href.replace(SCHEME, ''))
    return path.startsWith('/') && !path.includes('\0') ? path.replace(DRIVE_SLASH, '') : null
  } catch {
    // A malformed escape: not a link this mod wrote, so it is not opened.
    return null
  }
}

/** A key for one Markdown of file links, from what it links: two rows never share one. */
export function fileLinksKey(text: string): string {
  let hash = 0
  for (const ch of text) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0
  return `files-${(hash >>> 0).toString(36)}`
}

export type LinkAt = { cwd: string; open: (path: string) => void }

/** The props that make a Markdown's links to files outside the session the mod's to answer; none when it has none. */
export function fileLinkProps(text: string, at: LinkAt): { pressableLinks?: string[]; onLinkPress?: (link: { href: string }) => void } {
  // Filtered before the empty check: an onLinkPress with no list would take every link, the inside ones too.
  const hrefs = fileHrefs(text).filter(href => {
    const path = pathOfHref(href)
    return path !== null && fileSide(path, { cwd: at.cwd }) === 'outside'
  })
  if (hrefs.length === 0) return {}
  // Answered by path, so a press whose href comes back spelled another way still opens only a file the text links.
  const paths = new Set(hrefs.map(pathOfHref).filter(path => path !== null))
  return {
    pressableLinks: hrefs,
    onLinkPress: link => {
      const path = pathOfHref(link.href)
      if (path !== null && paths.has(path)) at.open(path)
    },
  }
}
