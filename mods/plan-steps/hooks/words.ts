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
  hubDone: Count
  hubUnstarted: Count
  hubWaiting: Pair
  hubLive: Pair
  checks: Pair
  files: Count
  agentsDone: Count
  moreSteps: Count
  earlierSteps: Count
  notStarted: string
  waitingSince: (duration: string) => string
  waiting: string
  // Beside a done step on the terminal, and under one on the desktop, that the plan ticked without its work being
  // seen; `tickedTogether` under the last of several such steps in a row, said once for the group.
  tickedAtOnce: string
  tickedTogether: Count
  allDone: string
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
  // Without the step's title: the list right under it names the step (said once).
  stepHead: (at: number, of: number) => string
  stepsHead: (count: number, of: number) => string
  nextHead: (at: number, of: number) => string
  // A plan gone quiet: the step it stopped at, and (beside the source) when it last moved.
  waitHead: (at: number, of: number) => string
  quietSince: (duration: string) => string
  // A courier's worker outside Claude, as savvy-progress recognised it: the product that does the work.
  outsideBadges: Record<'chatgpt' | 'gemini' | 'dimi', string>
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
  hubDone: total => `${total} of ${total} done`,
  hubUnstarted: total => `${plural(total, 'step', 'steps')} · not started`,
  hubWaiting: (done, total) => `${done} of ${plural(total, 'step', 'steps')} · waiting`,
  hubLive: (done, total) => `${done} of ${plural(total, 'step', 'steps')}`,
  checks: (done, total) => `${done}/${plural(total, 'item', 'items')}`,
  files: n => plural(n, 'file', 'files'),
  agentsDone: n => `${plural(n, 'helper agent', 'helper agents')} done`,
  moreSteps: n => plural(n, 'more step', 'more steps'),
  earlierSteps: n => plural(n, 'earlier step', 'earlier steps'),
  notStarted: 'not started',
  waitingSince: duration => `waiting · ${duration} ago`,
  waiting: 'waiting',
  tickedAtOnce: 'ticked at once',
  tickedTogether: n => `These ${n} steps were marked done together; when each was done was not seen`,
  allDone: 'done',
  paneFailed: 'The plan could not be drawn; here is the plain list.',
  emptyLead: 'No plan yet',
  emptyHow: 'When Claude splits work into steps, they show up here. To get a plan now, write “make a plan first” in the chat.',
  tasksLabel: 'task list',
  approvedLabel: 'approved plan',
  subagent: 'helper agent',
  stepTitle: n => `Step ${n}`,
  command: 'Open the panel that shows the plan steps and where the work is',
  finishEyebrow: 'Plan',
  finishHeadline: (open, total) => `${open} of ${plural(total, 'step', 'steps')} still open`,
  finishNext: title => `Next: ${title}`,
  finishContinue: 'Continue the plan',
  finishMarkDone: 'Stop tracking this plan',
  finishNotNow: 'Not now',
  continuePrompt: title => `Continue the plan with the next open step: ${title}. Keep the task list current as you go.`,
  stepHead: (at, of) => `Step ${at} of ${of} under way`,
  stepsHead: (count, of) => `${count} of ${of} steps under way at once`,
  nextHead: (at, of) => `Next up: step ${at} of ${of}`,
  waitHead: (at, of) => `Waiting at step ${at} of ${of}`,
  quietSince: duration => `last moved ${duration} ago`,
  outsideBadges: { chatgpt: 'ChatGPT', gemini: 'Gemini', dimi: 'Dimi' },
  doneAgo: span => `done ${span} ago`,
  helperOn: task => `A helper agent is on it: ${task}`,
  helpersOn: n => `${n} helper agents are on it:`,
  claudeOn: 'Claude is working on this step itself',
  runningFor: span => `under way for ${span}`,
  from: source => `Source: ${source}`,
}

const TR: Words = {
  units: { second: ' sn', minute: ' dk', hour: ' sa' },
  left: duration => `tahmini kalan süre ~${duration}`,
  headline: (done, total) => `${done}/${total} adım`,
  drawnCount: (done, total) => (done === total ? `${total} adımın hepsi bitti` : `${done}/${total} adım bitti`),
  hubDone: total => `${total}/${total} bitti`,
  hubUnstarted: total => `${total} adım · başlamadı`,
  hubWaiting: (done, total) => `${done}/${total} adım · bekliyor`,
  hubLive: (done, total) => `${done}/${total} adım`,
  checks: (done, total) => `${done}/${total} madde`,
  files: n => `${n} dosya`,
  agentsDone: n => `${n} yardımcı ajan bitti`,
  moreSteps: n => `${n} adım daha`,
  earlierSteps: n => `Önceki ${n} adım`,
  notStarted: 'başlamadı',
  waitingSince: duration => `bekliyor · ${duration} önce`,
  waiting: 'bekliyor',
  tickedAtOnce: 'toplu işaretlendi',
  tickedTogether: n => `Bu ${n} adım birlikte bitti diye işaretlendi; ne zaman yapıldıkları görülmedi`,
  allDone: 'tamam',
  paneFailed: 'Plan çizilemedi, düz liste gösteriliyor.',
  emptyLead: 'Henüz plan yok',
  emptyHow: 'Claude bir işi adımlara bölünce adımlar burada görünür. Hemen plan istersen sohbete “önce plan yap” yaz.',
  tasksLabel: 'görev listesi',
  approvedLabel: 'onaylı plan',
  subagent: 'yardımcı ajan',
  stepTitle: n => `Adım ${n}`,
  command: 'Plandaki adımları ve işin nerede olduğunu gösteren paneli aç',
  finishEyebrow: 'Plan',
  finishHeadline: (open, total) => `${open}/${total} adım hâlâ açık`,
  finishNext: title => `Sıradaki: ${title}`,
  finishContinue: 'Plana devam et',
  finishMarkDone: 'Planı takipten çıkar',
  finishNotNow: 'Şimdi değil',
  continuePrompt: title => `Plana sıradaki açık adımla devam et: ${title}. Görev listesini ilerledikçe güncel tut.`,
  stepHead: (at, of) => `Adım ${at}/${of} sürüyor`,
  stepsHead: (count, of) => `${of} adımdan ${count} tanesi aynı anda sürüyor`,
  nextHead: (at, of) => `Sıradaki: adım ${at}/${of}`,
  waitHead: (at, of) => `Adım ${at}/${of} bekliyor`,
  quietSince: duration => `son hareket ${duration} önce`,
  outsideBadges: { chatgpt: 'ChatGPT', gemini: 'Gemini', dimi: 'Dimi' },
  doneAgo: span => `${span} önce bitti`,
  helperOn: task => `Bir yardımcı ajan bu adımda çalışıyor: ${task}`,
  helpersOn: n => `${n} yardımcı ajan bu adımda çalışıyor:`,
  claudeOn: 'Claude bu adımda kendisi çalışıyor',
  runningFor: span => `${span} sürüyor`,
  from: source => `Kaynak: ${source}`,
}

const WORDS: Record<Lang, Words> = { en: EN, tr: TR }

export const words = (): Words => pick(WORDS)
