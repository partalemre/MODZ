// The panel's moments, as the mods' own cards would put them there. Every name and number here is made up.
type Any = any
export type Shot = {
  name: string
  /** What each mod says: its card on the hub, and the values the village and the pages read. */
  says?: (now: number, isTurkish: boolean) => Record<string, Record<string, unknown>>
  /** Every mod runs and says what it says by itself; otherwise only the panel's own runs. */
  isReal?: boolean
  /** Only the panel is installed. */
  isFirstRun?: boolean
  isWorld?: boolean
  /** The first-time card was never put away. */
  isNew?: boolean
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
  'hud-pro': { ...card('usage', tr ? '5 saatlik hak %44 kullanıldı' : '5-hour allowance 44% used', 'idle'), host: true },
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
  { name: 'customize', says: (_now, tr) => quiet(tr), presses: ['customize'] },
]
