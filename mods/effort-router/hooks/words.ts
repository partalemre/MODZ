// Every word the person reads from effort-router, in English or in Turkish (MODZ_LANG=tr).
// Read through `words()` when drawing or answering: the language is set at session.start.
import type { EffortMode, RouteClass } from '../types'
import { pick } from './kit/lang'

export type Words = {
  title: string
  hint: string
  command: string
  modeLabel: string
  modeName: Record<EffortMode, string>
  modeLine: Record<EffortMode, string>
  // How the small model judged the message, under its own column heading; `looked` says it where no heading is.
  className: Record<RouteClass, string>
  classHead: string
  looked: (cls: string) => string
  // The column headings of the wide list.
  messageHead: string
  levelHead: string
  modelHead: string
  // The engine's effort levels in the words every MODZ mod uses for them (savvy-progress lang-*.ts `efforts`).
  level: Record<string, string>
  unjudged: string
  noTurns: string
  waiting: string
  continuation: string
  // How many of the last `window` turns went at the newest one's level.
  sameIn: (count: number, window: number) => string
  recentTurns: string
  latest: (effort: string, model: string) => string
  lowered: (from: string) => string
  // The band's line after a lowered turn, and its button.
  loweredBand: (sent: string, asked: string) => string
  resend: string
  ago: (ms: number) => string
  off: string
}

const MIN = 60_000
const HOUR = 60 * MIN

const agoOf = (units: { now: string; min: string; hour: string }) => (ms: number): string => {
  if (ms < MIN) return units.now
  if (ms < HOUR) return `${Math.floor(ms / MIN)} ${units.min}`

  return `${Math.floor(ms / HOUR)} ${units.hour}`
}

const EN: Words = {
  title: 'Thinking level',
  hint: 'How hard Claude thought each turn, and the model',
  command: 'Open the Thinking level panel: how hard Claude thought on each turn (effort) and which model answered',
  modeLabel: 'Mode',
  modeName: { show: 'Show only', auto: 'Auto', off: 'Off' },
  modeLine: {
    show: 'Shows the thinking level each turn was sent with. Uses no tokens.',
    auto: 'Simple messages go with light thinking; the rest keep your setting. A small model (Haiku) reads each message to decide: one call per message.',
    off: 'The thinking level is neither shown nor changed.',
  },
  className: { light: 'simple', normal: 'usual', deep: 'hard' },
  classHead: 'Looked',
  looked: cls => `looked ${cls}`,
  messageHead: 'Message',
  levelHead: 'Thinking level',
  modelHead: 'Model',
  level: { low: 'light thinking', medium: 'medium thinking', high: 'deep thinking', xhigh: 'very deep thinking', max: 'deepest thinking' },
  unjudged: '—',
  noTurns: 'No turns yet',
  waiting: 'The next turn shows here.',
  continuation: '(no message)',
  sameIn: (count, window) => `${count} of the last ${window}`,
  recentTurns: 'Recent turns',
  latest: (effort, model) => `${effort} · ${model}`,
  lowered: from => `yours: ${from}`,
  loweredBand: (sent, asked) => `Sent with ${sent} (yours: ${asked}): it looked simple`,
  resend: 'Send again at your level',
  ago: agoOf({ now: 'now', min: 'min', hour: 'h' }),
  off: 'off',
}

const TR: Words = {
  title: 'Düşünme düzeyi',
  hint: 'Claude her turda ne kadar düşündü, hangi model',
  command: 'Düşünme düzeyi panelini aç: Claude her turda ne kadar düşündü (effort) ve hangi model yanıtladı',
  modeLabel: 'Kip',
  modeName: { show: 'Yalnızca göster', auto: 'Otomatik', off: 'Kapalı' },
  modeLine: {
    show: 'Her turun hangi düşünme düzeyiyle gittiğini gösterir. Token harcamaz.',
    auto: 'Basit mesajlar az düşünmeyle gider; gerisi senin ayarında kalır. Karar için küçük bir model (Haiku) her mesajı okur: mesaj başına bir çağrı.',
    off: 'Düşünme düzeyi ne gösterilir ne değiştirilir.',
  },
  className: { light: 'basit', normal: 'olağan', deep: 'zor' },
  classHead: 'Göründü',
  looked: cls => `${cls} göründü`,
  messageHead: 'Mesaj',
  levelHead: 'Düşünme düzeyi',
  modelHead: 'Model',
  level: { low: 'az düşünme', medium: 'orta düşünme', high: 'derin düşünme', xhigh: 'çok derin düşünme', max: 'en derin düşünme' },
  unjudged: '—',
  noTurns: 'Henüz tur yok',
  waiting: 'Sıradaki tur burada görünür.',
  continuation: '(mesaj yok)',
  sameIn: (count, window) => `son ${window} turda ${count} kez`,
  recentTurns: 'Son turlar',
  latest: (effort, model) => `${effort} · ${model}`,
  lowered: from => `${from} yerine`,
  loweredBand: (sent, asked) => `Gönderildi: ${sent} (seninki: ${asked}), basit göründü`,
  resend: 'Kendi düzeyinle yeniden gönder',
  ago: agoOf({ now: 'şimdi', min: 'dk', hour: 'sa' }),
  off: 'kapalı',
}

export const words = (): Words => pick({ en: EN, tr: TR })
