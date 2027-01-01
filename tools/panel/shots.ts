// The panel's moments, as the mods' own cards would put them there. Every name and number here is made up.
import { USAGE_FIXTURE } from '../../mods/modz/tests/usage-fixture'

type Any = any
export type Shot = {
  name: string
  /** What each mod says: its card on the hub, and the values the village and the pages read. */
  says?: (now: number, isTurkish: boolean) => Record<string, Record<string, unknown>>
  /** Every mod runs and says what it says by itself; otherwise only the panel's own runs. */
  isReal?: boolean
  /** A mod's own pane, by its id, instead of the modz one. */
  pane?: string
  /** Only the panel is installed. */
  isFirstRun?: boolean
  isWorld?: boolean
  /** The first-time card was never put away. */
  isNew?: boolean
  /** A value, as `<mod>/<key>`, that throws when read: how the panel looks when a page cannot be drawn. */
  breaks?: string
  /** Buttons pressed before the picture, by key. */
  presses?: string[]
}

const MINUTE = 60_000
const card = (pane: string, detail: string, tone: string, more: Any = {}) => ({ hub: { pane, detail, tone, at: 1, ...more } })

const quiet = (tr: boolean): Record<string, Record<string, unknown>> => ({
  'plan-steps': card('plan', '', 'idle'),
  'savvy-progress': card('agents', '', 'idle'),
  filetree: card('files', tr ? '3 dosya değişti' : '3 files changed', 'idle'),
  'test-badge': card('tests', tr ? '42 testin hepsi geçti · 8 dk önce' : 'all 42 tests passed · 8m ago', 'ok'),
  checkpoint: card('checkpoints', tr ? '6 nokta · en yenisi 4 dk önce' : '6 points · the newest 4m ago', 'ok'),
  'hud-pro': { ...card('usage', tr ? '5 saatlik haktan %56 kaldı' : '56% of the 5-hour allowance is left', 'idle'), host: true },
  skins: card('skins', 'Tidemark', 'idle'),
})

// This chat as savvy-progress tells it: whether its turn runs, and the questions open to the person.
const self = (now: number, isWorking: boolean, asks: string[] = []) => ({ self: { id: 'a', project: '/work', title: 'Giriş', isWorking, asks, since: now - 4 * MINUTE } })

const plan = (now: number, tr: boolean) => card('plan', tr ? '2/6 adım' : '2 of 6 steps', 'live', {
  progress: { done: 2, total: 6 },
  live: { lines: [{ label: tr ? 'Giriş formunu bağla' : 'Wire up the sign-in form', since: now - 3 * MINUTE }] },
})

const busy = (now: number, tr: boolean): Record<string, Record<string, unknown>> => ({
  ...quiet(tr),
  'plan-steps': plan(now, tr),
  'savvy-progress': { ...self(now, true), ...card('agents', tr ? '2 yardımcı ajan çalışıyor' : '2 helper agents working', 'live', {
    live: { lines: [{ label: tr ? 'Hata sözlerini yazıyor' : 'Writing the error words', since: now - 2 * MINUTE, value: '$0.84' }, { label: tr ? 'Eski formu inceliyor' : 'Reading the old form', since: now - MINUTE, value: '$0.31' }] },
  }) },
})

// The village's sky and the other chats of the project, as savvy-progress tells them.
const under = (says: Record<string, Record<string, unknown>>, sky: Any, chats: Any[] = []): Record<string, Record<string, unknown>> => ({ ...says, 'savvy-progress': { ...says['savvy-progress'], sky, chats } })
const crowd = (tr: boolean): Any[] => [
  { id: 'b', project: '/work', title: tr ? 'Ödeme sayfası' : 'Payment page', state: 'waiting', minutes: 3, plan: { done: 3, total: 5, at: 4, step: tr ? 'Hata sözlerini yaz' : 'Write the error words' } },
  { id: 'c', project: '/work', title: tr ? 'Belgeler' : 'Docs', state: 'idle', minutes: 20 },
]

// A plan half walked, two helpers on its step.
const STEPS = { tr: ['Kök nedeni bul', 'Etiketleri düzelt', 'Giriş formunu bağla', 'Hata sözlerini yaz', 'Testleri koş', 'Gerçek pencerede bak'], en: ['Find the cause', 'Fix the labels', 'Wire up the sign-in form', 'Write the error words', 'Run the tests', 'Look at the real window'] }
function walking(now: number, tr: boolean): Record<string, Record<string, unknown>> {
  const said = busy(now, tr)
  const tasks = STEPS[tr ? 'tr' : 'en'].map((subject, i) => ({ id: String(i + 1), subject, status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending' }))
  return { ...said, 'plan-steps': { ...said['plan-steps'], tasks } }
}

// The Usage page of a long day: two allowances, a big memory, and what the other meter mods say of it.
const HOUR = 60 * MINUTE
function spent(now: number, tr: boolean): Record<string, Record<string, unknown>> {
  const made = USAGE_FIXTURE[tr ? 'tr' : 'en']
  const at = (hours: number) => new Date(now + hours * HOUR).toISOString()
  const cells = Array.from({ length: 7 }, (_, i) => ({ day: `d${i}`, weekday: i, tokens: i * 900_000, level: i % 5 }))
  const week = { range: 7, activeDays: 6, sessions: 41, tokens: 25_600_000, cache: 8_800_000, model: 'Opus 5.5', cells }
  return {
    ...quiet(tr),
    'hud-pro': {
      usage: { gauges: [{ id: 'five_hour', label: '5h', percent: 44, resetsAt: at(2) }, { id: 'seven_day', label: 'week', percent: 31, resetsAt: at(85) }, { id: 'context', label: 'memory', percent: 52, resetsAt: null }], costUsd: 5.1, context: { tokens: 363_100, window: 700_000 } },
      history: [30, 34, 37, 40, 44].map((percent, i) => ({ t: now - (5 - i) * 20 * MINUTE, percents: { five_hour: percent, seven_day: 30, context: 40 + i * 3 } })),
      breakdown: { at: now, view: made.view, compactAt: 650_000 },
      contextTurns: [250_000, 271_000, 290_000, 312_000, 333_000, 353_000, 363_000],
      past: { week, month: { ...week, range: 30 } },
      lastTurn: { requests: 1, input: 363_700, output: 800, cacheRead: 363_700 },
    },
    'session-budget': { section: made.budget },
    'cache-tax': { section: made.cache },
  }
}

export const SHOTS: Shot[] = [
  { name: 'first-run', isFirstRun: true, isNew: true },
  { name: 'opened', isReal: true, isNew: true },
  { name: 'quiet', says: (_now, tr) => quiet(tr) },
  { name: 'busy', says: busy },
  { name: 'village', isWorld: true, says: (now, tr) => under(busy(now, tr), { phase: 'day', at: 0.35, season: 'summer' }) },
  { name: 'village-crowd', isWorld: true, says: (now, tr) => under(busy(now, tr), { phase: 'dusk', at: 0.4, season: 'summer' }, crowd(tr)) },
  { name: 'asked', says: (now, tr) => ({ ...busy(now, tr), 'savvy-progress': self(now, true, ['q1']) }) },
  { name: 'done', says: (now, tr) => ({ ...quiet(tr), 'savvy-progress': self(now, false), 'plan-steps': card('plan', tr ? '6/6 bitti' : '6 of 6 done', 'ok', { progress: { done: 6, total: 6 } }) }) },
  {
    name: 'waiting',
    says: (now, tr) => ({
      ...busy(now, tr),
      'test-badge': card('tests', tr ? '42 testten 2’si düştü' : '2 of 42 tests failed', 'bad'),
      'blast-radius': card('blast-radius', tr ? 'Bir komut onayını bekliyor: eski klasörü siliyor' : 'A command waits for your yes: it deletes the old folder', 'warn', { isBandOnly: true, title: tr ? 'Komut koruması' : 'Command guard', icon: 'shield', section: 'safety' }),
    }),
  },
  { name: 'upkeep', says: (_now, tr) => quiet(tr), presses: ['fold-upkeep'] },
  // Each page as it stands before anything has happened in the chat.
  ...['plan', 'agents', 'files', 'tests', 'checkpoints', 'usage'].map(pane => ({ name: `page-${pane}`, isReal: true, presses: [`open-${pane}`] })),
  ...['replay-theater', 'handoff', 'skins-settings', 'skins-gallery', 'projects', 'wrapped'].map(pane => ({ name: `own-${pane}`, isReal: true, pane })),
  { name: 'plan', says: walking, presses: ['open-plan'] },
  { name: 'plan-fell', says: walking, breaks: 'plan-steps/tasks', presses: ['open-plan'] },
  { name: 'plan-shore', isWorld: true, says: (now, tr) => under(walking(now, tr), { phase: 'day', at: 0.35, season: 'summer' }), presses: ['open-plan'] },
  { name: 'plan-night', isWorld: true, says: (now, tr) => under(walking(now, tr), { phase: 'night', at: 0.35, season: 'summer' }), presses: ['open-plan'] },
  { name: 'usage', says: spent, presses: ['open-usage'] },
  { name: 'usage-open', says: (now, tr) => { const said = spent(now, tr); return { ...said, 'hud-pro': { ...said['hud-pro'], open: ['hud-pace', 'hud-cost', 'cache'] } } }, presses: ['open-usage'] },
  { name: 'settings', says: (_now, tr) => quiet(tr), presses: ['open-modz-settings', 'set-on-modz.openOnStart'] },
  { name: 'customize', says: (_now, tr) => quiet(tr), presses: ['customize'] },
  { name: 'mods', says: (_now, tr) => quiet(tr), presses: ['fold-upkeep', 'open-modz-mods'] },
]
