// Every word the person reads on the card, in English or in Turkish (MODZ_LANG=tr).
// Read through `words()` at draw time: the language is set at session.start.

import { pick } from './lang'
import type { Report } from './report'
import type { Banner, Choice, View } from './view'
import { EN } from './words-en'
import { TR } from './words-tr'

export type Words = {
  eyebrow: string
  showLess: string
  showMore: string
  cancel: { label: string; hotkey: string }
  // Asked in the engine's own dialog where no card can be drawn; run is the first option.
  askRun: { question: (summary: string) => string; header: string; run: string; keep: string }
  doing: (isDelete: boolean) => string
  fullCommand: (command: string) => string
  // Said once the person kept their work.
  kept: string
  // The MODZ panel's line while a command waits for its answer.
  hubWaiting: (command: string) => string
  /** Its row in the MODZ panel and its pane's title: the job, not the mod's name. */
  hubTitle: string
  // The deny reason when Cancel was pressed, read by Claude and shown in the transcript.
  cancelWhy: string
  context: (place: { where: string | null; folder: string }) => string
  size: (bytes: number) => string
  folderCount: (count: number) => string
  moreFiles: (hidden: number, bytes: number) => string
  moreItems: (hidden: number, kind: Report['kind']) => string
  moreRows: (hidden: number) => string
  headline: (report: Report) => { payload: string; tail: string }
  banner: (report: Report) => Banner | null
  action: (report: Report) => View['action']
  notes: Notes
  edit: EditWords
  house: HouseWords
}

// The caution card for a command one of the person's house rules asks about.
export type HouseWords = {
  // "House rule: <the rule>", the card's banner.
  banner: (rule: string) => string
  // Said in place of a rule when the judge could not name which one.
  anyRule: string
  action: Choice
}

// The caution card for a file another chat edited within the last half hour.
export type EditWords = {
  eyebrow: string
  headline: (name: string, minutes: number) => string
  // The other chat's project folder, or '' when it is not known.
  context: (project: string) => string
  banner: string
  action: Choice
  cancel: Choice
  // Said once the person skipped the edit.
  skipped: string
  // The deny reason when Skip was pressed, read by Claude.
  cancelWhy: string
}

// Lines for the person when something could not be measured.
export type Notes = {
  noPaths: string
  decidedAtRun: (names: string) => string
  cleanFailed: (error: string) => string
  statusFailed: (error: string) => string
  refMissing: (ref: string) => string
  noDroppedCommits: (ref: string) => string
  cannotListMigrations: string
  unmeasured: (reason: string) => string
  missingFolder: (dir: string) => string
  // A setting in the Windows registry, or another PowerShell drive that holds no files.
  notOnDisk: (path: string) => string
  // `… | xargs rm`: what it acts on comes from its input.
  fromInput: (label: string) => string
  // A find with another action besides the delete can't be dry-run.
  findUnmeasured: string
  device: (path: string) => string
  // The statement or reset a database would run.
  database: (statement: string) => string
  // A shell fed by a pipe: a download (`curl … | bash`) or other text; what it runs is only known as it runs.
  pipedShell: (isDownloaded: boolean) => string
  toolFailed: (argv: string) => string
  // Listing first would start a program the command names, or reach another machine.
  toolNotTried: string
  // reset --hard to an older ref drops commits as well as the changes.
  alsoDrops: (count: number, branch: string) => string
}

export const words = (): Words => pick({ en: EN, tr: TR })
