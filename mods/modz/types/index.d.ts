// What a mod reports to the MODZ hub, and what the hub asks a mod to open (DESIGN.md §9).
export type HubTone = 'idle' | 'live' | 'ok' | 'warn' | 'bad'

export type HubSection = 'work' | 'safety' | 'meter' | 'upkeep'

// One line of what a mod has running, drawn under its row in the hub's "Now" area: `label` says what runs (an
// agent's task, the plan's current step), `since` when it began in ms (the hub draws the elapsed time itself, so a
// running clock costs the mod no write), `value` a short measured fact ("$0.12").
export type HubLine = { label: string; since?: number; value?: string }

// What a mod has running now: a few lines, and how many more there are than the lines say ("+2 more").
export type HubLive = { lines: HubLine[]; more?: number }

// One allowance as the hub draws it, like a phone's battery: what it is, and how much of it is left (0 to 100).
export type HubMeter = { label: string; left: number; tone: 'idle' | 'warn' | 'bad' }

// What the person can set going with one press beside the mod's row: the button's word, and either the `text` sent to
// Claude or the `act` handed back to the mod (`modz.act`, as from its page); `note` says in a line why it is worth it.
// `isBusy`: it is under way, and the label stands as plain words.
export type HubAsk = { label: string; text?: string; act?: string; note?: string; isBusy?: true }

// How far a plan has got, in steps: the hub draws it as a bar under its first sentence.
export type HubProgress = { done: number; total: number }

// One mod's line on the hub, written by that mod under `{ plugin: '<mod>', key: 'hub' }`. A mod the hub
// does not know names its own row with the optional fields; for a known mod the hub's own words win.
// `live` puts the mod's running work on the hub itself; left out, the row is its one line as before.
export type HubCard = {
  pane: string
  detail: string
  tone: HubTone
  at: number
  title?: string
  hint?: string
  icon?: string
  section?: HubSection
  badge?: string
  live?: HubLive
  progress?: HubProgress
  meters?: HubMeter[]
  ask?: HubAsk
  // The mod has no pane: what it holds is answered on its own card above the prompt. Its row is drawn only while
  // `detail` says something, and a press says where to answer instead of asking for a pane.
  isBandOnly?: true
}

// A press on a page the hub draws (hooks/pages/site.ts): the page's mod hears it and acts.
export type ModzAct = { page: string; action: string; arg?: string; at: number }

// Written when a hub row is pressed; the mod that owns `pane` opens its own pane.
export type ModzOpen = { pane: string; at: number }

// The pane in the one panel (kit/stage.ts): written by the hub under `{ plugin: 'modz', key: 'stage' }`, and by a
// mod under its own `{ plugin: '<mod>', key: 'shown' }` once its pane is open; every other pane then closes.
export type ModzStage = { pane: string; at: number }

// Written by a mod under `{ plugin: '<mod>', key: 'home' }` when its pane's "MODZ" button is pressed: the hub
// comes forward (and opens again if it was closed). With `pane` the hub opens that mod's pane in its panel
// instead, as a press on its own row would: a mod's way to another mod's pane.
export type ModzHome = { at: number; pane?: string }

// The person's arrangement of the hub, kept across sessions: rows moved (`order`, by pane) and rows hidden.
export type HubLayout = { hidden: string[]; order: string[] }

// The session's connections to outside tools (MCP servers), each named once by its state. `failed` and `pending`
// are known only after the Connections pane asked the engine (hooks/upkeep.tsx). `tags` holds what is known of a
// server named by a bare id (a claude.ai connector): its human name (null: unknown), tool count and tool prefix.
export type LinkTag = { name: string | null; tools: number; prefix: string }
export type Links = {
  connected: string[]
  waiting: string[]
  failed: Array<{ name: string; error: string }>
  pending: string[]
  tags: Record<string, LinkTag>
}

// One plugin or skill nobody used in a month: how many skills it lists, what the listing costs each conversation,
// when it was last used (null: never) and, for a plugin the settings switch, the line that turns it off.
export type Weight = { name: string; kind: 'plugin' | 'skill'; skills: number; tokens: number; lastUsedAt: number | null; disable: string | null }

// The Updates row: `isInstalled` false is a copy loaded in place (a checkout), always current; `isAuto`, Claude Code
// updates the marketplace by itself; `hasNew`, GitHub has a newer commit than the installed one; `mods`, the
// plugins installed from it.
export type Updates = { isInstalled: boolean; isAuto: boolean; hasNew: boolean; mods: string[]; market: string }
export type Weights = { items: Weight[]; tokens: number }

declare module 'claude-code' {
  interface PluginState {
    // `peek`: whether a chat row's detail card is open, by the call's id ('kept': open and left open while another
    // opens).
    // `isOn` is true while the hub runs: a mod's pane then draws its "← MODZ" button (kit/home.tsx). `unanswered`
    // names the pane of a row whose mod did not put it up when asked.
    modz: {
      open: ModzOpen
      stage: ModzStage
      cards: Record<string, HubCard>
      layout: HubLayout
      isEditing: boolean
      isUpkeepOpen: boolean
      // Whether the first-time card on the hub is still to be read (hooks/lead-desk.tsx).
      isIntroDue: boolean
      isOn: boolean
      unanswered: string | null
      beat: number
      // What came of the person's last request (hooks/recent.ts).
      recent: { ask: string; askedAt: number; endedAt: number; end: 'answer' | 'stopped' | 'failed'; files: string[]; more: number } | null
      drawn: readonly string[]
      act: ModzAct
      links: Links | null
      weights: Weights | null
      updates: Updates | null
      upkeepFolds: string[]
      // The file cards the hub's pages show (hooks/pages/file-refs.ts), by path.
      peeks: Record<string, { path: string; state: 'text' | 'image' | 'binary' | 'secret' | 'missing' | 'folder' | 'other'; size?: number; mtimeMs?: number; lines?: string[]; pixels?: { width: number; height: number }; thumb?: string; realPath?: string }>
      peek: StateFamily<'' | 'open' | 'kept'>
    }
    // Each listed mod's own hub line (hooks/hub.ts BASES), which the hub listens for and keeps.
    // The agents page the hub draws itself (hooks/pages/agents.tsx) reads what savvy-progress keeps; the village
    // (hooks/village.ts) reads `self` too, and `sky`, the sky the backdrop drew.
    'savvy-progress': { hub: HubCard; home: ModzHome; shown: ModzStage; self: unknown; agents: unknown; flow: unknown; job: unknown; tasks: unknown; panel: unknown; limit: unknown; types: unknown; crab: unknown; chats: unknown; crewGone: unknown; outsidePane: unknown; outsideClaims: unknown; village: unknown; sky: unknown }
    // The Files page the hub draws itself (hooks/pages/files.tsx) reads what filetree keeps.
    filetree: { hub: HubCard; home: ModzHome; shown: ModzStage; tree: unknown; theme: unknown; activity: unknown; turn: unknown; reads: unknown; look: unknown; feel: unknown; peeks: unknown }
    // The plan page the hub draws itself (hooks/pages.tsx) reads what plan-steps keeps.
    'plan-steps': { hub: HubCard; home: ModzHome; shown: ModzStage; tasks: unknown; doc: unknown; tracks: unknown }
    transceiver: { hub: HubCard; home: ModzHome; shown: ModzStage }
    // The Tests page the hub draws itself (hooks/pages/tests.tsx) reads what test-badge keeps.
    'test-badge': { hub: HubCard; home: ModzHome; shown: ModzStage; badge: unknown; filter: unknown; theme: unknown; ci: unknown; commands: unknown }
    // The Restore points page the hub draws itself (hooks/pages/checkpoints.tsx) reads what checkpoint keeps.
    checkpoint: { hub: HubCard; home: ModzHome; shown: ModzStage; view: unknown; meta: unknown; theme: unknown }
    'replay-theater': { hub: HubCard; home: ModzHome; shown: ModzStage }
    // `host`: true while hud-pro's Usage pane hosts session-budget, cache-tax and effort-router, which then have no hub row.
    // The Usage page the hub draws itself (hooks/pages/usage.tsx) reads what hud-pro keeps, and the sections it hosts.
    'hud-pro': { hub: HubCard; home: ModzHome; shown: ModzStage; host: boolean; beat: unknown; usage: unknown; turn: unknown; lastTurn: unknown; history: unknown; isCompacting: unknown; contextTurns: unknown; lastCompact: unknown; isLive: unknown; past: unknown; pastRange: unknown; shares: unknown; focus: unknown; open: unknown; breakdown: unknown }
    // `prefs.world`: the person asked for the world (`/skin world on`), and the hub draws its village.
    skins: { hub: HubCard; home: ModzHome; shown: ModzStage; prefs: unknown; ground: unknown }
    'effort-router': { hub: HubCard; home: ModzHome; shown: ModzStage; section: unknown }
    // Sections the Usage page shows for the meter mods hud-pro hosts.
    'session-budget': { section: unknown }
    'cache-tax': { section: unknown }
    handoff: { hub: HubCard; home: ModzHome; shown: ModzStage }
  }
}
