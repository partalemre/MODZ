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
  /** A command Claude asks to run in the shot's folder (`files` stand in it): the mods' own card above the prompt is drawn, not a pane. */
  holds?: string
  files?: Record<string, string>
  /** Buttons pressed before the picture, by key. */
  presses?: string[]
}

const MINUTE = 60_000
const card = (pane: string, detail: string, tone: string, more: Any = {}) => ({ hub: { pane, detail, tone, at: 1, ...more } })

// What the Usage mod's card brings of it, as bars.
const meters = (tr: boolean) => [{ label: tr ? '5 saatlik hak' : '5-hour allowance', left: 56, tone: 'idle' }, { label: tr ? 'Haftalık hak' : 'Weekly allowance', left: 69, tone: 'idle' }, { label: tr ? 'Sohbet hafızası' : 'Chat memory', left: 48, tone: 'idle' }]

// What came of the last request, as the panel's own hooks keep it (recent.ts).
const ended = (now: number, tr: boolean) => ({ recent: {
  ask: tr ? 'Giriş sayfasındaki hata sözlerini düzelt, Türkçe ve kısa olsun' : 'Fix the error words on the sign-in page, keep them short',
  askedAt: now - 26 * MINUTE, endedAt: now - 12 * MINUTE, end: 'answer', files: ['/work/src/SignIn.tsx', '/work/src/errors.ts', '/work/src/styles.css'], more: 0,
} })

const quiet = (tr: boolean): Record<string, Record<string, unknown>> => ({
  'plan-steps': card('plan', '', 'idle'),
  'savvy-progress': card('agents', '', 'idle'),
  filetree: card('files', tr ? '3 dosya değişti' : '3 files changed', 'idle'),
  'test-badge': card('tests', tr ? '42/42 geçti' : '42/42 passed', 'ok'),
  checkpoint: card('checkpoints', tr ? '6 nokta' : '6 points', 'ok'),
  'hud-pro': { ...card('usage', tr ? '5 saatlik haktan %56 kaldı' : '56% of the 5-hour allowance is left', 'idle', { meters: meters(tr) }), host: true },
  skins: card('skins', tr ? 'tidemark · koyu' : 'tidemark · dark', 'idle'),
})

// This chat as savvy-progress tells it: whether its turn runs, and the questions open to the person.
const self = (now: number, isWorking: boolean, asks: string[] = []) => ({ self: { id: 'a', project: '/work', title: 'Giriş', isWorking, asks, since: now - 4 * MINUTE } })

const plan = (now: number, tr: boolean) => card('plan', tr ? '3/6 adım' : '3 of 6 steps', 'live', {
  progress: { done: 3, total: 6 },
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
  { id: '00000000-0000-4000-8000-00000000000b', project: '/work', title: tr ? 'Ödeme sayfası' : 'Payment page', state: 'waiting', minutes: 3, plan: { done: 3, total: 5, at: 4, step: tr ? 'Hata sözlerini yaz' : 'Write the error words' } },
  { id: '00000000-0000-4000-8000-00000000000c', project: '/work', title: tr ? 'Belgeleri yeni kurulum adımlarına göre baştan yaz' : 'Rewrite the docs for the new set-up steps', state: 'idle', minutes: 20 },
]

// A plan half walked, two helpers on its step.
const STEPS = { tr: ['Kök nedeni bul', 'Etiketleri düzelt', 'Yeni formu çiz', 'Giriş formunu bağla', 'Testleri koş', 'Gerçek pencerede bak'], en: ['Find the cause', 'Fix the labels', 'Draw the new form', 'Wire up the sign-in form', 'Run the tests', 'Look at the real window'] }
function walking(now: number, tr: boolean): Record<string, Record<string, unknown>> {
  const said = busy(now, tr)
  const tasks = STEPS[tr ? 'tr' : 'en'].map((subject, i) => ({ id: String(i + 1), subject, status: i < 3 ? 'completed' : i === 3 ? 'in_progress' : 'pending' }))
  return { ...said, 'plan-steps': { ...said['plan-steps'], tasks } }
}

// A folder no version was ever kept of, for a command that deletes it.
const LINE = `${'form '.repeat(7)}\n`
const OLD_FORMS = { 'old-forms/SignIn.tsx': LINE.repeat(212), 'old-forms/Reset.tsx': LINE.repeat(96), 'old-forms/styles.css': LINE.repeat(140), 'old-forms/notes.md': LINE.repeat(18) }

// The Agents page with a crew out: two at work, one back with its answer.
const TASKS = { tr: ['Hata sözlerini yaz', 'Eski formu incele', 'Girişin sınamalarını yaz'], en: ['Write the error words', 'Read the old form', 'Write tests for the sign-in'] }
function crew(now: number, tr: boolean): Record<string, Record<string, unknown>> {
  const [write, read, check] = TASKS[tr ? 'tr' : 'en']
  const run = (look: number, description: string | undefined, more: Any) => ({ id: `a${look}`, agentId: `a${look}`, type: 'general-purpose', description, model: 'claude-sonnet-5', look, status: 'running', startedAt: now - 2 * MINUTE, heardAt: now, contextTokens: 48_000, contextMax: 200_000, tokens: 61_000, costUsd: 0.84, steps: 6, round: 1, toolCount: 9, planStep: { subject: STEPS[tr ? 'tr' : 'en'][3], at: 4, of: 6 }, ...more })
  const agents = [
    run(1, write, { lastTool: 'Edit', lastKind: 'edit', lastTarget: 'errors.ts', lastDetail: '/work/src/errors.ts', trade: 'write', lastPlain: tr ? 'errors.ts dosyasını düzenliyor' : 'Editing errors.ts' }),
    run(2, read, { startedAt: now - MINUTE, costUsd: 0.31, toolCount: 4, contextTokens: 22_000, lastTool: 'Read', lastKind: 'read', lastTarget: 'OldForm.tsx', lastDetail: '/work/src/OldForm.tsx', trade: 'read', lastPlain: tr ? 'OldForm.tsx dosyasını okuyor' : 'Reading OldForm.tsx' }),
    run(3, check, { status: 'done', startedAt: now - 6 * MINUTE, endedAt: now - 3 * MINUTE, costUsd: 0.52, trade: 'test', answer: tr ? 'Dört sınama yazdım, dördü de geçiyor.' : 'I wrote four tests, and all four pass.' }),
  ]
  const said = walking(now, tr)
  return { ...said, 'savvy-progress': { ...said['savvy-progress'], agents } }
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

// A long chat whose memory is filling up, its last request just done.
function filling(now: number, tr: boolean, ask: Any): Record<string, Record<string, unknown>> {
  const bars = meters(tr).map((meter, i) => (i === 2 ? { ...meter, left: 24, tone: 'warn' } : meter))
  return { ...quiet(tr), 'savvy-progress': { ...self(now, false), ...card('agents', '', 'idle') }, modz: ended(now, tr), 'hud-pro': { ...card('usage', '', 'idle', { meters: bars, ask }), host: true } }
}

export const SHOTS: Shot[] = [
  { name: 'first-run', isFirstRun: true, isNew: true },
  { name: 'opened', isReal: true, isNew: true },
  { name: 'quiet', says: (_now, tr) => quiet(tr) },
  { name: 'back', says: (now, tr) => ({ ...quiet(tr), 'savvy-progress': { ...self(now, false), ...card('agents', '', 'idle') }, modz: ended(now, tr) }) },
  { name: 'halfway', says: (now, tr) => ({ ...quiet(tr), 'savvy-progress': { ...self(now, false), ...card('agents', '', 'idle') }, 'plan-steps': { hub: { ...plan(now, tr).hub, tone: 'idle', live: undefined } }, modz: ended(now, tr) }) },
  { name: 'failed', says: (now, tr) => ({ ...quiet(tr), 'savvy-progress': { ...self(now, false), ...card('agents', '', 'idle') }, modz: ended(now, tr), 'test-badge': card('tests', tr ? '42 testten 2’si düştü' : '2 of 42 tests failed', 'bad', { ask: { label: tr ? 'Claude düzeltsin' : 'Ask Claude to fix it', text: 'x' } }) }) },
  { name: 'filling', says: (now, tr) => filling(now, tr, { label: tr ? 'Şimdi özetle' : 'Summarize now', act: 'compact', note: tr ? 'Sohbetin hafızası doluyor. Özetleyince yer açılır, sohbet kaldığı yerden sürer.' : 'This chat’s memory is filling up. A summary makes room, and the chat goes on.' }) },
  { name: 'summarizing', says: (now, tr) => filling(now, tr, { label: tr ? 'Özetleniyor…' : 'Summarizing…', act: 'compact', isBusy: true }) },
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
  { name: 'agents', says: crew, presses: ['open-agents'] },
  { name: 'held', isReal: true, holds: 'rm -rf old-forms', files: OLD_FORMS },
  { name: 'usage', says: spent, presses: ['open-usage'] },
  { name: 'usage-open', says: (now, tr) => { const said = spent(now, tr); return { ...said, 'hud-pro': { ...said['hud-pro'], open: ['hud-pace', 'hud-cost', 'cache'] } } }, presses: ['open-usage'] },
  { name: 'settings', says: (_now, tr) => quiet(tr), presses: ['open-modz-settings', 'set-on-modz.openOnStart'] },
  { name: 'customize', says: (_now, tr) => quiet(tr), presses: ['customize'] },
  { name: 'mods', says: (_now, tr) => quiet(tr), presses: ['fold-upkeep', 'open-modz-mods'] },
]
