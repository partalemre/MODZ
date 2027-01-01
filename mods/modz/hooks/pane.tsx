// The catalog pane: every mod in the marketplace, grouped, and the lines that install what is missing (the core set
// first). The desktop calls each by its plain name; the terminal adds version, surfaces, source and options (guide.ts).
// A mod's row is words on both surfaces: they wrap and are never cut, and a drawing per row cost about 4,000
// characters a mod on the desktop (measured 2026-12-07).
import type { Market, ModInfo } from './catalog'
import { headline, healthOf } from './catalog'
import { commandsLine, copyLine, guideLine, guideOf, installsOf, starterOf } from './guide'
import type { Command, Install, ModGuide } from './guide'
import { GROUPS } from './meta'
import type { Group } from './meta'
import { catalogWords, placeLine } from './words'
import { HomeButton } from './kit/home'
import { modsTitle } from './hub'

// The resolved element table of the surface that draws the pane.
type Ui = Record<string, any>

// `commands`: the session's slash
// commands as the engine lists them. `onCopy` puts an install line on the clipboard of the surface that was pressed.
export type View = {
  market: Market
  commands: readonly Command[]
  surface: string
  onHome: () => void
  onCopy: (text: string, press: unknown) => unknown
}

function groupsOf(view: View): [Group, ModInfo[]][] {
  const mods = view.market.mods

  return GROUPS.map(group => [group, mods.filter(mod => mod.group === group)] as [Group, ModInfo[]]).filter(([, list]) => list.length > 0)
}

const guideFor = (guides: ModGuide[], mod: ModInfo): ModGuide | null => guides.find(guide => guide.mod === mod.name) ?? null

// The glyph says on/off/unknown; a problem or an off mod also gets its word, as on the desktop.
function stateOf(mod: ModInfo): { glyph: string; color?: string; word: string } {
  const words = catalogWords()
  if (!mod.isHealthy) return { glyph: '✕', color: 'error', word: words.brokenWord }
  if (mod.isEnabled === null) return { glyph: '◌', word: '' }

  return mod.isEnabled ? { glyph: '●', color: 'success', word: '' } : { glyph: '○', word: words.offWord }
}

function terminalRow(ui: Ui, mod: ModInfo, guide: ModGuide | null) {
  const { Box, Text } = ui
  const state = stateOf(mod)
  const asked = guide === null ? '' : guideLine(guide)

  return (
    <Box key={`mod-${mod.name}`} flexDirection="column">
      <Box flexDirection="row" columnGap={1}>
        <Text color={state.color} dimColor={state.color === undefined}>{state.glyph}</Text>
        <Text bold dimColor={mod.isEnabled === false}>{mod.name}</Text>
        {mod.version === null ? null : <Text dimColor>{`v${mod.version}`}</Text>}
        {state.word === '' ? null : <Text color={state.color} dimColor={state.color === undefined}>{state.word}</Text>}
        <Box flexGrow={1} />
        <Text dimColor wrap="truncate">{placeLine(mod)}</Text>
      </Box>
      <Box paddingLeft={2}>{mod.isHealthy ? <Text dimColor wrap="truncate">{mod.description}</Text> : <Text color="error" wrap="truncate">{mod.description}</Text>}</Box>
      {asked === '' ? null : <Box paddingLeft={2}><Text dimColor wrap="truncate">{asked}</Text></Box>}
    </Box>
  )
}

// The right edge says the name the mod goes by under /plugin, and first what is unusual: broken (red) or off.
function edgeOf(mod: ModInfo): { text: string; color?: string } {
  const { word, color } = stateOf(mod)
  const name = mod.title === mod.name ? '' : mod.name

  return { text: [word, name].filter(Boolean).join(' · '), color }
}

// A mod as the person knows it: what it is called, what it does, the commands it answers to. Its options are on the
// Settings page and under /plugin, and where it came from is in the README: here they buried the two lines that matter.
// The title's box shrinks (minWidth 0) so a long line wraps inside the pane instead of widening the row.
function desktopRow(ui: Ui, mod: ModInfo, guide: ModGuide | null) {
  const { Box, Text } = ui
  const edge = edgeOf(mod)
  const isOff = mod.isEnabled === false
  const isBroken = !mod.isHealthy
  const more = [guide === null ? '' : commandsLine(guide), mod.surfaces.includes('desktop') ? '' : catalogWords().onlyTerminal].filter(Boolean).join(' · ')

  return (
    <Box key={`mod-${mod.name}`} flexDirection="column" minWidth={0}>
      <Box flexDirection="row" columnGap={1}>
        <Box flexGrow={1} flexShrink={1} minWidth={0}><Text bold dimColor={isOff}>{mod.title}</Text></Box>
        {edge.text === '' ? null : <Text color={isBroken ? 'error' : undefined} dimColor={!isBroken}>{edge.text}</Text>}
      </Box>
      <Text color={isBroken ? 'error' : undefined} dimColor={!isBroken}>{mod.description}</Text>
      {more === '' ? null : <Text dimColor>{more}</Text>}
    </Box>
  )
}

// One mod (or the starter set) that is not installed: what it is, then a button that copies what to paste and the
// command in it, as text a person can select. The buttons lead so they stand in one column whatever the lines' lengths. Plain
// elements on both surfaces: a drawing's words cannot be selected.
function installRow(ui: Ui, view: View, install: Install) {
  const { Box, Button, Text } = ui

  return (
    <Box key={`${view.surface === 'desktop' ? 'mod' : 'install'}-${install.mod}`} flexDirection="column">
      <Box flexDirection="row" columnGap={1}>
        <Text bold>{view.surface === 'desktop' ? install.title : install.mod}</Text>
        {view.surface === 'desktop' ? null : <Text dimColor wrap="truncate">{install.summary}</Text>}
      </Box>
      {view.surface === 'desktop' ? <Text dimColor>{install.summary}</Text> : null}
      <Box flexDirection="row" columnGap={1} alignItems="center">
        <Button key={`copy-${install.mod}`} label={catalogWords().copy} variant="secondary" onPress={(press: unknown) => view.onCopy(copyLine(install, view.surface), press)} />
        <Text>{view.surface === 'desktop' ? install.shell : install.command}</Text>
      </Box>
    </Box>
  )
}

// The desktop keeps about the drawings' inset (draw.ts TEXT_X) around the plain lines.
const DESKTOP_INSET = { paddingX: 2 }

function installSection(ui: Ui, view: View, head: unknown) {
  const { Box, Text } = ui
  const starter = starterOf(view.market)
  const installs = [...(starter === null ? [] : [starter]), ...installsOf(view.market)]
  if (installs.length === 0) return null
  const words = catalogWords()

  return (
    <Box key="install" flexDirection="column">
      {head}
      <Box flexDirection="column" rowGap={1}>
        <Text dimColor>{view.surface === 'desktop' ? words.installAsk : words.installLine}</Text>
        {installs.map(install => installRow(ui, view, install))}
      </Box>
    </Box>
  )
}

function terminalTree(ui: Ui, view: View) {
  const { Box, Text } = ui
  const health = healthOf(view.market.mods)
  const words = catalogWords()
  const guides = guideOf(view.market, view.commands)

  return (
    <Box flexDirection="column" rowGap={1}>
      <Box flexDirection="row" columnGap={2}>
        <Text bold>{headline(view.market.mods)}</Text>
        <Box flexGrow={1} />
        {health.isBad ? <Text color="error">{health.text}</Text> : <Text dimColor>{health.text}</Text>}
      </Box>
      {installSection(ui, view, <Text bold dimColor>{`${words.install} · ${installsOf(view.market).length}`}</Text>)}
      {groupsOf(view).map(([group, list]) => (
        <Box key={`group-${group}`} flexDirection="column">
          <Text bold dimColor>{`${words.groups[group]} · ${list.length}`}</Text>
          {list.map(mod => terminalRow(ui, mod, guideFor(guides, mod)))}
        </Box>
      ))}
    </Box>
  )
}

// The installed mods by what they are for; those not installed last, unless they are most of them: then the person came
// here to install.
function desktopTree(ui: Ui, view: View) {
  const { Box, Text } = ui
  const { mods } = view.market
  const health = healthOf(mods)
  const guides = guideOf(view.market, view.commands)
  const missing = new Set(installsOf(view.market).map(install => install.mod))
  const isNew = missing.size > mods.length / 2
  const installs = installSection(ui, view, <Text bold dimColor>{catalogWords().install}</Text>)

  return (
    <Box flexDirection="column" rowGap={2} {...DESKTOP_INSET}>
      <Box flexDirection="column">
        <Text bold>{headline(mods)}</Text>
        {health.isBad ? <Text color="error">{health.text}</Text> : null}
      </Box>
      {isNew ? installs : null}
      {groupsOf(view).map(([group, all]) => {
        const list = all.filter(mod => !missing.has(mod.name))

        return list.length === 0 ? null : (
          <Box key={`group-${group}`} flexDirection="column" rowGap={1}>
            <Text bold dimColor>{catalogWords().groups[group]}</Text>
            {list.map(mod => desktopRow(ui, mod, guideFor(guides, mod)))}
          </Box>
        )
      })}
      {isNew ? null : installs}
    </Box>
  )
}

// The catalog under "‹ modz" and its name, as every page of the hub heads itself; the button swaps the panel back.
export function modzTree(ui: Ui, view: View) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column" rowGap={1}>
      {HomeButton(ui, view.onHome, modsTitle())}
      {/* One plain line under the title, as the other upkeep pages open; inset like the rows below it. */}
      <Box {...(view.surface === 'desktop' ? DESKTOP_INSET : {})}>
        <Text dimColor>{catalogWords().lead}</Text>
      </Box>
      {catalogTree(ui, view)}
    </Box>
  )
}

function catalogTree(ui: Ui, view: View) {
  const { Box, Text } = ui
  if (view.market.mods.length === 0) {
    const words = catalogWords()

    return (
      <Box flexDirection="column">
        <Text bold>{words.emptyTitle}</Text>
        <Text dimColor>{words.emptyLine}</Text>
      </Box>
    )
  }

  return view.surface === 'desktop' ? desktopTree(ui, view) : terminalTree(ui, view)
}

