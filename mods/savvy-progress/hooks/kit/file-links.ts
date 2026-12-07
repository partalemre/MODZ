// MODZ kit — the file links inside a `Markdown` answered by the mod, so a press opens the file by the owner's rule
// (file-open.ts, never Xcode) instead of the app's own handler, which hands it to the system default:
//
//   <Markdown key="report" text={text} {...fileLinkProps(text, path => open(path))} />
//
// Only `file://` links are taken (`pressableLinks`); a web link keeps the surface's own behaviour.
const FILE_HREF = /\]\(<?(file:\/\/[^)>\s]+)>?\)/g
const SCHEME = 'file://'
// The engine takes at most this many pressable links in one Markdown.
const MAX_LINKS = 256

/** The `file://` targets a markdown text links to, as written. */
export const fileHrefs = (text: string): string[] => [...new Set([...text.matchAll(FILE_HREF)].map(match => match[1] ?? ''))].filter(Boolean).slice(0, MAX_LINKS)

/** A link's file path: the `file://` address decoded; null for anything else. */
export function pathOfHref(href: string): string | null {
  if (!href.startsWith(SCHEME)) return null
  try {
    const path = decodeURI(href.slice(SCHEME.length))
    return path.startsWith('/') ? path : null
  } catch {
    // A malformed escape: not a link this mod wrote, so it is not opened.
    return null
  }
}

/** The props that make a Markdown's file links the mod's to answer; none when it links no file. */
export function fileLinkProps(text: string, open: (path: string) => void): { pressableLinks?: string[]; onLinkPress?: (link: { href: string }) => void } {
  const hrefs = fileHrefs(text)
  if (hrefs.length === 0) return {}
  return {
    pressableLinks: hrefs,
    onLinkPress: link => {
      const path = hrefs.includes(link.href) ? pathOfHref(link.href) : null
      if (path !== null) open(path)
    },
  }
}
