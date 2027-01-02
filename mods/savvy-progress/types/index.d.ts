export type Phase = 'plan' | 'design' | 'delegate' | 'review' | 'close'

export type PlannedTask = {
  title: string
  tier: string
  after: number[]
}

/** What the orchestrator reported through the `progress` tool. */
export type Flow = {
  title: string
  total: number
  done: number
  phase: Phase
  isFinished: boolean
  tasks: PlannedTask[]
  /** When this flow began: only helpers started since then are its own (the list keeps every earlier one). */
  startedAt?: number
}

/**
 * A run's end as events and the engine told it: `ended` is a helper the engine dropped with no end seen (no answer,
 * no stop, no failure), so its result is unknown. What surfaces say comes from `CrewState`, not from this alone.
 */
export type AgentStatus = 'running' | 'done' | 'failed' | 'ended'

/** What a helper is doing as every surface says it: one bucket each, worked out by hooks/crew-state.ts `stateOf`. */
export type CrewKind = 'working' | 'waiting' | 'silent' | 'stopped' | 'done' | 'failed' | 'ended'

export type CrewState = {
  kind: CrewKind
  /** Since when it is so, as far as the facts tell: an open call's start, its answer, the last word heard, its end. */
  since: number
  /** Waiting: on its own sub-agent (`child` names it), on its own background work, or for a message. */
  waitsOn?: 'child' | 'own' | 'message'
  child?: string
  /** Working in an open call: that call's tool. */
  tool?: string
}

/** What the engine's agent list last said of a run, and when that word was first read (hooks/roster.ts). */
export type EngineWord = { status: string; since: number }

/** Helpers dropped from a long session's list to keep it small, counted by how they ended (hooks/crew-view.ts). */
export type CrewTally = { done: number; failed: number; stopped: number; ended: number }

export type TaskStatus = 'pending' | 'in_progress' | 'completed'

/** One item of a task list (TodoWrite, or TaskCreate + TaskUpdate). */
export type TrackedTask = {
  id: string
  title: string
  status: TaskStatus
}

/** One tool call of an agent, as its work history lists it; `endAt` stays unset while it runs. */
export type ToolEvent = {
  id?: string
  tool: string
  target: string
  /** The call in plain words ("Testleri çalıştırıyor"), worked out by rules when it opened. */
  plain?: string
  /** What the call is for, in the words the agent wrote with it (a command's description); absent when it wrote none. */
  why?: string
  /** Why it was made: the sentence the agent wrote just before the call; absent when it wrote none. */
  because?: string
  /** The file the call reads or changes, as a whole path, so its name can be pressed open. */
  path?: string
  at: number
  endAt?: number
  isError?: boolean
}

/** One line of an agent's conversation: a question the person sent from its card, or an answer. */
export type ThreadTurn = {
  from: 'you' | 'agent'
  text: string
  at: number
}

/** A file an agent read or changed: how often each, and when it last touched it. */
export type TouchedFile = {
  path: string
  reads: number
  edits: number
  at: number
}

/** What an agent is doing right now, as the one picture its crab shows for it (hooks/work-kind.ts). */
export type WorkKind = 'read' | 'search' | 'edit' | 'run' | 'test' | 'save' | 'web' | 'message' | 'agent' | 'wait' | 'other'

/** The job an agent is dressed for (hooks/trade.ts): a helper's from the task it was handed, the main loop's from the work it does now. */
export type Trade = 'read' | 'write' | 'search' | 'scout' | 'build' | 'run' | 'test' | 'ship' | 'web' | 'radio' | 'lead' | 'plan' | 'review' | 'design' | 'guard' | 'cook'

/** The plan's step that was under way when an agent was sent out: its words, its place and the plan's length. */
export type PlanStep = { subject: string; at: number; of: number }

/** A worker outside Claude that a courier helper hands its task to: ChatGPT through Codex, Gemini through Antigravity,
 *  Dimi through its own runner (known only where MODZ_DIMI_DIR names its records, hooks/outside-dimi.ts). */
export type OutsideWorker = 'chatgpt' | 'gemini' | 'dimi'

/** `maybe-waiting`: running, but its own record stopped moving; a permission prompt or a long command, nobody can tell. */
export type OutsideState = 'starting' | 'running' | 'maybe-waiting' | 'done' | 'failed'

/** What the courier's own commands and their output say about the outside worker (hooks/outside.ts). */
export type Outside = {
  worker: OutsideWorker
  /** The courier's description without its `Sol:`/`Neon:`/`Dimi:` prefix. */
  task: string
  state: OutsideState
  /**
   * A recognised command (`codex exec`, a path ending `/agy`) ran in the courier's own calls. Until then the prefix
   * only makes it a candidate: a run that ends unseen loses `outside` and reads as an ordinary helper.
   */
  isSeen?: boolean
  /** The path the command itself names as output: Codex's `-o` file (its last message), Antigravity's report. */
  reportPath?: string
  /** The id of what its command started: Antigravity's conversation, Dimi's record. */
  conversationId?: string
  /** The model the command asked for (an alias such as `pro`), else the one its config file or wrapper names. */
  model?: string
  /** Codex's thinking level: `-c model_reasoning_effort=…`, else its config file's. Antigravity says none. */
  effort?: string
  /** Antigravity's conversation title, as its app lists it. */
  title?: string
  /** Where the facts the command left out are read, once (hooks/outside-spec.ts): a Codex profile, an agy script. */
  configFrom?: { profile?: string; script?: string }
  /** Those files were read for this run: never again. */
  isConfigRead?: boolean
  /** Codex's own "tokens used" figure. */
  tokens?: number
  /** When the worker was last seen to move: Antigravity's updateTime, or when a Codex command was last seen. */
  updatedAt?: number
}

/**
 * One run of an outside worker at work on this machine, read from the tool's own records (hooks/outside-live.ts),
 * whoever started it. `state`: `working` while its record moves, `quiet` once it has been still a while, `done` for a
 * short while after it finished. `path`: its folder in full; `folder`: that folder's name.
 */
export type OutsideRun = {
  worker: OutsideWorker
  id: string
  startedBy: 'claude' | 'owner'
  task: string
  now: string
  folder: string
  path: string
  startedAt: number
  updatedAt: number
  state: 'working' | 'quiet' | 'done'
  model?: string
  tokens?: number
  steps?: number
  title?: string
  endedAt?: number
  /** How it ended when it did not finish its work (Dimi's record says so): an error, or cut off. */
  ending?: 'failed' | 'cut'
  /** Dimi: what it came to, its first sentence, once it is over. */
  result?: string
  /** Dimi: where it runs (its command, or its agent in the browser) and whether it may change files. */
  source?: 'worker' | 'web'
  mode?: 'plan' | 'edit'
  /** The sub-agents it started itself, its own main agent left out. */
  helpers?: OutsideHelper[]
}
/** A sub-agent an outside worker started. */
export type OutsideHelper = { id: string; name: string; type: string; task: string; steps: number; state: 'working' | 'done' | 'failed' | 'cut' }

/** A command this chat ran that starts an outside worker: when, by which loop (`main` or a helper's agentId), and the
 *  Antigravity conversation or Dimi record its output named. */
export type OutsideClaim = { worker: OutsideWorker; at: number; by: string; conversationId?: string }

export type AgentRun = {
  id: string
  agentId?: string
  toolUseId?: string
  parentId?: string
  type: string
  description: string
  model: string
  effort?: string
  status: AgentStatus
  /** Why a failed run ended: interrupted, an API error or a refusal. */
  endReason?: string
  startedAt: number
  endedAt?: number
  contextTokens: number
  contextMax: number
  tokens: number
  costUsd: number
  steps: number
  round: number
  /** Arrival order among the session's agents: picks its shell, eyes and name. */
  look?: number
  toolCount: number
  lastTool?: string
  /** The kind of work its latest call is. */
  lastKind?: WorkKind
  /** The job it is dressed for; `tradeTrail` holds the main loop's latest calls' jobs, so a glance elsewhere changes no costume. */
  trade?: Trade
  tradeTrail?: Trade[]
  /** The part of the plan it was sent out for. */
  planStep?: PlanStep
  /** Its step while a new plan has none under way: kept to re-home it, never shown (agents.ts `movedOn`). */
  heldStep?: PlanStep
  lastTarget?: string
  /** What the agent wrote before its latest step's calls, and how many of those calls have yet to open. */
  reason?: { text: string; left: number }
  /** The latest call in plain words. */
  lastPlain?: string
  /** The session's own loop, not a subagent: never stopped, written to or counted as crew. */
  isMain?: boolean
  /** The latest call's target in full (a whole path, a command's first line), for the open card. */
  lastDetail?: string
  /** Self-reported by the worker through the `step` tool. */
  stepDone?: number
  stepTotal?: number
  stepNote?: string
  /** The worker's own task list, when it keeps one. */
  todos?: TrackedTask[]
  /** The task it was handed (the Agent call's prompt), cut short. */
  brief?: string
  /** Its final report once it answered, cut short. */
  answer?: string
  /** Started from the panel's form: its task is the person's own question. */
  isAsked?: boolean
  /** Each answer and each follow-up sent from its card, oldest first; the task comes before them. */
  thread?: ThreadTurn[]
  /** Its latest tool calls, oldest first. */
  history?: ToolEvent[]
  /** The files its calls read or changed, the latest last. */
  files?: TouchedFile[]
  /** When it was last heard from: a tool call opened or closed, a model request answered. */
  heardAt?: number
  /** The engine's roster has listed it: once it is missing from there, its loop is gone (roster.ts `reconcile`). */
  isListed?: boolean
  /** The roster's last word for it, read no sooner than a moment after its own latest event. */
  engine?: EngineWord
  /** Beats in a row a listed run has been missing from the roster, capped (roster.ts `MISS_POLLS`). */
  misses?: number
  /** What SendMessage addresses it by, from the roster. */
  engineName?: string
  /** When it last gave its answer; a later wake leaves it, `wokeAt` then being newer. */
  answeredAt?: number
  /** When it was last woken: a message, its own new request, the harness's notice. */
  wokeAt?: number
  /** What it is doing as every surface says it: written with each write of the list (crew-view.ts `writeAgents`). */
  crew?: CrewState
  /** When its model request now in flight went out; unset between requests. */
  stepAt?: number
  /** A courier: the worker outside Claude that really does the task, and what is known of it. */
  outside?: Outside
}

/** Where a helper stands in the conversation, for its rows (hooks/crew-view.ts): no words, no tools. */
export type CrewSpot = { id: string; toolUseId?: string; status: AgentStatus; kind?: CrewKind }

/** A helper standing at one row: its place in the index (`rank`) and whether its crab is one of those that move. */
export type PlacedSpot = CrewSpot & { rank: number; isMoving: boolean }

/** The helpers standing at one row (hooks/crew-rows.ts); `row` is the row's whole key, a message's for words. */
export type CrewPlace = { row: string; spots: PlacedSpot[] }

/** The agents the main loop launched for the current request. */
export type Job = {
  agentIds: string[]
  startedAt: number
  isSealed: boolean
  isHidden: boolean
  // What the person asked when the job began: the band is named after the request, not after one helper.
  asked?: string
}

/** The 5h window and the session's dollars: where this session started and where it is now. */
export type LimitTrack = {
  basePercent: number
  baseUsd: number
  percent: number
  usd: number
  resetsAt?: string
  /** Points per dollar learned before the window last reset. */
  carriedRate?: number
}

/** The "Yeni görev" form: open or not, the agent type picked, and why the last start was refused. */
export type Draft = {
  isOpen: boolean
  type: string
  notice?: string
}

// The Agents page's collapse bar, its timeline and its folded finished list were removed on purpose in the 2026-12
// redesign (one list, every finished row kept in view): their fields went with them.
export type Panel = {
  /** The agent whose work history is open. */
  selected?: string
  /** The agent whose every step is listed, in place of its latest few. */
  logOpen?: string
  /** The agent whose task text is shown whole rather than cut short. */
  briefOpen?: string
  /** The agent whose report is shown whole rather than folded at its first blocks. */
  reportOpen?: string
  draft?: Draft
  /** The quiet list of other chats (working or idle) is folded until the person opens it. */
  isChatsOpen?: boolean
}

/** An agent type the panel can start: a built-in, one the engine offered, or an agents/*.md file. */
export type AgentType = {
  name: string
  description: string
  /** `built-in`, `plugin`, `project`, `user` or the settings source the engine named. */
  source: string
}

/** What a chat is doing: a turn runs, it waits on the person (a permission ask, a question), or neither. */
export type ChatState = 'working' | 'waiting' | 'idle'

/** What each session tells the others on this machine, under `sessions/<sessionId>` in this plugin's store. */
export type Heartbeat = {
  project: string
  title: string
  state: ChatState
  /** When `state` last changed. */
  since: number
  /** When it was written; an old one means the session is gone. */
  at: number
  /** The session's running agents; left out while it has none. */
  agents?: SharedAgent[]
  /** The session's plan as plan-steps keeps it; left out while it has none (and by sessions older than this field). */
  plan?: SharedPlan
  /** How the session's own crab is drawn in its own scene, so every chat's village draws it the same. */
  dress?: SharedDress
}

/** A crab's outfit and look as its session tells the others: the costume's key, its accent, the shell's colour, the
 * eyes and the creature (the model's family). */
export type SharedDress = { costume: string; accent?: string; shell: string; eyes: string; kind?: string }

/** A plan as its session tells the others: steps done of all, and the step it stands at (counted from 1) by name. */
export type SharedPlan = { done: number; total: number; at: number; step: string }

/** A running agent as its session tells the others. */
export type SharedAgent = { id: string; name: string; title: string; startedAt: number; costUsd?: number }

/** This session's own side: what it tells the others and what it last wrote. */
export type SelfChat = {
  id: string
  project: string
  title: string
  isWorking: boolean
  /** The tool calls waiting on the person: permission asks and open questions. */
  asks: string[]
  since: number
  /** The heartbeat last written, less its time: a beat that says the same is not written early. */
  sent?: Omit<Heartbeat, 'at'>
  /** The id whose session.end came: no beat is written for it again. */
  endedId?: string
}

/** Another session on this machine, as the panel draws it; `minutes` is how long it has been in `state`. */
export type OtherChat = { id: string; project: string; title: string; state: ChatState; minutes: number; agents?: OtherAgent[]; plan?: SharedPlan; dress?: SharedDress }

/** Another session's running agent, as the panel draws it; `minutes` is how long it has run. */
export type OtherAgent = { id: string; name: string; title: string; minutes: number; costUsd: number }

/** The home crab's mood: no turn yet or rested, a turn runs, the last one answered, or it errored or was stopped. */
export type CrabMood = 'sleeping' | 'working' | 'happy' | 'worried'

/** This chat as the MODZ hub's village draws it: its helpers at work and how its crab is dressed. */
export type VillageSelf = { helpers: { name: string; title: string }[]; dress: SharedDress }

/** The Agents pane's own crab: its mood, every completed turn on this machine, and when the last one ended. */
export type HomeCrab = { mood: CrabMood; turns: number; endedAt: number }

/** The MODZ hub's tone for this mod's card (DESIGN.md §9): lo · Iris · Moss · Amber · Flare. */
export type HubTone = 'idle' | 'live' | 'ok' | 'warn' | 'bad'

/** This mod's one-line summary on the MODZ hub; `pane` is the key the hub's open request names. */
/** One running thing on the hub: what runs, when it began (ms; the hub tells the elapsed time) and a short fact. */
export type HubLine = { label: string; since?: number; value?: string }
/** What runs now, a few lines, and how many more there are than the lines say. */
export type HubLive = { lines: HubLine[]; more?: number }
export type HubCard = { pane: string; detail: string; tone: HubTone; at: number; live?: HubLive }

// What the sky behind the chat is mixed over in the look in use (skins' hooks/sky-ground.ts): the page and the
// words over it in each scheme, the band's muted ink, the glass the app lays over the picture. Null: Tidemark's.
export type SkyGround = { dark: { page: string; text: string; dim: string }; light: { page: string; text: string; dim: string }; muted: string; glass: number }

declare module 'claude-code' {
  interface PluginState {
    'savvy-progress': {
      // The hover cards of the touched files the Agents page shows (hooks/file-refs.ts), by path.
      peeks: Record<string, { path: string; state: 'text' | 'image' | 'binary' | 'secret' | 'missing' | 'folder' | 'other'; size?: number; mtimeMs?: number; lines?: string[]; pixels?: { width: number; height: number }; thumb?: string; realPath?: string }>
      flow: Flow | null
      agents: AgentRun[]
      // The main conversation's transcript path, from the classic start: helpers' records sit beside it (hooks/about.tsx).
      transcript: string
      // The conversation's newest row of the main loop's work: where the helpers at work stand (hooks/transcript.tsx).
      crewRow: string
      // Which helper stands at which row, and each helper's card as its row draws it (hooks/crew-view.ts): the rows
      // read these, not the whole agents list, so a helper's call redraws its own card only.
      crewIndex: CrewSpot[]
      crewCard: StateFamily<AgentRun | null>
      // The helpers standing at each row, by the row's key: a row reads its own, so a helper's move redraws the rows
      // it left and reached, never the rest of the conversation (hooks/crew-rows.ts).
      crewAt: StateFamily<CrewPlace | null>
      // Helpers dropped from the list past its cap, by how they ended: "Bu sohbette" still counts them.
      crewGone: CrewTally
      // Their ids (the newest GONE_IDS_MAX), so the engine's list never brings one back as new (hooks/crew-view.ts).
      crewGoneIds: string[]
      panel: Panel
      now: number
      // `now` moved only when its minute did: the Agents pane follows this, so a running clock redraws it once a minute.
      minute: number
      // Moved every half minute while the Agents pane is open; only the pane reads it, so it alone is drawn again
      // (hooks/band-pane.ts).
      paneBeat: number
      job: Job | null
      tasks: TrackedTask[]
      limit: LimitTrack | null
      hub: HubCard
      types: AgentType[]
      // The person pressed "← MODZ" in the Agents pane; the hub hears it and comes forward. With `pane` (a chip
      // on the session strip) the hub opens that mod's pane in its panel instead.
      home: { at: number; pane?: string }
      // The Agents pane is open: the MODZ hub puts it in its one panel and closes the rest (kit/stage.ts).
      shown: { pane: string; at: number }
      self: SelfChat | null
      chats: OtherChat[]
      // The outside workers at work on this machine and the project's folder (hooks/outside-watch.ts), and the
      // commands this chat ran that started one (hooks/events.ts): the scene draws them and the Agents pane lists them.
      outsideLive: { runs: OutsideRun[]; root: string }
      // The same runs for the Agents pane, with what changes as they work left out (`now`, tokens, times), so the
      // pane is drawn again only when a run starts, ends or changes state (hover-redraw-flicker).
      outsidePane: { runs: OutsideRun[]; root: string; recent?: OutsideRun[] }
      outsideClaims: OutsideClaim[]
      // This chat for the hub's village, written only when what it shows changed (hooks/village-self.ts).
      village: VillageSelf | null
      crab: HomeCrab
      // A question or a permission ask of this chat's has stood open for a moment: the scene's crab asks for the person.
      asking: boolean
      // What the sky behind the conversation showed when an idle session last looked (hooks/backdrop.tsx): the phase
      // of the day, the sun's step, the weather and the mood, so the drawing is made again when the hour moves on.
      skyStep: string
      // The chat pane's width in cells as heard beside the prompt (hooks/backdrop.tsx): the world's sun keeps over it.
      room: number
      // The sky the backdrop drew (hooks/backdrop.tsx), for the MODZ hub's village to show the same one.
      sky: { phase: 'dawn' | 'day' | 'dusk' | 'night'; at: number; weather?: 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm'; season?: 'spring' | 'summer' | 'autumn' | 'winter'; where?: 'istanbul' | 'ankara' | 'izmir' | 'london' | 'paris' | 'berlin' | 'newyork' | 'sanfrancisco' | 'tokyo' | 'tropic' | 'north' | 'desert' | 'mountain' | 'plain' | 'coast'; force?: 0 | 1 | 2; moon?: number; isWhite?: boolean } | null
      // The session strip's own count (hooks/strip-svg.ts): tokens, agent time, turns, the last turn's cost.
      // `turnAt`: when the main loop's turn under way began, 0 between turns, so the time shown runs with it.
      tally: { tokens: number; busyMs: number; turns: number; lastCost: number; costBefore: number; turnAt?: number }
      // The project room whose teammate chip the strip draws now, or null; transceiver reads it so its own notice
      // above the prompt does not say the same line twice.
      teamShown: { roomId: string } | null
      /** Steps on when the desktop's scene is to be drawn again, its next beat with it (hooks/foot-hook.tsx). */
      footBeat: number
    }
    // The MODZ main panel's open request this mod listens for (DESIGN.md §9); modz owns and writes it.
    // `drawn` lists the pages the hub draws in its own pane; `act` is a press on one of them (hooks/page-act.ts).
    // `cards` holds every mod's hub line: a guest pane named `dimi` there is Dimi's step log (hooks/band-io.ts).
    modz: { open: { pane: string; at: number }; isOn: boolean; cards: Record<string, HubCard>; stage: { pane: string; at: number }; drawn: readonly string[]; act: { page: string; action: string; arg?: string; at: number } }
    // The plan's steps as plan-steps keeps them; the session strip draws them as its path.
    // The Usage mod's forecast for the plan window it watches: when it runs out at its recent pace, if before the reset.
    'hud-pro': { pace: { window: string; fullAt: number | null } | null }
    // The skins mod's prefs: with `world` on, its look names the world as the backdrop and the strip is drawn open
    // over it (hooks/band.tsx reads it).
    // Its `weather`: the person's answer to the real-weather question (skins' hooks/weather-pref.ts).
    // Its `place`: where the person said they are, null for automatic (skins' hooks/place-pref.ts).
    // Its `ground`: what the sky behind the chat is mixed over in the look in use (hooks/sky-palette.ts).
    // Its `isLight`: whether it draws for a light window; the foot scene paints its ground for the same one
    // (hooks/foot-hook.tsx).
    skins: { prefs: { world?: boolean }; weather: 'on' | 'off' | 'unasked'; place: { name: string; lat: number; lon: number } | null; ground: SkyGround | null; isLight: boolean }
    'plan-steps': { tasks: { id: string; subject: string; status: string }[] }
    // Who else works on this project (transceiver's hooks/team.ts); the session strip's teammate chip reads it.
    transceiver: {
      team: {
        roomId: string; repo: string; mates: { name: string; at: number; branch?: string }[]; unread: number
        last: { id: string; name: string; text: string; ts: number; isAgent: boolean } | null
      } | null
    }
  }
}
