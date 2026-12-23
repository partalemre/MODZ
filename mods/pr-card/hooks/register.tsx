import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderElement, Register } from 'claude-code'

import { biggestFirst, factsOf, metaOf, noteOf, shortName, stateOf, withCi } from './card-facts'
import { cardSvg } from './card-svg'
import { setLang } from './kit/lang'
import { pinned } from './kit/pin'
import { isShellTool } from './kit/shell-tool'
import { VIEW_FIELDS, isPrCall, isPrCreate, mcpRefOf, outputText, prRefOf, selectorOf, viewOf } from './parse'
import type { PrRef } from './parse'
import { words } from './words'
import type { PrEntry, PrView, SharedCi } from '../types'

const prsAtom = atom({ plugin: 'pr-card', key: 'prs' } as const, {} as Record<string, PrEntry>)
const ciRef = { plugin: 'test-badge', key: 'ci' } as const

// One `gh pr view` when a PR is first seen, and again only on a press: test-badge's CI watch is the one poller of
// a PR's checks, and the terminal card reads its answers through $.state. The desktop card needs no checks at all.

const GH_ENV = { GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1' }
const GH_TIMEOUT_MS = 20_000

const live = { asking: new Set<string>() }

const debug = ($: EngineInterface, text: string) => $.ui.log(`pr-card: ${text}`, { to: 'debug' })

async function gh($: EngineInterface, selector: string[]) {
  const argv = ['gh', 'pr', 'view', ...selector, '--json', VIEW_FIELDS]

  return $.process.run(argv, { cwd: await $.session.cwd(), env: GH_ENV, timeoutMs: GH_TIMEOUT_MS }).catch(() => null)
}

async function ask($: EngineInterface, url: string): Promise<Pick<PrEntry, 'view' | 'problem'>> {
  const run = await gh($, [url])
  if (run === null) return { view: null, problem: 'no-gh' }
  const view = run.exitCode === 0 ? viewOf(run.stdout) : null

  return { view, problem: view === null ? 'failed' : null }
}

async function refresh($: EngineInterface, url: string): Promise<void> {
  if (live.asking.has(url)) return
  live.asking.add(url)
  try {
    const got = await ask($, url)
    const now = await $.clock.now()
    await update($, prsAtom, prs => {
      const entry = prs[url]
      if (entry === undefined) return prs

      return { ...prs, [url]: { ...entry, view: got.view ?? entry.view, problem: got.problem, checkedAt: got.view === null ? entry.checkedAt : now } }
    })
  } finally {
    live.asking.delete(url)
  }
}

// The card follows the PR's latest call, so one PR worked on many times keeps one card, under the newest run.
async function track($: EngineInterface, ref: PrRef, seen: { callId: string | undefined; view: PrView | null }): Promise<void> {
  const { view } = seen
  const read = view === null ? {} : { view, problem: null, checkedAt: await $.clock.now() }
  await update($, prsAtom, prs => {
    const was = prs[ref.url] ?? { ...ref, callId: null, view: null, problem: null, checkedAt: null }

    return { ...prs, [ref.url]: { ...was, ...read, callId: seen.callId ?? was.callId } }
  })
  if (view === null) await refresh($, ref.url)
}

// A command that named its PR by number, or not at all, is answered by asking gh which PR that is.
async function located($: EngineInterface, command: string): Promise<{ ref: PrRef; view: PrView } | null> {
  const selector = selectorOf(command)
  const run = selector === null ? null : await gh($, selector)
  if (run === null || run.exitCode !== 0) return null
  const view = viewOf(run.stdout)
  const ref = prRefOf(run.stdout)

  return view === null || ref === null ? null : { ref, view }
}

async function follow($: EngineInterface, e: { tool: unknown; command?: unknown; tool_use_id?: string }, output: string): Promise<void> {
  const command = String(e.command ?? '')
  const ref = prRefOf(output) ?? prRefOf(command) ?? mcpRefOf(e)
  if (ref !== null) return track($, ref, { callId: e.tool_use_id, view: null })
  // A create that printed no link failed: the branch's other PR is not the one it meant.
  const found = isShellTool(e.tool) && !isPrCreate(command) ? await located($, command) : null
  if (found !== null) await track($, found.ref, { callId: e.tool_use_id, view: found.view })
}

// The branch's open PR, at the start and on a resume: a run that opened it earlier draws its card again.
// Quiet where the folder is no repo, the branch has no PR, or gh is missing.
async function pickUp($: EngineInterface): Promise<void> {
  const run = await gh($, [])
  if (run === null || run.exitCode !== 0) return
  const view = viewOf(run.stdout)
  const ref = prRefOf(run.stdout)
  if (view === null || ref === null || view.state !== 'open') return
  const entry: PrEntry = { ...ref, callId: null, view, problem: null, checkedAt: await $.clock.now() }
  await update($, prsAtom, prs => (prs[ref.url] === undefined ? { ...prs, [ref.url]: entry } : prs))
}

const pickUpQuietly = ($: EngineInterface): void => void pickUp($).catch(error => debug($, `could not look for the branch's PR (${String(error)})`))

async function sharedCi($: EngineInterface): Promise<SharedCi | null> {
  try {
    return (await $.state.get(ciRef)).value ?? null
  } catch {
    // test-badge is not installed, or its value is unreadable: pr-card's own read stands.
    return null
  }
}

const CARD_MAX_PX = 560
const CARD_MIN_PX = 320
const PX_PER_COLUMN = 8
const TERMINAL_FILES = 5
type Site = { surface: string; viewport?: { columns?: number } }

type Call = { tool: string; input: unknown; output?: unknown; tool_use_id?: string }
type Chooser = (entry: PrEntry) => boolean

// A card stands under the run of its PR's latest call. One picked up at the start has no call yet: a hook above may
// have changed a call's output, so its link is read back from what is drawn.
function groupPick(calls: readonly Call[]): Chooser {
  const ids = new Set(calls.map(call => call.tool_use_id).filter(Boolean))
  const urls = new Set(calls.flatMap(call => {
    const ref = isPrCall(call.tool, call.input) ? prRefOf(outputText(call.output)) : null

    return ref === null ? [] : [ref.url]
  }))

  return entry => (entry.callId === null ? urls.has(entry.url) : ids.has(entry.callId))
}

const widthOf = (site: Site): number =>
  Math.max(CARD_MIN_PX, Math.min(CARD_MAX_PX, (site.viewport?.columns ?? CARD_MAX_PX) * PX_PER_COLUMN))

// The state word alone takes its state's theme key (rule A); a draft or an unread PR stays quiet.
const STATE_KEY: Record<PrView['state'], string> = { open: 'success', merged: 'merged', closed: 'error' }
const stateInk = (view: PrView | null): { color: string } | { dimColor: true } =>
  view === null || (view.state === 'open' && view.isDraft) ? { dimColor: true } : { color: STATE_KEY[view.state] }

function terminalCard(Text: any, Box: any, entry: PrEntry, now: number): RenderElement {
  const state = stateOf(entry.view)
  const view = entry.view
  const note = noteOf(entry, now)
  const files = view === null ? [] : biggestFirst(view).slice(0, TERMINAL_FILES).map(file => shortName(file.path))

  return (
    <Box key={`t-${entry.url}`} flexDirection="column">
      <Text bold>
        <Text {...stateInk(view)}>{state.text}</Text> {entry.repo} #{entry.number}{view === null ? '' : ` · ${view.title}`}
      </Text>
      {view === null || metaOf(view, now) === '' ? null : <Text dimColor>{metaOf(view, now)}</Text>}
      {view === null || view.state !== 'open' ? null : <Text dimColor>{factsOf(view).map(fact => `${fact.label}: ${fact.value}`).join(' · ')}</Text>}
      {view === null || view.checks.failing.length === 0 ? null : <Text color="error">{words().failingLabel}: {view.checks.failing.join(' · ')}</Text>}
      {files.length === 0 || view === null ? null : <Text dimColor>{words().files(view.changedFiles)} +{view.additions} −{view.deletions}: {files.join(' · ')}</Text>}
      {note === null ? null : <Text dimColor>{note}</Text>}
    </Box>
  )
}

// On the desktop a card is drawn only once gh has answered: one of blanks would tell less than the link does.
async function entriesOf($: EngineInterface, pick: Chooser, isDesktop: boolean): Promise<PrEntry[]> {
  const prs = await read($, prsAtom)
  const ci = isDesktop ? null : await sharedCi($)
  const known = Object.values(prs).filter(pick).map(entry => withCi(entry, ci))

  return isDesktop ? known.filter(entry => entry.view !== null) : known
}

function desktopCard(ui: any, $: EngineInterface, card: { entry: PrEntry & { view: PrView }; now: number; width: number }): RenderElement {
  const { Box, Button, Svg, Text } = ui
  const { entry } = card

  const failing = entry.view.checks.failing

  return (
    <Box key={`c-${entry.url}`} flexDirection="column" gap={1}>
      <Box key={`h-${entry.url}`} flexDirection="column">
        <Svg key={`p-${entry.url}`} {...cardSvg(entry, { now: card.now, width: card.width })} />
        {/* The failing checks are named under the picture, always: a hover reveal in a chat row grew the row under a
            passing pointer and moved the chat (owner, 2026-12-07). */}
        {failing.length === 0 ? null : (
          <Box paddingTop={1}>
            <Text wrap="wrap"><Text color="error">{words().failingLabel}:</Text> {failing.join(' · ')}</Text>
          </Box>
        )}
      </Box>
      <Box flexDirection="row">
        <Button key={`r-${entry.url}`} label={words().refresh} plain dimColor onPress={() => refresh($, entry.url)} />
      </Box>
    </Box>
  )
}

async function drawn($: any, e: any, pick: Chooser, under: RenderElement): Promise<RenderElement> {
  const isDesktop = e.surface === 'desktop'
  const entries = await entriesOf($, pick, isDesktop)
  if (entries.length === 0) return under
  const ui = $.ui.resolve(e)
  const now = await $.clock.now()
  const cards = entries.map(entry => (isDesktop && entry.view !== null
    ? desktopCard(ui, $, { entry: { ...entry, view: entry.view }, now, width: widthOf(e) })
    : terminalCard(ui.Text, ui.Box, entry, now)))

  return pinned(e, <ui.Box flexDirection="column" gap={1}>{under}{cards}</ui.Box>)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    setLang(await $.env.get('MODZ_LANG'))
    pickUpQuietly($)

    return result
  })

  on('classic.SessionStart', async ($, e, next) => {
    if (e.source === 'resume') pickUpQuietly($)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    if (result.deny !== undefined || result.isError === true || !isPrCall(String(e.tool), e)) return result
    void follow($, e, `${result.text ?? ''}\n${outputText(result.result)}`).catch(error => debug($, `could not read the PR (${String(error)})`))

    return result
  }).catch(($, e, next) => next(e))

  // Beside whatever the group draws beneath this hook (the engine's fold, a skin's row), never instead of it.
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const under = await next(e)
    return drawn($, e, groupPick(e.props.calls), under)
  })

  // A run of one call may stand alone, with no group around it.
  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const under = await next(e)
    const id = e.props.tool_use_id

    return drawn($, e, entry => entry.callId !== null && entry.callId === id, under)
  })
}
