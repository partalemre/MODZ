import type { Timer } from 'claude-code'

import type { Change } from './gitstatus'
import type { Background, Job } from './gitjobs'
import type { PendingRead, Rate, StepSize } from './readcost'

// One model loop (the main one, or a subagent's by its id): its turn, its last request's size, and the reads its
// last step ran, waiting for the next request to measure them.
export type Loop = { turnId: string; size: StepSize | null; pending: PendingRead[] }

// What the hooks share for the session beyond `$.state`: the person's options, the pane's last window and the
// work in flight. A hot reload starts it afresh, as it did the hooks module's own variables.
export const mem = {
  // The pane was opened in this session: until then the mod lists nothing, polls nothing and scans nothing.
  isLooked: false,
  // Nobody saw the tree since it was last read (quiet.ts): the hub's line uses `quick`, the next look reads it again.
  isStale: false,
  // This turn's commands that ran meanwhile.
  held: [] as Job[],
  isHubClosed: false,
  // The app draws the pane though the engine lists none: a tab it kept across an engine restart.
  isKeptTab: false,
  look: { isWindows: false, isRemote: async () => false } as { isWindows: boolean; isRemote: () => Promise<boolean> },
  // What the hub's line needs before then: one `git status`, counted.
  quick: { hasRepo: false, changed: 0 },
  blink: null as Timer | null,
  themePoll: null as Timer | null,
  themeMtime: null as number | null,
  generation: 0,
  noNerd: false,
  glyphSetting: 'auto',
  follow: true,
  followClaude: true,
  queuedReads: [] as string[],
  showReads: true,
  showWrites: true,
  searchIndex: null as { root: string; paths: Promise<string[]> } | null,
  activityId: 0,
  pointer: true,
  view: { from: 0, max: 0 },
  lastSync: 0,
  noDock: false,
  home: '',
  dirty: { root: '', files: {} } as { root: string; files: Record<string, Change> },
  lastRoot: '',
  // The file picked in the tree since the last prompt: the next prompt names it once.
  freshPick: '',
  freshPickAt: 0,
  sizeDefault: false,
  sizeEpoch: 0,
  sizeQueue: [] as string[],
  background: new Map<string, Background>(),
  loops: new Map<string, Loop>(),
  rate: { tokens: 0, chars: 0 } as Rate,
}
