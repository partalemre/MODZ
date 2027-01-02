// Every colour a skin names. `fg` is body text, `muted` secondary text, `surface` the
// band behind a table header, `zebra` every other table row.
export type SkinSlot =
  | 'read'
  | 'write'
  | 'run'
  | 'search'
  | 'web'
  | 'mcp'
  | 'other'
  | 'user'
  | 'fg'
  | 'muted'
  | 'surface'
  | 'zebra'
  | 'ok'
  | 'err'
  | 'warn'

// What /skin and the settings pane change. `skin` is a skin's name, or 'off'.
export type Prefs = {
  skin: string
  icons: 'unicode' | 'ascii'
  rail: boolean
  tables: boolean
  // Links in Claude's replies drawn in the colour of what they lead to (hooks/link-rows.tsx).
  links: boolean
  shimmer: boolean
  band: boolean
  clipOutput: boolean
  // The desktop and mobile apps' own colours follow the skin (hooks/app-look.ts).
  app: boolean
  // The moving sky the savvy-progress mod draws behind the chat on the desktop (hooks/app-look.ts).
  sky: boolean
  // The world savvy-progress draws behind the chat on the desktop: the sky and the land, with the session strip above
  // the prompt drawn as its open scene alone (hooks/app-look.ts). Wins over `sky`.
  world: boolean
  // The living scene above the prompt on the desktop (hooks/scenes.ts), or 'off'.
  scene: string
}

// A skin someone made in the settings pane or through their agent: a built-in skin
// with some slots and words changed.
export type CustomSkin = {
  name: string
  label: string
  base: string
  palette: Partial<Record<SkinSlot, string>>
  spinner: string[]
  done: string[]
}

// How full the context window is and how much of each plan limit is spent, in percent,
// as the band above the prompt shows them.
export type UsageSnap = { context: number | null; limits: { label: string; percent: number }[] }

// What one turn did, shown in its footer.
export type TurnStats = { tools: number; added: number; removed: number }

// The MODZ main panel's card for this mod (DESIGN.md §9).
export type HubTone = 'idle' | 'live' | 'ok' | 'warn' | 'bad'
export type HubCard = { pane: string; detail: string; tone: HubTone; at: number }

// What the sky behind the chat is mixed over in the look in use (skins' hooks/sky-ground.ts): the page and the
// words over it in each scheme, the band's muted ink, the glass the app lays over the picture. Null: Tidemark's.
export type SkyGround = { dark: { page: string; text: string; dim: string }; light: { page: string; text: string; dim: string }; muted: string; glass: number }

declare module 'claude-code' {
  interface PluginState {
    skins: {
      prefs: Prefs
      custom: Record<string, CustomSkin>
      startedAt: number
      frame: number
      turns: Record<string, TurnStats>
      duration: StateFamily<number>
      editing: SkinSlot
      // Whether a colour was picked on the Look page and its code is awaited: only then is the code's field drawn.
      typing: boolean
      // Whether the Look page's "Customise" is open on the desktop (hooks/settings.tsx).
      customOpen: boolean
      usage: UsageSnap
      isLight: boolean
      images: StateFamily<boolean>
      compacting: boolean
      pinned: boolean
      hub: HubCard
      home: { at: number }
      // The Settings pane is open: the MODZ hub puts it in its one panel and closes the rest (kit/stage.ts).
      shown: { pane: string; at: number }
      // Whether the sky may follow the real weather, the person's one answer (hooks/weather-pref.ts); savvy-progress reads it.
      weather: 'on' | 'off' | 'unasked'
      // The place the person typed for the shore, its sun and its weather; null is automatic (hooks/place-pref.ts).
      // savvy-progress reads it. `placing`: its field is open on the Look page.
      place: { name: string; lat: number; lon: number } | null
      placing: boolean
      ground: SkyGround | null
    }
    // Written by the MODZ hub, which owns both: true while the hub runs, so the settings pane draws its way back;
    // and which pane holds the hub's one panel.
    modz: { isOn: boolean; stage: { pane: string; at: number } }
  }
}
