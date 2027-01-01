// Every word the panel, the band and the toasts say, in one shape; each language fills it in a
// file of its own (lang-tr.ts, lang-en.ts, lang-ru.ts) and i18n.ts picks one.

export type Lang = 'tr' | 'en' | 'ru'

export type Kinds = Record<'read' | 'edit' | 'run' | 'agent' | 'other', string>

import type { ChatState, CrabMood, OutsideRun, OutsideState, OutsideWorker, Trade, WorkKind } from '../types'

/** Other chats on this machine: the card of those waiting on the person and the folded list of the rest. */
export type ChatWords = {
  /** The folded list of the chats that are not waiting. */
  title: string
  /** The card of the chats waiting on the person. */
  waitingTitle: string
  /** "waiting 3 min": how long a chat has waited; `span` is empty under a minute. */
  waiting: (span: string) => string
  /** Working or idle, in the folded list. */
  states: Record<Exclude<ChatState, 'waiting'>, string>
  untitled: string
  more: (n: number) => string
  /** The section of the agents running in the other chats. */
  agentsTitle: string
  /** The empty pane's title while other chats have agents running. */
  emptyHere: string
  /** The hub card's addition: "1 chat waits". */
  hubWaits: (n: number) => string
  /** The hub card's addition while none waits: "2 chats working". */
  hubWorks: (n: number) => string
}

/** A courier's worker outside Claude (hooks/outside.ts): its name on the card and its state in plain words. */
export type OutsideWords = {
  /** The card's name for a courier: the product that does the work ("ChatGPT"). A Claude helper never wears these. */
  badges: Record<OutsideWorker, string>
  states: Record<Exclude<OutsideState, 'maybe-waiting'>, string>
  /** Running but its record stopped moving: a permission prompt or a long command, which nothing can tell apart. */
  maybeWaiting: (app: string) => string
  /** The courier ended while the worker was last seen at work: only that much is known. */
  left: (app: string) => string
  /** The few words beside a courier's name for those two states; the sentence above goes under it. */
  short: { wait: string; left: string }
  /** The rest of that sentence, under the name line: what else it may be, where to look. */
  hint: { wait: (app: string) => string; left: (app: string) => string }
  /** Where it runs, so the person knows where to look: Codex on this Mac's command line (and that the ChatGPT app,
   * where the person may look first, does not show it), Antigravity in a chat, Dimi on this computer's command line. */
  where: { codex: string; notInApp: string; agy: (title: string | undefined) => string; dimi: string }
  /** Before the file its result will be written to, while it works. */
  lands: string
  /** Before the link to the report it wrote. */
  report: string
  /** What Codex's `-o` file is: its last message, not a report the worker wrote. */
  lastMessage: string
  /** The tokens the outside worker itself used, said as its own (never the helpers' total). */
  tokens: (app: string, n: string) => string
  /** Under a courier's stop: stopping it leaves a worker that runs by itself at work. */
  stopNote: (app: string) => string
  /** The courier's own Claude model, named as the helper's so it is not read as the outside worker's. */
  helperModel: (model: string) => string
  /** The Agents page's second line: how many helpers handed their work to whom ([count, worker], in order). */
  handed: (counts: Array<[number, OutsideWorker]>) => string
  /** An outside worker found at work from its own records (hooks/outside-live.ts), on the scene and the Agents pane. */
  live: LiveWords
}

/** The words for an outside run found on disk. `names`: the app it runs in; `nicks`: the name Claude's own runs go by
 *  ("ChatGPT (Sol)"). `by`: who started it. `where`: where to look for it. */
export type LiveWords = {
  names: Record<OutsideWorker, string>
  nicks: Record<OutsideWorker, string>
  by: { here: string; chat: string; owner: string }
  byLabel: string
  step: (n: number) => string
  quiet: string
  done: string
  unknown: string
  where: { exec: string; codexApp: string }
  otherProject: (folder: string) => string
  tokens: (n: string) => string
  more: (n: number) => string
  open: string
  pinned: string
  /** The Agents pane's heading over the runs not drawn as a helper there. */
  title: string
  dimi: DimiWords
}

/** What only Dimi's runs say: how one that did not finish ended, where it runs and what it may do, and its own
 *  sub-agents. `openLog`: the card's press that opens its step log, a pane of another mod. */
export type DimiWords = {
  quiet: string
  quietShort: string
  endings: Record<NonNullable<OutsideRun['ending']>, string>
  where: Record<NonNullable<OutsideRun['source']>, string>
  modes: Record<NonNullable<OutsideRun['mode']>, string>
  crew: (working: number, ended: number) => string
  moreHelpers: (n: number) => string
  steps: (n: number) => string
  openLog: string
  /** The Agents pane's heading over the jobs it finished lately. */
  recent: string
}

/** The home crab: a word for each mood (the drawing's alt and the terminal). */
export type CrabWords = {
  moods: Record<CrabMood, string>
}

/** The helpers counted by state, the session's own loop left out. */
/** `failed`: ended on an error; `stopped`: the person stopped it. Two words, never one for both. */
// One bucket per state of crew-state.ts: `running` is working, `quiet` silent, `ended` over with no end seen.
export type CrewCount = { total: number; running: number; done: number; failed: number; stopped?: number; quiet?: number; waiting?: number; ended?: number }

export type Strings = {
  pane: string
  backdropAlt: string
  /** The /agents-info line in the slash command menu. */
  command: string
  cost: string
  tokens: string
  time: string
  running: string
  /** The group of helpers that still run but have gone quiet. */
  silentGroup: string
  finished: string
  planned: string
  empty: string
  emptyTitle: string
  /** Above the plain list, when the pane's drawing failed. */
  paneFailed: string
  /** Under the rows, when more agents exist than the pane draws. */
  moreAgents: (n: number) => string
  round: string
  failed: string
  aborted: string
  tokensWord: string
  isRunning: string
  isFinished: string
  opened: string
  closed: string
  done: string
  plan: string
  design: string
  tasks: string
  review: string
  agents: string
  busy: string
  total: string
  completed: string
  starting: string
  /** The main loop's row: its name, its type word, and its task when the request named none. */
  mainName: string
  mainType: string
  mainTask: string
  dismiss: string
  brief: string
  history: string
  message: string
  send: string
  stop: string
  delivered: string
  stopAsked: string
  stopRefused: string
  stopFailed: string
  context: string
  /** The thinking level an agent runs at, by the engine's word for it. */
  efforts: Readonly<Record<string, string>>
  cheerFailed: string
  /** Section toggles and the card's disclosure. */
  show: string
  details: string
  thinking: string
  /** "Komut çalıştırıyor": a call of each kind in progress. */
  doing: Kinds
  /** The files its calls read or changed, and how many more than shown. */
  files: string
  // A touched file's counts and the toasts its press may say (detail-work.tsx, file-refs.ts).
  fileEdits: (n: number) => string
  fileReads: (n: number) => string
  fileGone: (path: string) => string
  fileNotOpened: (path: string) => string
  moreFiles: (n: number) => string
  /** The press that shows the task text whole or cut short again: one label for both, its state beside it. */
  showAll: string
  /** A quiet label before an agent's count of steps: "adım 12". */
  stepsWord: string
  /** The label before an agent's model and thinking level on its row: "model Opus 5.5 · orta düşünme". */
  modelWord: string
  /** The open card's heading over how a stopped or failed agent ended. */
  saysEnded: string
  /** A moment in the past: "12 sn önce". */
  ago: (span: string) => string
  /** "now", the moment a span ends at. */
  now: string
  /** The attention line's button: opens the agent it names. */
  look: string
  failedNow: string
  /** "Yeni görev": dispatching an agent from the panel. */
  newTask: string
  agentLabel: string
  taskLabel: string
  taskHint: string
  start: string
  cancel: string
  noTypes: string
  noDescription: string
  spawnFailed: string
  sources: Record<string, string>
  /** The built-in agent types' own one-line descriptions. */
  builtins: Record<string, string>
  shareOf: (share: string) => string
  /** The press that opens and folds an agent's whole step-by-step log (one label for both), and the log's heading. */
  logOpen: string
  after: (list: string) => string
  tools: (n: number) => string
  errors: (n: number) => string
  crew: (n: number) => string
  /** The session strip above the prompt: its three measures and what sits under each. */
  stripCost: string
  stripTokens: string
  stripTime: string
  /** An agent's crab on its own row of the conversation: its work in a word, its step, its part of the plan, its end. */
  rowDoing: Record<WorkKind, string>
  /** The job an agent is dressed for, as the name of the work: beside its name, and its costume in words. */
  trades: Record<Trade, string>
  rowStep: (done: number, total: number) => string
  rowPlan: (at: number, of: number, subject: string) => string
  aboutWhy: string
  headerWhy: (at: number, of: number, subject: string) => string
  aboutForRequest: string
  aboutLog: string
  aboutLogText: string
  aboutLearns: string
  aboutLearnsText: (written: number) => string
  /** `gone`: the engine dropped it with no end seen, so how it ended is not known. */
  rowEnded: { done: string; failed: string; stopped: string; gone: string }
  /** The strip's plan and plan-window chips, and what the resting crab is said to do. */
  stripPlan: string
  stripPlanDone: (total: number) => string
  /** Where the plan is, beside the step's own words. */
  stripPlanAt: (at: number, total: number) => string
  stripWeek: string
  stripFive: string
  /** The session crab's card: when an allowance runs out at the pace so far, or that it lasts until it starts over. */
  stripPace: { label: string; ends: (allowance: string, when: string) => string; full: (allowance: string) => string; lasts: (allowance: string) => string }
  /** How much of an allowance is used, said with its percent. */
  stripUsed: (percent: number) => string
  /** The band's title with several helpers: the first one's task, and how many more tasks there are. */
  andMore: (first: string, n: number) => string
  /** The strip's way to the modz panel: one label whether the panel is open or not. */
  /** The teammate chip's press: opens the team room. */
  stripTeamPress: string
  /** Short weekday names, Sunday first. */
  stripDays: string[]
  stripResting: Record<'sleeping' | 'working' | 'happy' | 'worried', string>
  /** What the session crab does while a question or a permission ask of its is open. */
  stripAsks: string
  /** The scene's hover cards (strip-card.ts): a step's state and who worked on it, a crab's facts, each labelled. */
  stripCard: { done: string; now: string; next: string; by: string; task: string; where: string; doing: string; time: string; cost: string; main: string; ended: string; failed: string; stopped: string; gone: string }
  /** The teammate in the scene: whether they work now, and what they or their AI wrote. */
  stripTeam: {
    away: (name: string) => string
    isWorking: (name: string) => string
    wrote: (name: string) => string
    aiWrote: (name: string) => string
  }
  /** The hub card's agents, each number with its verb: "1 ajan çalışıyor · 2 bitti"; `ended` 0 leaves its part out. */
  hubCrew: (running: number, ended: number) => string
  /** The hub card once the job's helpers are all done: how many ended, and the last one's task. */
  hubEnded: (n: number) => string
  hubLast: (task: string) => string
  notDelivered: (reason: string) => string
  pct: (n: number | string) => string
  /** A rough span: "3 dk", "40 sn", "2 sa". */
  minutes: (n: number) => string
  seconds: (n: number) => string
  hours: (n: number) => string
  /** A helper with no call open, no request in flight and no word for `span`: said as what is known, never as an end. */
  quiet: (span: string) => string
  /** What a waiting helper waits on: its own background work, a message, or its own sub-agent by name. */
  waits: { own: string; message: string; child: (name: string) => string }
  /** The stop button names its agent: "Nori'yi durdur". */
  stopWho: (name: string) => string
  /** The message field's hint names its agent: "Nori'ye yaz, Enter gönderir". */
  messageTo: (name: string) => string
  /** The card as a conversation: the person's side, the agent at work, and a question after its answer. */
  you: string
  answering: (name: string) => string
  followUp: (name: string) => string
  launched: (name: string) => string
  denied: (reason: string) => string
  chats: ChatWords
  crab: CrabWords
  outside: OutsideWords
  /** The Agents page's first line: how many helpers there are and what each group is doing, said once. */
  crewSay: (c: CrewCount) => string
  /** The count said with whose helpers it counts: the chat's all (Agents page) or this request's (the band). */
  inChat: (said: string) => string
  inAsk: (said: string) => string
  /** The first line with no helper at all: Claude works alone, or nothing runs. */
  soloSay: (isRunning: boolean) => string
  /** Whose time and cost the totals line adds up: the helpers, or the chat itself when there are none. */
  spentBy: (isCrew: boolean) => string
  /** The helpers' share of the 5-hour allowance, said as theirs. */
  shareUsed: (pct: string) => string
  /** A sum that leaves out a helper whose model has no price: the least it can be. */
  atLeast: (sum: string) => string
  /** One agent's own share of the 5-hour allowance, in its open card. */
  agentShare: (pct: string) => string
  /** Leads an agent's one sentence: what it does now, what it found, why it stopped. */
  saysNow: string
  /** A running helper's latest message, under its own heading. */
  lastSaid: string
  saysFound: string
  saysStopped: string
  // The decimal mark numbers are written with: "1,68" in Turkish and Russian, "1.68" in English.
  decimal: string
}
