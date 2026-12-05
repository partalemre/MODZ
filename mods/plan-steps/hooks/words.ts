import { pick } from './kit/lang'
import type { Lang } from './kit/lang'

// Every word the mod shows the person, English and Turkish. Read through `words()` at draw time, since the
// language is set at session.start. Turkish counts take no plural suffix; English ones do.

type Count = (n: number) => string
type Pair = (done: number, total: number) => string

export type Words = {
  units: { second: string; minute: string; hour: string }
  left: (duration: string) => string
  headline: Pair
  drawnCount: Pair
  drawnPlanned: Count
  hubDone: Count
  hubUnstarted: Count
  hubWaiting: Pair
  hubLive: Pair
  checks: Pair
  files: Count
  agentsDone: Count
  moreSteps: Count
  earlierSteps: Count
  moreFiles: Count
  notStarted: string
  waitingSince: (duration: string) => string
  waiting: string
  tickedAtOnce: string
  allDone: string
  now: string
  running: string
  // Above the plain list, when the pane's drawing failed.
  paneFailed: string
  emptyLead: string
  emptyHow: string
  tasksLabel: string
  approvedLabel: string
  subagent: string
  stepTitle: Count
  command: string
  finishEyebrow: string
  finishHeadline: Pair
  finishNext: (title: string) => string
  finishContinue: string
  finishMarkDone: string
  finishNotNow: string
  continuePrompt: (title: string) => string
  // The page's first line: the step under way, or the next one to do, with its place in the plan.
  stepHead: (at: number, of: number, title: string) => string
  nextHead: (at: number, of: number, title: string) => string
  // Under a done step: when it finished, or that the plan ticked it without the work being seen.
  doneAgo: (span: string) => string
  // Under the step under way: who works on it, in one sentence each.
  helperOn: (task: string) => string
  helpersOn: Count
  claudeOn: string
  // How long the step under way has run, and where the plan comes from.
  runningFor: (span: string) => string
  from: (source: string) => string
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

const EN: Words = {
  units: { second: 's', minute: 'm', hour: 'h' },
  left: duration => `about ${duration} left (estimate)`,
  headline: (done, total) => `${done}/${plural(total, 'step', 'steps')}`,
  drawnCount: (done, total) => (done === total ? `All ${plural(total, 'step', 'steps')} done` : `${done} of ${plural(total, 'step', 'steps')} done`),
  drawnPlanned: total => plural(total, 'step', 'steps'),
  hubDone: total => `${total} of ${total} done`,
  hubUnstarted: total => `${plural(total, 'step', 'steps')} · not started`,
  hubWaiting: (done, total) => `${done} of ${plural(total, 'step', 'steps')} · waiting`,
  hubLive: (done, total) => `${done} of ${plural(total, 'step', 'steps')}`,
  checks: (done, total) => `${done}/${plural(total, 'item', 'items')}`,
  files: n => plural(n, 'file', 'files'),
  agentsDone: n => `${plural(n, 'helper agent', 'helper agents')} done`,
  moreSteps: n => plural(n, 'more step', 'more steps'),
  earlierSteps: n => plural(n, 'earlier step', 'earlier steps'),
  moreFiles: n => `+${plural(n, 'more file', 'more files')}`,
  notStarted: 'not started',
  waitingSince: duration => `waiting · ${duration} ago`,
  waiting: 'waiting',
  tickedAtOnce: 'marked done together with others; when it was done was not seen',
  allDone: 'done',
  now: 'now',
  running: 'running',
  paneFailed: 'The plan could not be drawn; here is the plain list.',
  emptyLead: 'No plan yet',
  emptyHow: 'steps show up here once a task list or an approved plan arrives',
  tasksLabel: 'task list',
  approvedLabel: 'approved plan',
  subagent: 'helper agent',
  stepTitle: n => `Step ${n}`,
  command: 'Open the panel that shows the plan steps and where the work is',
  finishEyebrow: 'Plan',
  finishHeadline: (open, total) => `${open} of ${plural(total, 'step', 'steps')} still open`,
  finishNext: title => `Next: ${title}`,
  finishContinue: 'Continue the plan',
  finishMarkDone: 'Mark plan done',
  finishNotNow: 'Not now',
  continuePrompt: title => `Continue the plan with the next open step: ${title}. Keep the task list current as you go.`,
  stepHead: (at, of, title) => `Step ${at} of ${of}: ${title}`,
  nextHead: (at, of, title) => `Next, step ${at} of ${of}: ${title}`,
  doneAgo: span => `done ${span} ago`,
  helperOn: task => `A helper agent is on it: ${task}`,
  helpersOn: n => `${n} helper agents are on it:`,
  claudeOn: 'Claude is working on this step itself',
  runningFor: span => `under way for ${span}`,
  from: source => `From the ${source}`,
}

const TR: Words = {
  units: { second: 'sn', minute: 'dk', hour: 'sa' },
  left: duration => `tahmini kalan süre ~${duration}`,
  headline: (done, total) => `${done}/${total} adım`,
  drawnCount: (done, total) => (done === total ? `${total} adımın hepsi bitti` : `${done}/${total} adım bitti`),
  drawnPlanned: total => `${total} adım`,
  hubDone: total => `${total}/${total} bitti`,
  hubUnstarted: total => `${total} adım · başlamadı`,
  hubWaiting: (done, total) => `${done}/${total} adım · bekliyor`,
  hubLive: (done, total) => `${done}/${total} adım`,
  checks: (done, total) => `${done}/${total} madde`,
  files: n => `${n} dosya`,
  agentsDone: n => `${n} yardımcı ajan bitti`,
  moreSteps: n => `${n} adım daha`,
  earlierSteps: n => `Önceki ${n} adım`,
  moreFiles: n => `+${n} dosya daha`,
  notStarted: 'başlamadı',
  waitingSince: duration => `bekliyor · ${duration} önce`,
  waiting: 'bekliyor',
  tickedAtOnce: 'başka adımlarla birlikte bitti diye işaretlendi; ne zaman yapıldığı görülmedi',
  allDone: 'tamam',
  now: 'şimdi',
  running: 'çalışıyor',
  paneFailed: 'Plan çizilemedi, düz liste gösteriliyor.',
  emptyLead: 'Henüz plan yok',
  emptyHow: 'görev listesi ya da onaylı bir plan gelince adımlar burada belirir',
  tasksLabel: 'görev listesi',
  approvedLabel: 'onaylı plan',
  subagent: 'yardımcı ajan',
  stepTitle: n => `Adım ${n}`,
  command: 'Plandaki adımları ve işin nerede olduğunu gösteren paneli aç',
  finishEyebrow: 'Plan',
  finishHeadline: (open, total) => `${open}/${total} adım hâlâ açık`,
  finishNext: title => `Sıradaki: ${title}`,
  finishContinue: 'Plana devam et',
  finishMarkDone: 'Planı bitti say',
  finishNotNow: 'Şimdi değil',
  continuePrompt: title => `Plana sıradaki açık adımla devam et: ${title}. Görev listesini ilerledikçe güncel tut.`,
  stepHead: (at, of, title) => `Adım ${at}/${of}: ${title}`,
  nextHead: (at, of, title) => `Sıradaki adım ${at}/${of}: ${title}`,
  doneAgo: span => `${span} önce bitti`,
  helperOn: task => `Bir yardımcı ajan bu adımda çalışıyor: ${task}`,
  helpersOn: n => `${n} yardımcı ajan bu adımda çalışıyor:`,
  claudeOn: 'Claude bu adımda kendisi çalışıyor',
  runningFor: span => `${span} sürüyor`,
  from: source => `Kaynak: ${source}`,
}

const WORDS: Record<Lang, Words> = { en: EN, tr: TR }

export const words = (): Words => pick(WORDS)
