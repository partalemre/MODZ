import type { Kind } from './skin'
import { toolIcon } from './icons'
import type { Call, Look, Meta, SvgElement, Ui } from './look'
import { formatMs } from './format'
import { fileLinkProps, fileLinksKey } from './kit/file-links'
import { doneOf, plainCall, purposeOf } from './kit/plain'
import { lang } from './lang'
import { groupKindOf, mcpServer, toolLabel } from './tools'
import { say } from './words'

// The worst thing that happened to any of the calls, else how far along they are.
function status({ skin, icons }: Look, calls: readonly Call[]) {
  if (calls.some(call => call.isInterrupted)) {
    return { glyph: icons.interrupted, color: skin.palette.warn }
  }

  if (calls.some(call => call.isErrored)) {
    return { glyph: icons.err, color: skin.palette.err }
  }

  if (calls.some(call => call.isRunning)) {
    return { glyph: icons.running, color: skin.palette.muted }
  }

  return { glyph: icons.ok, color: skin.palette.ok }
}

// The connector above a node, which ties a turn's calls into one line down the left.
function railLine(look: Look) {
  const { Text } = look.ui

  return <Text color={look.skin.palette.user}>{look.icons.rail}</Text>
}

function node(look: Look, calls: readonly Call[]) {
  const { Text } = look.ui
  const { glyph, color } = status(look, calls)
  const branch = look.prefs.rail && look.surface === 'terminal' ? look.icons.branch : ''

  return (
    <Text color={color}>
      {`${glyph}`}
      <Text color={look.skin.palette.muted}>{`${branch} `}</Text>
    </Text>
  )
}

function metaSpans(look: Look, meta: Meta) {
  const { Text } = look.ui
  const { palette } = look.skin
  const spans = []

  if (meta.added !== undefined && meta.removed !== undefined && meta.added + meta.removed > 0) {
    spans.push(<Text color={palette.ok}>{`+${meta.added}`}</Text>)
    spans.push(<Text color={palette.err}>{` −${meta.removed}`}</Text>)
  }

  if (meta.ms !== undefined) {
    spans.push(<Text color={palette.muted}>{`${spans.length > 0 ? '  ' : ''}${formatMs(meta.ms)}`}</Text>)
  }

  return spans
}

// A line with its facts flush right on the terminal and trailing it on the desktop,
// which lays a row out its own way.
function withMeta(look: Look, main: ReturnType<Ui['Text']>, meta: Meta) {
  const { Box, Text } = look.ui
  const spans = metaSpans(look, meta)

  if (spans.length === 0) {
    return main
  }

  // The desktop row leads with a sentence, which wraps rather than lose its end (DESIGN §10.5).
  if (look.surface !== 'terminal') {
    return (
      <Text wrap="wrap">
        {main}
        {'   '}
        {spans}
      </Text>
    )
  }

  return (
    <Box flexDirection="row">
      <Box flexGrow={1} flexShrink={1}>
        {main}
      </Box>
      <Box flexShrink={0} paddingLeft={2}>
        <Text>{spans}</Text>
      </Box>
    </Box>
  )
}

function stack(look: Look, line: ReturnType<Ui['Text']>) {
  const { Box } = look.ui

  // Box-drawing rails need a monospace font, which only the terminal draws mod text in.
  return look.prefs.rail && look.surface === 'terminal' ? (
    <Box flexDirection="column">
      {railLine(look)}
      {line}
    </Box>
  ) : (
    line
  )
}

type IconLine = { Svg: SvgElement; kind: Kind; calls: readonly Call[]; line: ReturnType<Ui['Text']> }

// On a surface with vector icons, the icon leads the row in place of the status glyph.
function iconRow(look: Look, { Svg, kind, calls, line }: IconLine) {
  const { Box } = look.ui
  const { color } = status(look, calls)
  const source = toolIcon(kind, color, calls.some(call => call.isRunning))

  return (
    // The sentence wraps: its box may shrink (else the desktop clips the row at the panel's edge, DESIGN §10.5), and
    // the icon stays by its first line.
    <Box flexDirection="row" columnGap={1} alignItems="flex-start">
      <Svg source={source} alt={kind} width={16} height={16} />
      <Box flexShrink={1} minWidth={0}>
        {line}
      </Box>
    </Box>
  )
}

// The desktop row has no status glyph, so a failure or a stop is said in a word, not by colour alone.
function outcomeWord(look: Look, call: Call) {
  const { Text } = look.ui
  if (call.isInterrupted) return <Text color={look.skin.palette.warn}>{`  · ${say().stopped}`}</Text>
  if (call.isErrored) return <Text color={look.skin.palette.err}>{`  · ${say().failed}`}</Text>

  return null
}

// `linked`: the call's sentence as markdown with its files as links, taken from the line beneath (beneath.tsx).
export type ToolLine = { call: Call; kind: Kind; target: string; meta: Meta; linked?: string | null }

// The tool's own name and target stand behind the sentence for whoever wants them, cut short: a command can run
// to many lines, and the sentence already says what it does.
const DETAIL_MAX = 60

/** What the call does, in words anyone follows: the agent's own description, else the kit's plain sentence, said
 * as done once the call has ended well ("okuyor ✓" read as a contradiction to the owner). */
export function leadOf(call: Call): string {
  const why = purposeOf(call.input)
  if (why !== '') return why
  const sentence = plainCall(call.tool, call.input, lang())

  return call.isRunning || call.isErrored || call.isInterrupted ? sentence : doneOf(sentence, lang())
}

function detailOf(call: Call, target: string): string {
  const detail = target === '' ? toolLabel(call.tool) : `${toolLabel(call.tool)} · ${target}`

  return detail.length > DETAIL_MAX ? `${detail.slice(0, DETAIL_MAX - 1)}…` : detail
}

// The sentence with its files as links: the desktop opens a file only from markdown, which no Text may hold, so the
// sentence takes a line of its own and the tool, its target and the facts stand quiet under it.
function linkedLine(look: Look, { call, target, meta, linked }: ToolLine & { linked: string }) {
  const { Box, Markdown, Text } = look.ui
  const outcome = outcomeWord(look, call)
  const rest = (
    <Text wrap="wrap">
      {outcome}
      <Text color={look.skin.palette.muted}>{`${outcome === null ? '' : '   '}${detailOf(call, target)}`}</Text>
    </Text>
  )

  return (
    <Box flexDirection="column">
      <Markdown key={fileLinksKey(linked)} text={`**${linked}**`} {...(look.open && look.cwd !== undefined ? fileLinkProps(`**${linked}**`, { cwd: look.cwd, open: look.open }) : {})} />
      {withMeta(look, rest, meta)}
    </Box>
  )
}

export function toolRow(look: Look, tool: ToolLine) {
  const { call, kind, target, meta } = tool
  const { Text } = look.ui
  const { palette } = look.skin

  if (look.svg !== undefined && typeof tool.linked === 'string') {
    return iconRow(look, { Svg: look.svg, kind, calls: [call], line: linkedLine(look, { ...tool, linked: tool.linked }) })
  }

  if (look.svg !== undefined) {
    const line = (
      <Text wrap="wrap">
        <Text color={palette.fg} bold>
          {leadOf(call)}
        </Text>
        {outcomeWord(look, call)}
        <Text color={palette.muted}>{`   ${detailOf(call, target)}`}</Text>
      </Text>
    )

    return iconRow(look, { Svg: look.svg, kind, calls: [call], line: withMeta(look, line, meta) })
  }

  const main = (
    <Text wrap="truncate-end">
      {node(look, [call])}
      <Text color={palette[kind]}>{toolLabel(call.tool)}</Text>
      <Text color={call.isErrored ? palette.err : palette.muted}>{`  ${target}`}</Text>
    </Text>
  )

  return stack(look, withMeta(look, main, meta))
}

// A run of reads and searches on one node: `●─ Read 3 · Search 2`. Terminal only: the desktop keeps its own fold line.
export function groupRow(look: Look, calls: readonly Call[]) {
  const { Text } = look.ui
  const { palette } = look.skin
  // Keyed by label so calls to two MCP servers stay two parts, each named.
  const counts = new Map<string, { kind: Kind; count: number }>()

  for (const call of calls) {
    const kind = groupKindOf(call.tool)
    const label = kind === 'mcp' ? `${say().kinds.mcp} ${mcpServer(call.tool)}` : say().kinds[kind]
    const seen = counts.get(label)
    counts.set(label, { kind, count: (seen?.count ?? 0) + 1 })
  }

  const parts = [...counts].flatMap(([label, { kind, count }], i) => [
    ...(i === 0 ? [] : [<Text color={palette.muted}>{' · '}</Text>]),
    <Text color={palette[kind]}>{label}</Text>,
    <Text color={palette.muted}>{` ${count}`}</Text>,
  ])

  return stack(
    look,
    <Text wrap="truncate-end">
      {node(look, calls)}
      {parts}
    </Text>,
  )
}
