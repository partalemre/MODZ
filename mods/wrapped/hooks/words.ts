import { lang, pick } from './kit/lang'
import type { FileLook } from './kinds'
import type { Persona, ProjectKind, Wrapped } from '../types'

// Every word the mod shows, in both languages.

const THOUSAND = 1000
const MILLION = 1_000_000

// One decimal, with the comma Turkish writes for it ("1,5k"; "1.5k" reads as fifteen hundred there).
const tenths = (value: number): string => value.toFixed(1).replace(/\.0$/, '').replace('.', lang() === 'tr' ? ',' : '.')

// The unit is picked after rounding, so 999,600 reads "1M", never "1000k".
export function compact(value: number): string {
  if (value >= MILLION - THOUSAND / 2) return `${tenths(value / MILLION)}M`
  if (value >= 10 * THOUSAND) return `${Math.round(value / THOUSAND)}k`
  if (value >= THOUSAND) return `${tenths(value / THOUSAND)}k`

  return String(Math.round(value))
}

// "1 prompt", "3 prompts", "12k prompts": the short count with its word in the right number (English).
export const some = (value: number, one: string, other: string): string => `${compact(value)} ${noun(value, one, other)}`

// The word alone, for a label drawn apart from its number: "1" over "active day", "3" over "active days".
export const noun = (value: number, one: string, other: string): string => (Math.round(value) === 1 ? one : other)

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
}

// `2026-10-09` → `Oct 9` / `9 Eki`.
export function shortDay(day: string): string {
  const [, month, date] = day.split('-')
  const name = pick(MONTHS)[Number(month) - 1] ?? ''

  return pick({ en: `${name} ${Number(date)}`, tr: `${Number(date)} ${name}` })
}

const PERSONAS: Record<Persona, { en: [string, string]; tr: [string, string] }> = {
  commander: {
    en: ['The Commander', 'I rarely go alone. I send helper agents.'],
    tr: ['Komutan', 'Tek başıma gitmiyorum. Yardımcı ajan gönderiyorum.'],
  },
  owl: {
    en: ['The Night Owl', 'My best work starts after midnight.'],
    tr: ['Gece Kuşu', 'En iyi işlerim gece yarısından sonra başlıyor.'],
  },
  marathoner: {
    en: ['The Marathoner', 'I stay in one chat until it is done.'],
    tr: ['Maratoncu', 'Bir sohbete girince iş bitmeden çıkmıyorum.'],
  },
  director: {
    en: ['The Director', 'Cut. Again. My hand stays on the stop button.'],
    tr: ['Yönetmen', 'Kestik, baştan. Elim hep durdur düğmesinde.'],
  },
  sprinter: {
    en: ['The Sprinter', 'Ask, get it, close the chat. Next.'],
    tr: ['Kısa Mesafeci', 'Sor, al, sohbeti kapat. Sıradaki.'],
  },
  builder: {
    en: ['The Builder', 'Steady chats, steady work. Things get shipped.'],
    tr: ['Yapıcı', 'Düzenli sohbet, düzenli iş. Bir şeyler çıkıyor.'],
  },
}

export const personaName = (persona: Persona): string => pick(PERSONAS[persona])[0]
export const personaLine = (persona: Persona): string => pick(PERSONAS[persona])[1]

const hourText = (hour: number): string => `${String(hour).padStart(2, '0')}:00`

const longMonths = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
}

// `2026-10` → `October` / `Ekim`.
export const monthName = (month: string): string => pick(longMonths)[Number(month.split('-')[1]) - 1] ?? month

// `2026-11-04` → `4 Nov 2026` / `4 Kasım 2026`: a day as a person writes it.
export const dayText = (day: string): string => {
  const [year, month, date] = day.split('-')

  return `${Number(date)} ${pick({ en: MONTHS.en, tr: longMonths.tr })[Number(month) - 1] ?? month} ${year}`
}

// `2026-10` → `Oct` / `Eki`.
export const shortMonth = (month: string): string => pick(MONTHS)[Number(month.split('-')[1]) - 1] ?? month

export const words = () =>
  pick({
    en: {
      agentsTitle: 'Helper agents',
      ownAgent: (nth: number): string => (nth === 1 ? 'Your own agent' : `Your own agent ${nth}`),
      agentsLine: (runs: number, tools: number) => `${some(runs, 'helper agent', 'helper agents')}, ${some(tools, 'tool call', 'tool calls')}`,
      agentRun: (runs: number) => `${some(runs, 'run', 'runs')}`,
      agentMeta: (tools: number, tokens: number) => `${some(tools, 'tool', 'tools')} · ${some(tokens, 'token', 'tokens')}`,
      monthsTitle: 'Month by month',
      monthMeta: (prompts: number, runs: number) => `${some(prompts, 'prompt', 'prompts')} · ${some(runs, 'helper agent', 'helper agents')}`,
      projectKind: (kind: ProjectKind): string => ({ claude: 'Claude tool', game: 'Game', mobile: 'Mobile app', web: 'Web app', tool: 'Code tool', writing: 'Research', other: 'Project' })[kind],
      fileKind: ({ kind, language }: FileLook): string => (language !== null ? `${language} file` : { test: 'Test file', agent: 'Agent instructions', doc: 'Document', config: 'Settings file', style: 'Stylesheet', data: 'Data file', script: 'Shell script', code: 'Code file' }[kind]),
      filmMake: 'Make the video',
      filmMaking: (made: number, total: number) => `Making the video: ${made}/${total} frames…`,
      filmReady: (path: string) => `Video saved: ${path}`,
      filmFailed: (reason: string) => `No video: ${reason}`,
      filmNoFfmpeg: 'ffmpeg is needed (brew install ffmpeg); macOS draws the frames.',
      paneTitle: 'Wrapped',
      // The page's name beside "‹ modz", in plain words.
      pageTitle: 'Wrapped',
      commandHelp: (canFilm: boolean) => `Your year with Claude Code: a card${canFilm ? ' and a video' : ' to share'}. /wrapped 2025 picks a year`,
      hubHint: 'Your year with Claude Code on one card',
      hubDetail: (w: Wrapped) => `${w.year}: ${personaName(w.persona)}, ${some(w.prompts, 'prompt', 'prompts')}`,
      opened: 'Wrapped pane opened.',
      busy: (year: number) => `Still reading ${year}: ask for another year when it is done.`,
      badYear: 'Give a year like 2026, or nothing for this one.',
      reading: (year: number) => `Reading your ${year} transcripts…`,
      readingHint: 'A few minutes at most on a big archive. You can keep working.',
      idle: 'Nothing read yet.',
      empty: (year: number) => `No prompts from ${year} in the transcripts on this machine.`,
      emptyHint: 'Claude Code removes old transcripts after 30 days unless cleanupPeriodDays in settings keeps them.',
      failed: 'The transcripts could not be read',
      noRoot: 'Their folder is not known yet: send a prompt, then try again.',
      title: (year: number) => `My ${year} with Claude Code`,
      range: (w: Wrapped) => `${shortDay(w.firstDay)} to ${shortDay(w.lastDay)}, from the transcripts on my machine`,
      prompts: (count: number): string => noun(count, 'prompt', 'prompts'),
      sessions: (count: number): string => noun(count, 'chat', 'chats'),
      activeDays: (count: number): string => noun(count, 'active day', 'active days'),
      streak: 'day streak',
      linesAdded: 'lines added',
      apiValue: 'at API prices',
      rightRow: 'Claude said I was right',
      rightValue: (count: number) => `${some(count, 'time', 'times')}`,
      stopsRow: 'I stopped Claude',
      stopsValue: (count: number) => `${some(count, 'time', 'times')}`,
      hourRow: 'Busiest hour',
      hourValue: hourText,
      nightRow: 'Prompts after midnight',
      percent: (value: number) => `${value}%`,
      toolRow: 'Favorite tool',
      toolValue: (name: string, count: number) => `${name}, ${some(count, 'time', 'times')}`,
      novelsRow: 'Claude wrote about',
      novelsValue: (count: number) => `${some(count, 'novel', 'novels')}`,
      fileRow: 'Most-edited file',
      fileValue: (name: string, count: number) => `${name}, ${some(count, 'edit', 'edits')}`,
      projectRow: 'Top project',
      projectValue: (name: string, count: number) => `${name}, ${some(count, 'prompt', 'prompts')}`,
      chatRow: 'Longest chat',
      chatValue: (count: number) => `${some(count, 'prompt', 'prompts')}`,
      made: 'made with MODZ',
      names: 'Real names',
      namesOn: 'shown',
      namesOff: 'hidden',
      readAgain: 'Read again',
      readAt: (when: string) => `Read on ${when}.`,
    },
    tr: {
      agentsTitle: 'Yardımcı ajanlar',
      ownAgent: (nth: number): string => (nth === 1 ? 'Kendi ajanın' : `Kendi ajanın ${nth}`),
      agentsLine: (runs: number, tools: number) => `${compact(runs)} yardımcı ajan, ${compact(tools)} araç çağrısı`,
      agentRun: (runs: number) => `${compact(runs)} kez`,
      agentMeta: (tools: number, tokens: number) => `${compact(tools)} araç · ${compact(tokens)} token`,
      monthsTitle: 'Ay ay',
      monthMeta: (prompts: number, runs: number) => `${compact(prompts)} mesaj · ${compact(runs)} yardımcı ajan`,
      projectKind: (kind: ProjectKind): string => ({ claude: 'Claude aracı', game: 'Oyun', mobile: 'Mobil uygulama', web: 'Web uygulaması', tool: 'Kod aracı', writing: 'Araştırma', other: 'Proje' })[kind],
      fileKind: ({ kind, language }: FileLook): string => (language !== null ? `${language} dosyası` : { test: 'Test dosyası', agent: 'Ajan talimatı', doc: 'Doküman', config: 'Ayar dosyası', style: 'Stil dosyası', data: 'Veri dosyası', script: 'Kabuk betiği', code: 'Kod dosyası' }[kind]),
      filmMake: 'Video yap',
      filmMaking: (made: number, total: number) => `Video yapılıyor: ${made}/${total} kare…`,
      filmReady: (path: string) => `Video kaydedildi: ${path}`,
      filmFailed: (reason: string) => `Video yok: ${reason}`,
      filmNoFfmpeg: 'ffmpeg gerekiyor (brew install ffmpeg); kareleri macOS çiziyor.',
      paneTitle: 'Yıl özeti',
      pageTitle: 'Yıl özeti',
      commandHelp: (canFilm: boolean) => `Claude Code ile yılın: ${canFilm ? 'kart ve video' : 'paylaşılacak bir kart'}. /wrapped 2025 başka bir yılı seçer`,
      hubHint: 'Claude Code ile yılın tek kartta',
      hubDetail: (w: Wrapped) => `${w.year}: ${personaName(w.persona)}, ${compact(w.prompts)} mesaj`,
      opened: 'Wrapped paneli açıldı.',
      busy: (year: number) => `${year} yılı hâlâ okunuyor: bitince başka bir yılı iste.`,
      badYear: 'Yılı 2026 gibi yaz; bu yıl için boş bırak.',
      reading: (year: number) => `${year} yılının kayıtları okunuyor…`,
      readingHint: 'Büyük arşivde en fazla birkaç dakika sürer. Çalışmaya devam edebilirsin.',
      idle: 'Henüz okunmadı.',
      empty: (year: number) => `Bu makinedeki kayıtlarda ${year} yılına ait mesaj yok.`,
      emptyHint: "Claude Code eski kayıtları 30 gün sonra siler; ayarlardaki cleanupPeriodDays bunu uzatır.",
      failed: 'Kayıtlar okunamadı',
      noRoot: 'Klasörleri henüz bilinmiyor: bir mesaj gönderip yeniden dene.',
      title: (year: number) => `Claude Code ile ${year} yılım`,
      range: (w: Wrapped) => `${shortDay(w.firstDay)} – ${shortDay(w.lastDay)}, makinemdeki kayıtlardan`,
      prompts: (_count: number): string => 'mesaj',
      sessions: (_count: number): string => 'sohbet',
      activeDays: (_count: number): string => 'aktif gün',
      streak: 'gün üst üste',
      linesAdded: 'satır eklendi',
      apiValue: 'API fiyatıyla',
      rightRow: 'Claude bana hak verdi',
      rightValue: (count: number) => `${compact(count)} kez`,
      stopsRow: "Claude'u durdurdum",
      stopsValue: (count: number) => `${compact(count)} kez`,
      hourRow: 'En yoğun saat',
      hourValue: hourText,
      nightRow: 'Gece yarısından sonra',
      percent: (value: number) => `%${value}`,
      toolRow: 'En sevilen araç',
      toolValue: (name: string, count: number) => `${name}, ${compact(count)} kez`,
      novelsRow: 'Claude şu kadar yazdı',
      novelsValue: (count: number) => `${compact(count)} roman`,
      fileRow: 'En çok düzenlenen dosya',
      fileValue: (name: string, count: number) => `${name}, ${compact(count)} düzenleme`,
      projectRow: 'Başlıca proje',
      projectValue: (name: string, count: number) => `${name}, ${compact(count)} mesaj`,
      chatRow: 'En uzun sohbet',
      chatValue: (count: number) => `${compact(count)} mesaj`,
      made: "MODZ ile yapıldı",
      names: 'Gerçek adlar',
      namesOn: 'görünüyor',
      namesOff: 'gizli',
      readAgain: 'Yeniden oku',
      readAt: (when: string) => `${when} günü okundu.`,
    },
  })
