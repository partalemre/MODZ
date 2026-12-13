export type ModelSum = { input: number; cacheWrite: number; cacheRead: number; output: number; replies: number }

// One transcript added up; `agent` only on a subagent's.
export type FileSum = {
  path: string
  size: number
  mtimeMs: number
  cwd: string
  title: string
  first: string
  last: string
  tools: number
  models: Record<string, ModelSum>
  agent?: { type: string; description: string }
  // What was spent by the UTC hour each answer was written in, `YYYY-MM-DDTHH`. Missing on a summary read before it
  // was kept, which is then read again.
  hours?: Record<string, number>
  // The answers' short ids, space-joined: a resumed chat or a helper copies earlier answers into its own file.
  ids?: string
  // The counts of the answers this file copied from an earlier one, by that file's path and the answer's short id.
  copied?: Record<string, Record<string, SharedReply>>
}

export type SharedReply = { model: string; hour: string; input: number; cacheWrite: number; cacheRead: number; output: number }

export type PlanStep = { title: string; isDone: boolean }
export type PlanRow = { path: string; mtimeMs: number; title: string; done: number; total: number; steps: PlanStep[] }

export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type TaskItem = { subject: string; status: TaskStatus }
export type LeftOff = { title: string; prompt: string; reply: string; recap: string; tasks: TaskItem[]; at: string }

// One chat (a main session) of a project and the step lists its calls built: `tasks` is the latest, `earlier` the ones
// it finished or left for another task.
export type Chat = { id: string; title: string; first: string; last: string; isLive: boolean; tokens: number; tasks: TaskItem[]; earlier: TaskItem[][]; recap: string }

export type Estimate = { percent: number; done: string; next: string; basis: string; at: number; head: string }

export type Percent = { kind: 'estimate' | 'ticks' | 'none'; value: number | null; at: number; isStale: boolean; basis: string }

export type Tokens = { input: number; cacheWrite: number; cacheRead: number; output: number }

export type AgentRun = { type: string; description: string; tokens: number; tools: number; first: string; last: string; isLive: boolean }
export type AgentKind = { type: string; runs: number; tokens: number; tools: number; ms: number }

export type Git = { branch: string; head: string; subject: string; commitAt: number; dirty: number; commits: number }

export type Project = {
  // Other folders of this project: clones and plain copies, read as one.
  also?: readonly string[]
  root: string
  name: string
  isGit: boolean
  isLive: boolean
  lastAt: string
  sessions: number
  tokens: Tokens
  byModel: Record<string, Tokens>
  week: number
  git: Git | null
  plans: PlanRow[]
  percent: Percent
  estimate: Estimate | null
  leftOff: LeftOff | null
  // Newest first; chats that did no work are left out.
  chats: Chat[]
  kinds: AgentKind[]
  runs: AgentRun[]
  // The project page's file name (page-key.ts), set once its data file is on disk, so the full board can link to it.
  pageKey?: string
  // The ledger's counts (missing when it has no rows) and the main line's newest commits (missing when git failed);
  // see "Board: requests and changes" below.
  requests?: RequestCounts
  log?: LogRow[]
}

export type Snapshot = { at: number; projects: Project[]; other: { folders: number; tokens: number }; hidden: number }

export type Busy = { label: string; done: number; total: number }

export type HubTone = 'idle' | 'live' | 'ok' | 'warn' | 'bad'
export type HubCard = { pane: string; detail: string; tone: HubTone; at: number; title?: string; hint?: string; icon?: string; section?: string }

declare module 'claude-code' {
  interface PluginState {
    projects: {
      snapshot: Snapshot | null
      selected: string
      openPlan: string
      unfolded: string[]
      busy: Busy | null
      error: string
      shown: { pane: string; at: number } | null
      home: { at: number } | null
      hub: HubCard | null
    }
    // The MODZ main panel's values this mod reads (DESIGN.md §9); modz owns and writes them.
    modz: { open: { pane: string; at: number }; isOn: boolean; stage: { pane: string; at: number } }
  }
}

// ── The project page: one project's requests and the plans that served them ──
// Two kinds of fact, kept apart everywhere: `Ask` and what hangs under it is MEASURED from the transcripts; `RequestRow`
// is STATED (by the working chat, the compile call or the owner). A ticked step never proves a request was met.

// What one main-loop call did while a step was under way, in plain words: a step's sub-step.
export type SubStep = { at: string; label: string; tool: string }

// A helper (subagent) a chat launched, with what its own transcript measured.
export type HelperRun = {
  id: string
  description: string
  type: string
  // The resolved model id; '' when the records do not name it.
  model: string
  startedAt: string
  // Its working time: the spans of its own turns, from its prompt or a message sent to it to its turn-ending answer.
  // Waits between resumes and for its own background work are left out; 0 when it left no transcript.
  ms: number
  // Fresh input + cache writes + output, as `spent` counts everywhere else in this mod.
  tokens: number
  cacheRead: number
  // List-price equivalent in dollars (the plan is a subscription, so this is a size, not a bill); null when the model has no known price.
  usd: number | null
  tools: number
  isFinished: boolean
  // Its own step notes or task subjects, oldest first, at most 12.
  notes: string[]
  // ── Other tools (Sol, Neon) ──
  // Missing means 'claude'. A Sol or Neon job has type 'sol' / 'neon' and usd null.
  via?: Via
  // Neon: its step count (it keeps no token counts: tokens 0).
  steps?: number
  // The job's last answer, one line, at most 300 characters.
  report?: string
}

export type AskStep = {
  subject: string
  status: TaskStatus
  // False when it went from pending to completed without being seen under way (ticked in bulk): its time is unknown.
  wasSeenUnderWay: boolean
  // '' when never seen under way.
  startedAt: string
  // The chat's working time while it was under way (asks-clock.ts: only while a turn runs); 0 when never seen under way.
  ms: number
  // Main-loop calls made while it was under way.
  tools: number
  // The first 12 of those calls in plain words; `moreSubs` counts the rest.
  subs: SubStep[]
  moreSubs: number
  // Ids of the helpers launched while it was under way (see Ask.helpers).
  helpers: string[]
}

// One list of steps a turn built (the desktop plan or the task list).
export type AskList = { intro: string; steps: AskStep[] }

// One message the owner wrote himself, with what the chat did in answer until his next message.
export type Ask = {
  // `${chat}:${first 8 characters of the line's uuid}`
  id: string
  chat: string
  chatTitle: string
  at: string
  // His words: text parts only, reminder blocks taken out, at most 2000 characters.
  text: string
  images: number
  // What the turn's plan call said this message was to the chat; '' when the turn made no plan.
  scope: 'first_task' | 'continuation' | 'new_task' | ''
  // The ask this one continues: the chat's ask before it, unless this turn's plan call said `first_task` or `new_task`
  // (as the app reads a message: it carries on the current task unless told otherwise). '' when it starts a task, and
  // on a chat's first ask.
  follows: string
  lists: AskList[]
  helpers: HelperRun[]
  // Helpers launched while no step was under way.
  looseHelpers: string[]
  tools: number
  // The chat's working time from his message to his next: only while a turn runs (asks-clock.ts), never the waits.
  ms: number
  // The main loop's own spend in the turn, helpers apart.
  tokens: number
  usd: number | null
  // The last text the assistant wrote in the turn, at most 600 characters.
  reply: string
  isLive: boolean
}

export type RequestState = 'open' | 'doing' | 'written' | 'live' | 'seen' | 'dropped'
export type RequestBy = 'chat' | 'compile' | 'owner'
export type Waits = 'owner' | 'other'

// A request in compiled form. Stated, never measured.
export type RequestRow = {
  // 'R1', 'R2', … within the project; never reused.
  id: string
  // One plain line.
  text: string
  state: RequestState
  // What was done for it, one line; '' when nothing is said.
  note: string
  // The asks it compiles.
  asks: string[]
  // The steps said to serve it: indexes into Ask.lists[list].steps[step]; `list: -1` means the ask's last list.
  steps: { ask: string; list: number; step: number }[]
  // The plan steps the recording chat named for it, as their subjects; ledger-links.ts finds them in the asks.
  stepNames?: string[]
  // The part of the product it is about, 1-3 words, one line of at most 40 characters; missing when none was said.
  topic?: string
  // Whose move it is when no agent can go on: the owner's own step (a password, a press, a look) or another person's.
  // Missing while it is the agents' to do; cleared when the row is done or dropped.
  waits?: Waits
  by: RequestBy
  at: string
  changedAt: string
  // The chat that last changed it; '' for the compile call.
  chat: string
  history: { state: RequestState; at: string; by: RequestBy; chat: string }[]
}

// `<own>/ledger/<key>.json`: the one durable file of a project's requests. Plain JSON so any tool or agent can read it.
// `skipped`: asks a compile judged to hold no request, left out of the next compile; missing in older files.
export type Ledger = { version: 1; project: string; nextId: number; requests: RequestRow[]; skipped?: string[] }

// What the project page reads: `<own>/p/<key>.js` runs `window.PROJECT_PAGE = …; window.onProjectPage && window.onProjectPage()`.
export type ProjectPage = {
  at: number
  language: string
  key: string
  project: Project
  // Newest first.
  asks: Ask[]
  ledger: Ledger
  ledgerPath: string
  // Chats of the project that are not on this disk (cloud chats) cannot be counted; chats on disk that could not be read are counted here.
  unreadChats: number
  // The oldest asks left out so the file stays under the engine's 4 MiB; missing when none were.
  cutAsks?: number
  // ── Other tools (Sol, Neon) ──
  // Chats the owner held himself in Codex or Antigravity inside this project's folders, newest first.
  outside?: OutsideChat[]
  // What the finished requests measured; missing when too few were measured to say anything.
  pace?: Pace
}

// ── Board: requests and changes ──
// What the board holds of each project's ledger and its main line, so it can stand in for git: what was asked, how
// much is done, what is next, what landed.

export type RequestCounts = {
  open: number
  doing: number
  written: number
  live: number
  seen: number
  dropped: number
  // The first rows still to do, in this order: doing, then written, then open; oldest first within each; at most 5.
  next: { id: string; text: string; state: RequestState }[]
  // The newest rows that are live or seen, newest first; at most 3.
  done: { id: string; text: string; state: RequestState; at: string }[]
  // The newest change of any row; '' when the ledger has no rows.
  changedAt: string
  // The four below are missing in a board written before they were counted (2026-12-13); a reader takes that as unknown.
  // Done rows out of every row not dropped, rounded down, so 100 means all of them; null when every row is dropped.
  percent?: number | null
  // Open and doing rows that wait on nobody: the work that is the agents' to do.
  todo?: number
  // Rows not done that wait on the owner or on another person: the owner's first, oldest first within each, at most 8;
  // `waitingOwner` and `waitingOther` count them all.
  waiting?: { id: string; text: string; state: RequestState; waits: Waits; note: string }[]
  waitingOwner?: number
  waitingOther?: number
  // How long `todo` would take, from what this project's finished requests measured; missing when too few were measured.
  work?: Work
}

// What a project's finished requests measured, kept beside its page (`<own>/pace/<key>.json`): the working time of the
// chats' turns that served each of the newest `sample` finished requests. Agent working time, never calendar time.
export type Pace = { sample: number; meanMs: number; medianMs: number; at: number }

// `rows` requests still to do, and the span their working time fell in for about eight in ten past runs of this project.
export type Work = { rows: number; lowMs: number; highMs: number; sample: number }

// One commit of the main line (`git log --first-parent`), newest first. A pull request's merge commit shows the PR's
// title and number; any other commit its subject and `pr: null`. `at` is the commit time in milliseconds.
export type LogRow = { at: number; subject: string; pr: number | null }

// ── Other tools (Sol, Neon) ──
// Who did a helper's work: Claude's own helper, Sol (OpenAI Codex, `codex exec`) or Neon (Google Antigravity, `agy is`).
export type Via = 'claude' | 'codex' | 'antigravity'

// A chat the owner held himself in another tool, in this project's folder. `tokens` counts as everywhere in this mod
// (fresh input + output; Codex's cached input apart); null where the tool keeps none (Antigravity). `steps`: Codex's
// tool calls, Antigravity's own step count. `prompt`/`reply`: his first message and the last answer, at most 600
// characters each; Antigravity keeps neither, so `prompt` is its one-line preview and `reply` ''.
export type OutsideChat = { id: string; via: 'codex' | 'antigravity'; title: string; first: string; last: string; model: string; tokens: number | null; steps: number; prompt: string; reply: string }
