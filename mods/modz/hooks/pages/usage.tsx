// The Usage page, drawn by the hub from what hud-pro keeps, with hud-pro's own pure drawing (pages/index.tsx). It
// hosts the sections session-budget, cache-tax and effort-router publish; every press on it is handed to hud-pro
// through `modz.act` (hud-pro/hooks/page.ts), which does what its own pane's control does. A fold's open/shut is
// hud-pro's to keep (`open`), so the page and hud-pro's own pane agree; a Copy press is the hub's own.
import type { EngineInterface, RenderElement } from 'claude-code'

import { forecastsFrom } from '../../../hud-pro/hooks/context'
import { setLang } from '../../../hud-pro/hooks/lang'
import { pacesOf } from '../../../hud-pro/hooks/pace'
import { allowanceOf } from '../../../hud-pro/hooks/pace-section'
import { paneTree } from '../../../hud-pro/hooks/pane'
import { pastViewOf } from '../../../hud-pro/hooks/past'
import { isSection } from '../../../hud-pro/hooks/sections'
import { lang } from '../kit/lang'
import { copy } from '../own-panes'
import type { PageAct, PageSite } from './site'

// State refs live in each file that reads them: the engine follows literals, not imports.
const BEAT = { plugin: 'hud-pro', key: 'beat' } as const
const USAGE = { plugin: 'hud-pro', key: 'usage' } as const
const TURN = { plugin: 'hud-pro', key: 'turn' } as const
const LAST_TURN = { plugin: 'hud-pro', key: 'lastTurn' } as const
const HISTORY = { plugin: 'hud-pro', key: 'history' } as const
const COMPACTING = { plugin: 'hud-pro', key: 'isCompacting' } as const
const CONTEXT_TURNS = { plugin: 'hud-pro', key: 'contextTurns' } as const
const LAST_COMPACT = { plugin: 'hud-pro', key: 'lastCompact' } as const
const LIVE = { plugin: 'hud-pro', key: 'isLive' } as const
const PAST = { plugin: 'hud-pro', key: 'past' } as const
const RANGE = { plugin: 'hud-pro', key: 'pastRange' } as const
const SHARES = { plugin: 'hud-pro', key: 'shares' } as const
const FOCUS = { plugin: 'hud-pro', key: 'focus' } as const
const OPEN = { plugin: 'hud-pro', key: 'open' } as const
const BREAKDOWN = { plugin: 'hud-pro', key: 'breakdown' } as const
const BUDGET = { plugin: 'session-budget', key: 'section' } as const
const CACHE = { plugin: 'cache-tax', key: 'section' } as const
const EFFORT = { plugin: 'effort-router', key: 'section' } as const

// A row's name and value share a line while their letters fit it. A desktop column is about 9 px and a letter of the
// app's own face about 7.5, so a pane holds more letters than columns.
const PX_PER_COLUMN = 9
const PX_PER_LETTER = 7.5
const lettersIn = (site: PageSite): number => (site.surface === 'desktop' ? Math.floor((site.columns * PX_PER_COLUMN) / PX_PER_LETTER) : site.columns)

type Ui = Record<string, any>
// hud-pro's own shapes, taken from its functions: its types file would bring its view of every mod's state.
type View = Parameters<typeof paneTree>[1]
type Card = View['card']
type Breakdown = { view: Card['view']; compactAt: number | null } | null
type Range = Parameters<typeof pastViewOf>[1]['range']

const NO_TURN: NonNullable<View['turn']> = { requests: 0, input: 0, output: 0, cacheRead: 0 }
const WEEK: Range = 7

// What the page reads, all at once: under a busy hooks worker each await waits its turn, and this page redraws on the
// hub's beat. Every key is still read on every draw, so the same writes redraw it.
async function kept($: EngineInterface) {
  const [, nowMs, usage, history, turn, breakdown, turns, lastCompact, compacting, live, past, range, shares, focus, open, budget, cache, effort] = await Promise.all([
    $.state.get(BEAT), $.clock.now(), $.state.get(USAGE), $.state.get(HISTORY), $.state.get(TURN), $.state.get(BREAKDOWN), $.state.get(CONTEXT_TURNS),
    $.state.get(LAST_COMPACT), $.state.get(COMPACTING), $.state.get(LIVE), $.state.get(PAST), $.state.get(RANGE), $.state.get(SHARES), $.state.get(FOCUS),
    $.state.get(OPEN), $.state.get(BUDGET), $.state.get(CACHE), $.state.get(EFFORT),
  ])

  return {
    nowMs,
    usage: (usage.value ?? null) as View['usage'],
    history: (history.value ?? []) as View['history'],
    turn: (turn.value ?? NO_TURN) as NonNullable<View['turn']>,
    breakdown: (breakdown.value ?? null) as Breakdown,
    turns: (turns.value ?? []) as Card['turns'],
    lastCompact: (lastCompact.value ?? null) as Card['lastCompact'],
    isCompacting: compacting.value === true,
    isLive: live.value === true,
    past: (past.value ?? null) as Parameters<typeof pastViewOf>[0],
    range: (range.value ?? WEEK) as Range,
    shares: (shares.value ?? []) as Parameters<typeof allowanceOf>[0]['shares'],
    focus: (focus.value ?? null) as string | null,
    open: (Array.isArray(open.value) ? open.value : []) as string[],
    published: [budget.value, cache.value, effort.value] as unknown[],
  }
}

type Kept = Awaited<ReturnType<typeof kept>>

// The verdict on the allowance (hud-pro's own), and what the other meter mods published; a value that is not a
// section is left out.
const allowanceFrom = (k: Kept): View['allowance'] =>
  k.usage === null ? null : allowanceOf({ paces: pacesOf({ usage: k.usage, history: k.history, nowMs: k.nowMs }), shares: k.shares, nowMs: k.nowMs })

const sectionsOf = (k: Kept): View['sections']['sections'] => k.published.filter(isSection)

export async function usagePage($: EngineInterface, ui: Ui, site: PageSite, act: PageAct): Promise<RenderElement> {
  // hud-pro's words read its own language value, which only its own session.start sets: the hub's is the same setting.
  setLang(lang())
  const k = await kept($)
  const card: Card = { view: k.breakdown?.view ?? null, turns: k.turns, lastCompact: k.lastCompact, isCompacting: k.isCompacting, compact: () => act('compact') }
  const choose = (range: Range) => act('range', String(range))
  const view: View = {
    usage: k.usage,
    history: k.history,
    // The last turn is read only while this one has none, so its write redraws the page only then.
    turn: k.turn.requests > 0 ? k.turn : ((await $.state.get(LAST_TURN)).value ?? null) as View['turn'],
    columns: site.columns,
    nowMs: k.nowMs,
    card,
    isLive: k.isLive,
    forecasts: forecastsFrom({ history: k.history, turns: card.turns, usage: k.usage, compactAt: k.breakdown?.compactAt ?? null }),
    past: pastViewOf(k.past, { range: k.range, choose }),
    allowance: allowanceFrom(k),
    // A section's button is handed on as hud-pro's pane hands it on, so the mod that owns the section hears it.
    sections: {
      sections: sectionsOf(k),
      press: (section, action) => act('press', JSON.stringify([section, action])),
      folds: { columns: lettersIn(site), open: k.open, fold: id => act('fold', id), copy: (text, press) => void copy($, text, press) },
    },
    focus: k.focus,
    ...(site.surface !== 'terminal' && 'Svg' in ui ? { svg: ui.Svg } : {}),
  }

  return paneTree(ui, view) as RenderElement
}
