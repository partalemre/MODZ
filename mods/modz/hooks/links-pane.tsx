// The Tool connections page: one plain summary, then the servers by state, worst first. Broken ones say why and
// what to do, waiting ones where to sign in; the long working list stays folded behind a labelled button.
import type { LinkTag, Links } from '../types'
import { LINKS_PANE } from './hub'
import { isBareId, isClaudeAi, reasonOf, safeError, shownName } from './links'
import { headed } from './upkeep-pane'
import { linkWords, unbroken } from './upkeep-words'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// `links` is null until the first look; `open` names the folds the person opened.
export type LinksView = {
  links: Links | null
  open: readonly string[]
  onHome: () => void
  onCheck: () => void
  onFold: (key: string, isOpen: boolean) => void
}

export const WORKING_FOLD = 'links-working'

type Say = ReturnType<typeof linkWords>

// Each server's drawn name; a known name two connectors share gets the start of its id ("Mail (0a0a…)").
const ID_SHOWN = 4
function labelsOf(links: Links): Map<string, string> {
  const all = [...links.failed.map(one => one.name), ...links.waiting, ...links.pending, ...links.connected]
  const shown = all.map(name => [name, shownName(name, links.tags)] as const)
  const seen = new Map<string, number>()
  for (const [, name] of shown) if (name !== null) seen.set(name, (seen.get(name) ?? 0) + 1)
  const labels = new Map<string, string>()
  for (const [server, name] of shown) {
    if (name === null) continue
    labels.set(server, (seen.get(name) ?? 0) > 1 && isBareId(server) ? `${name} (${server.slice(0, ID_SHOWN)}…)` : name)
  }

  return labels
}

// Names are worked out once per drawing of a Links value.
const drawn = new WeakMap<Links, Map<string, string>>()
function nameOf(name: string, links: Links, say: Say): string {
  const labels = drawn.get(links) ?? labelsOf(links)
  drawn.set(links, labels)

  return labels.get(name) ?? say.nameless
}
const byShown = (links: Links, say: Say) => (a: string, b: string): number => nameOf(a, links, say).localeCompare(nameOf(b, links, say))

function title(ui: Ui, look: { key: string; text: string; count: number; color?: string }) {
  const { Text } = ui

  return <Text key={`${look.key}-title`} bold color={look.color}>{`${look.text} · ${look.count}`}</Text>
}

function summary(links: Links, say: Say): string {
  const counts: Array<[number, (n: number) => string]> = [
    [links.failed.length, say.failedCount],
    [links.waiting.length, say.waitingCount],
    [links.pending.length, say.pendingCount],
    [links.connected.length, say.connectedCount],
  ]
  const parts = counts.filter(([n]) => n > 0).map(([n, word]) => word(n))

  return say.summary(counts.reduce((sum, [n]) => sum + n, 0), parts)
}

function failedGroup(ui: Ui, links: Links, say: Say) {
  const { Box, Text } = ui
  if (links.failed.length === 0) return null
  // A server with no address cannot be reconnected, so it gets its own advice; any other failure the usual one.
  const reasons = links.failed.map(one => reasonOf(one.error))
  const notes = [...(reasons.some(reason => reason !== 'noUrl') ? ['other'] : []), ...(reasons.includes('noUrl') ? ['noUrl'] : [])]
  const lines = links.failed.map(one => {
    const reason = reasonOf(one.error)

    return (
      <Box key={`failed-${one.name}`} flexDirection="column">
        <Text>{`${nameOf(one.name, links, say)}: ${say.reasons[reason]}`}</Text>
        {shownName(one.name, links.tags) === null ? <Text dimColor size="footnote">{one.name}</Text> : null}
        {one.error === '' ? null : <Text dimColor size="footnote">{safeError(one.error)}</Text>}
      </Box>
    )
  })

  return (
    <Box key="failed" flexDirection="column" rowGap={1}>
      {title(ui, { key: 'failed', text: say.failed, count: links.failed.length, color: 'error' })}
      {lines}
      {notes.map(note => <Text key={`failed-note-${note}`} dimColor>{note === 'noUrl' ? say.noUrlNote : say.failedNote}</Text>)}
    </Box>
  )
}

// The waiting ones under the place each is signed in at, as one wrapping line of names per place.
function waitingGroup(ui: Ui, links: Links, say: Say) {
  const { Box, Text } = ui
  if (links.waiting.length === 0) return null
  const places = [
    { key: 'mcp', note: say.viaMcp, names: links.waiting.filter(name => !isClaudeAi(name)) },
    { key: 'claude-ai', note: say.viaClaudeAi, names: links.waiting.filter(isClaudeAi) },
  ].filter(place => place.names.length > 0)

  return (
    <Box key="waiting" flexDirection="column" rowGap={1}>
      {title(ui, { key: 'waiting', text: say.waiting, count: links.waiting.length, color: 'warning' })}
      <Text dimColor>{say.waitingNote}</Text>
      {places.map(place => (
        <Box key={`waiting-${place.key}`} flexDirection="column">
          <Text dimColor>{place.note}</Text>
          {namesOf(ui, { key: `waiting-${place.key}`, names: place.names, links, say })}
        </Box>
      ))}
    </Box>
  )
}

function pendingGroup(ui: Ui, links: Links, say: Say) {
  const { Box, Text } = ui
  if (links.pending.length === 0) return null

  return (
    <Box key="pending" flexDirection="column">
      {title(ui, { key: 'pending', text: say.pending, count: links.pending.length })}
      <Text dimColor>{say.pendingNote}</Text>
      {namesOf(ui, { key: 'pending', names: links.pending, links, say })}
    </Box>
  )
}

// A connection nothing names: its tool count and most common tool word, the id last and small.
function nameless(ui: Ui, id: string, tag: LinkTag | undefined, say: Say) {
  const { Box, Text } = ui
  const facts = [say.nameless, ...(tag?.tools ? [say.tools(tag.tools)] : []), ...(tag?.prefix ? [say.prefix(tag.prefix)] : [])]

  return (
    <Box key={`nameless-${id}`} flexDirection="column">
      <Text>{facts.join(' · ')}</Text>
      <Text dimColor size="footnote">{id}</Text>
    </Box>
  )
}

// Named ones as one wrapping line, then each nameless one on its own with its id.
function namesOf(ui: Ui, o: { key: string; names: readonly string[]; links: Links; say: Say }) {
  const { Text } = ui
  const unknown = o.names.filter(name => shownName(name, o.links.tags) === null)
  const named = o.names.filter(name => !unknown.includes(name)).sort(byShown(o.links, o.say))

  return [
    named.length === 0 ? null : <Text key={`${o.key}-names`}>{named.map(name => unbroken(nameOf(name, o.links, o.say))).join(' · ')}</Text>,
    ...unknown.map(id => nameless(ui, id, o.links.tags[id], o.say)),
  ].filter(one => one !== null)
}

// One button per state, each its own key, so a key's label never changes between draws.
function workingGroup(ui: Ui, view: LinksView, links: Links, say: Say) {
  const { Box, Button } = ui
  if (links.connected.length === 0) return null
  const isOpen = view.open.includes(WORKING_FOLD)

  return (
    <Box key="working" flexDirection="column" rowGap={1}>
      <Box flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="center">
        {title(ui, { key: 'working', text: say.connected, count: links.connected.length, color: 'success' })}
        {isOpen
          ? <Button key="links-working-hide" label={say.hideAll} plain dimColor onPress={() => view.onFold(WORKING_FOLD, false)} />
          : <Button key="links-working-show" label={say.showAll} plain dimColor onPress={() => view.onFold(WORKING_FOLD, true)} />}
      </Box>
      {isOpen ? namesOf(ui, { key: 'working', names: links.connected, links, say }) : null}
    </Box>
  )
}

function linksBody(ui: Ui, view: LinksView, links: Links) {
  const { Text } = ui
  const say = linkWords()
  const groups = [failedGroup(ui, links, say), waitingGroup(ui, links, say), pendingGroup(ui, links, say), workingGroup(ui, view, links, say)]
    .filter(one => one !== null)
  if (groups.length === 0) return [<Text key="none">{say.none}</Text>]

  return [<Text key="summary" bold>{summary(links, say)}</Text>, ...groups]
}

export function linksTree(ui: Ui, view: LinksView) {
  const { Box, Button, Text } = ui
  const say = linkWords()

  return headed(ui, (
    <Box flexDirection="column" rowGap={1}>
      <Text dimColor>{say.lead}</Text>
      {view.links === null ? [<Text key="unread">{say.unread}</Text>] : linksBody(ui, view, view.links)}
      <Box flexDirection="row">
        <Button key="links-check" label={say.check} plain dimColor onPress={view.onCheck} />
      </Box>
    </Box>
  ), { pane: LINKS_PANE, onHome: view.onHome })
}
