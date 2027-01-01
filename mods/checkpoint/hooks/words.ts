// Every word the person reads from checkpoint, in English or in Turkish (MODZ_LANG=tr).
// Read through `words()` when drawing or answering: the language is set at session.start.

import { pick } from './lang'
import type { BigLeft } from '../types'

export type Words = {
  title: string
  ago: (ms: number) => string
  hubDetail: (count: number) => string
  headerMeta: (count: number, ago: string) => string
  emptyLead: string
  emptyRest: string
  turnsSaved: (turns: number) => string
  turn: (number: number) => string
  // A restore point with no turn number.
  saved: string
  beforeUndo: string
  // What a safety snapshot's label starts with; written into git, so every language's prefix is read back.
  safetyPrefix: string
  undo: string
  undoMeta: string
  question: (target: string) => string
  changed: (count: number) => string
  confirm: { label: string; hotkey: string }
  cancel: { label: string; hotkey: string }
  redo: string
  files: (count: number) => string
  // What a turn did beside its files, by the tool kind's glyph (meta.ts): only the kinds a file count leaves unsaid.
  did: Partial<Record<string, string>>
  undone: string
  willDelete: string
  moreFiles: (count: number) => string
  more: (count: number) => string
  toDelete: (count: number) => string
  // Beside the card's +/− counts: what they count.
  linesChanged: string
  summary: (restore: number, remove: number) => string
  checking: string
  undoing: string
  noRepo: string
  alreadyThere: string
  failed: string
  // Said once: a turn whose restore point could not be saved.
  notSaved: string
  // The files changed after the person was asked: nothing was done, the new card asks again.
  planChanged: string
  // An undo that stopped partway: the state before it was saved first, and Redo brings it back.
  failedHalfway: string
  // Lines under the confirm card: what an undo leaves alone, and what else it brings back.
  commitsKept: (count: number) => string
  indexBack: string
  ignoredKept: string
  // Files the point left out for their size, named: the undo does not touch them.
  bigLeft: (big: BigLeft) => string
  // The one line said after old chats' points were dropped at start; `kb` is 0 where the space was not measured.
  retired: (done: { points: number; chats: number; kb: number; days: number }) => string
  restored: (count: number, target: string) => string
  toggled: (isOn: boolean) => string
  toggleLine: string
  paneLine: string
  // A prompt with no words of its own.
  promptFallback: string
}

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

const KB_PER_MB = 1024
const KB_PER_GB = KB_PER_MB * KB_PER_MB

/** `412 MB`, `2.4 GB`; nothing under 1 MB, where the number would say nothing. */
export function sizeText(kb: number, comma = '.'): string {
  if (kb < KB_PER_MB) return ''

  return kb < KB_PER_GB ? `${Math.round(kb / KB_PER_MB)} MB` : `${(kb / KB_PER_GB).toFixed(1).replace('.', comma)} GB`
}

// The first names, then how many more: "a.mp4, b.wav + 3 more".
const namedOf = (big: BigLeft, more: (count: number) => string): string =>
  [big.names.join(', '), big.count > big.names.length ? more(big.count - big.names.length) : ''].filter(Boolean).join(' ')

/** `just now`, `3m ago`, `2h ago`, `1d ago`. */
function agoEn(ms: number): string {
  if (ms < MINUTE) return 'just now'
  if (ms < HOUR) return `${Math.round(ms / MINUTE)}m ago`
  if (ms < DAY) return `${Math.round(ms / HOUR)}h ago`

  return `${Math.round(ms / DAY)}d ago`
}

function agoTr(ms: number): string {
  if (ms < MINUTE) return 'az önce'
  if (ms < HOUR) return `${Math.round(ms / MINUTE)} dk önce`
  if (ms < DAY) return `${Math.round(ms / HOUR)} sa önce`

  return `${Math.round(ms / DAY)} g önce`
}

const EN: Words = {
  title: 'Restore points',
  ago: agoEn,
  hubDetail: count => (count === 1 ? '1 restore point' : `${count} restore points`),
  headerMeta: (count, ago) => `${count} saved · newest ${ago}`,
  emptyLead: 'No restore points yet',
  emptyRest: 'One is saved by itself before the first file change.',
  turnsSaved: turns => `${plural(turns, 'turn', 'turns')} saved`,
  turn: number => `Turn ${number}`,
  saved: 'Restore point',
  beforeUndo: 'Before undo',
  safetyPrefix: 'before undo: ',
  undo: 'Undo',
  undoMeta: 'the current state is saved first',
  question: target => `Go back to before ${target}?`,
  changed: count => `${plural(count, 'file', 'files')} will change`,
  confirm: { label: 'Restore files', hotkey: 'r' },
  cancel: { label: 'Cancel', hotkey: 'c' },
  redo: 'Redo',
  // Counted as each edit is asked for, so one that was refused counts too: the words say worked on, not changed.
  files: count => `worked on ${plural(count, 'file', 'files')}`,
  did: { $: 'ran commands', G: 'used the web', A: 'used helper agents' },
  undone: 'undone',
  willDelete: 'will be deleted',
  moreFiles: count => `+ ${plural(count, 'more file', 'more files')}`,
  more: count => `+ ${count} more`,
  toDelete: count => `${count} to delete`,
  linesChanged: 'lines to add and remove',
  summary: (restore, remove) => [`${plural(restore, 'file', 'files')} will be restored`, remove > 0 ? `${plural(remove, 'new file', 'new files')} will be deleted` : ''].filter(Boolean).join(', ') + '. The current state is saved first.',
  checking: 'Checking…',
  undoing: 'Undoing…',
  noRepo: 'This folder has no version history (git).',
  alreadyThere: 'The files already match this restore point.',
  notSaved: 'Couldn\'t save a restore point: what Claude changes now can\'t be undone from here.',
  failed: 'Couldn\'t undo; the reason is in Claude Code\'s log (debug log).',
  planChanged: 'The files changed after you were asked, so nothing was undone. Check the new count below and press again.',
  failedHalfway: 'The undo stopped partway, so some files may already be back. The state before it was saved first: press Redo to return to it.',
  commitsKept: count => `${plural(count, 'saved version', 'saved versions')} (commits) made since this point stay in the history; the undo shows up as new changes on top.`,
  indexBack: 'Files marked for the next saved version (staged) go back as they were too.',
  ignoredKept: 'Files the project keeps out of its saved versions (such as the secrets file .env) are left as they are.',
  bigLeft: big => `${plural(big.count, 'new file', 'new files')} over ${big.mb} MB ${big.count === 1 ? 'was' : 'were'} not saved at this point, so the undo leaves ${big.count === 1 ? 'it as it is' : 'them as they are'}: ${namedOf(big, count => `+ ${count} more`)}.`,
  retired: done => [`Dropped ${plural(done.points, 'restore point', 'restore points')} of ${plural(done.chats, 'chat', 'chats')} not used for ${done.days} days`, sizeText(done.kb) === '' ? '' : `${sizeText(done.kb)} of disk space freed`].filter(Boolean).join(' · '),
  restored: (count, target) => `Restored ${plural(count, 'file', 'files')} to before ${target}.`,
  toggled: isOn => `restore points ${isOn ? 'on' : 'off'}`,
  toggleLine: 'Quietly saves a restore point before each turn\'s first file change: on/off',
  paneLine: 'Lists the restore points; undoes a turn',
  promptFallback: 'turn',
}

const TR: Words = {
  title: 'Geri dönüş noktaları',
  ago: agoTr,
  hubDetail: count => `${count} geri dönüş noktası`,
  headerMeta: (count, ago) => `${count} nokta · en yenisi ${ago}`,
  emptyLead: 'Henüz geri dönüş noktası yok',
  emptyRest: 'İlk dosya değişikliğinden önce kendiliğinden alınır.',
  turnsSaved: turns => `${turns} tur kayıtlı`,
  turn: number => `Tur ${number}`,
  saved: 'Geri dönüş noktası',
  beforeUndo: 'Geri almadan önce',
  safetyPrefix: 'geri almadan önce: ',
  undo: 'Geri al',
  undoMeta: 'şimdiki hal önce kaydedilir',
  question: target => `${target} öncesine dönülsün mü?`,
  changed: count => `${count} dosya değişecek`,
  confirm: { label: 'Dosyaları geri al', hotkey: 'g' },
  cancel: { label: 'Vazgeç', hotkey: 'v' },
  redo: 'Yinele',
  files: count => `${count} dosyada çalıştı`,
  did: { $: 'komut çalıştırdı', G: 'internete baktı', A: 'yardımcı ajan kullandı' },
  undone: 'geri alındı',
  willDelete: 'silinecek',
  moreFiles: count => `+${count} dosya daha`,
  more: count => `+${count} daha`,
  toDelete: count => `${count} silinecek`,
  linesChanged: 'eklenecek ve silinecek satır',
  summary: (restore, remove) => [`${restore} dosya geri yüklenecek`, remove > 0 ? `${remove} yeni dosya silinecek` : ''].filter(Boolean).join(', ') + '. Önce şimdiki hal kaydedilir.',
  checking: 'Denetleniyor…',
  undoing: 'Geri alınıyor…',
  noRepo: 'Bu klasörün sürüm geçmişi (git) yok.',
  alreadyThere: 'Dosyalar zaten bu noktadaki gibi.',
  notSaved: 'Geri dönüş noktası kaydedilemedi: Claude\'un şimdi yaptığı değişiklikler buradan geri alınamaz.',
  failed: 'Geri alınamadı; nedeni Claude Code günlüğünde (debug log).',
  planChanged: 'Dosyalar size sorulduktan sonra değişti, bu yüzden hiçbir şey geri alınmadı. Aşağıdaki yeni sayıya bakıp yeniden basın.',
  failedHalfway: 'Geri alma yarıda kaldı, bazı dosyalar geri dönmüş olabilir. Önceki durum önceden kaydedildi: ona dönmek için Yinele\'ye basın.',
  commitsKept: count => `Bu noktadan sonraki ${count} kayıt (commit) geçmişte kalır; geri alma bunların üstüne yeni değişiklik olarak görünür.`,
  indexBack: 'Sonraki kayda hazırlanan (staged) dosyalar da eski haline döner.',
  ignoredKept: 'Projenin kayıtlarına almadığı dosyalar (gizli ayar dosyası .env gibi) olduğu gibi kalır.',
  bigLeft: big => `Bu noktada ${big.mb} MB'tan büyük ${big.count} yeni dosya kaydedilmedi, geri alma onlara dokunmaz: ${namedOf(big, count => `+${count} daha`)}.`,
  retired: done => [`${done.days} gündür kullanılmayan ${done.chats} sohbetin ${done.points} geri dönüş noktası silindi`, sizeText(done.kb, ',') === '' ? '' : `${sizeText(done.kb, ',')} yer açıldı`].filter(Boolean).join(' · '),
  restored: (count, target) => `${count} dosya ${target} öncesine döndü.`,
  toggled: isOn => `geri dönüş noktaları ${isOn ? 'açık' : 'kapalı'}`,
  toggleLine: 'Her turun ilk dosya değişikliğinden önce sessizce geri dönüş noktası alır: aç/kapa',
  paneLine: 'Geri dönüş noktalarını listeler; bir turu geri alır',
  promptFallback: 'tur',
}

/** Every language's safety prefix: a label written under one language is still read under another. */
export const SAFETY_PREFIXES = [EN.safetyPrefix, TR.safetyPrefix]

export const words = (): Words => pick({ en: EN, tr: TR })
