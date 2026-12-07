// Every word the hub and the catalog show, in English and in Turkish (MODZ_LANG=tr). Each is read
// through `pick` while drawing, since the language is known only once the session starts.
import { pick } from './kit/lang'
import type { Group, Surface } from './meta'

export type Section = 'work' | 'safety' | 'meter' | 'upkeep'

export type PaneWords = { title: string; hint: string }

// "1 mod" / "3 mods": English counts take an s, Turkish ones never do.
const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

// Beside the shut upkeep fold: what it holds, by name, so the label says more than a count. One name, then how many
// more: two names ("Modlar · Araç bağlantıları") wrapped under the label in a 34-column pane.
const FOLDED_NAMES = 1
const foldedLine = (titles: string[]): string => {
  const rest = titles.length - FOLDED_NAMES

  return `▸ ${titles.slice(0, FOLDED_NAMES).join(' · ')}${rest > 0 ? ` +${rest}` : ''}`
}

const PANES = {
  en: {
    agents: { title: 'Agents', hint: 'Helper agents: who does what, and what they found' },
    files: { title: 'Files', hint: 'Files Claude read and changed' },
    plan: { title: 'Plan', hint: 'The plan: where we are, what comes next' },
    transceiver: { title: 'Team messages', hint: 'Chat rooms with your team (Transceiver)' },
    tests: { title: 'Tests', hint: 'How the last test run went' },
    checkpoints: { title: 'Restore points', hint: 'Take back what a turn changed' },
    replay: { title: 'Watch last turn', hint: 'Step through what the last turn changed in your files' },
    usage: { title: 'Usage', hint: 'How much of your allowance is used, and the cost' },
    effort: { title: 'Thinking level', hint: 'How hard Claude thinks each turn' },
    handoff: { title: 'Note for the next chat', hint: 'A summary carried into a fresh chat when this one fills up' },
    skins: { title: 'Look', hint: 'Theme and colors' },
    'modz-mods': { title: 'Mods', hint: 'Installed mods and whether they work' },
    'modz-links': { title: 'Tool connections', hint: 'Outside tools (MCP): working, waiting or broken' },
    'modz-weight': { title: 'Unused add-ons', hint: 'Installed plugins and skills you never use' },
    'modz-updates': { title: 'Updates', hint: 'New MODZ versions, by hand or automatic' },
  },
  tr: {
    agents: { title: 'Ajanlar', hint: 'Yardımcı ajanlar: kim ne yapıyor, ne buldu' },
    files: { title: 'Dosyalar', hint: "Claude'un okuduğu ve değiştirdiği dosyalar" },
    plan: { title: 'Plan', hint: 'Plan: nerede kaldık, sırada ne var' },
    transceiver: { title: 'Ekip mesajları', hint: 'Ekibinle sohbet odaları (Transceiver)' },
    tests: { title: 'Testler', hint: 'Testlerin son sonucu' },
    checkpoints: { title: 'Geri dönüş noktaları', hint: 'Bir turun yaptıklarını geri al' },
    replay: { title: 'Son turu izle', hint: 'Son turun dosyalarda değiştirdiklerini adım adım göster' },
    usage: { title: 'Kullanım', hint: 'Kullanım hakkının ne kadarı gitti, maliyet' },
    effort: { title: 'Düşünme düzeyi', hint: 'Claude her turda ne kadar derin düşünüyor' },
    handoff: { title: 'Sonraki sohbete not', hint: 'Sohbet dolunca yeni sohbete taşınan özet' },
    skins: { title: 'Görünüm', hint: 'Tema ve renkler' },
    'modz-mods': { title: 'Modlar', hint: 'Kurulu modlar ve çalışıp çalışmadıkları' },
    'modz-links': { title: 'Araç bağlantıları', hint: 'Dış araçlar (MCP): çalışan, bekleyen, bozuk' },
    'modz-weight': { title: 'Kullanılmayan eklentiler', hint: 'Kurulu ama hiç kullanmadığın eklenti ve beceriler' },
    'modz-updates': { title: 'Güncellemeler', hint: 'Yeni MODZ sürümleri: elle ya da otomatik' },
  },
} as const

// A pane the tables do not know keeps its id as its title.
export function paneWords(pane: string): PaneWords {
  const table = pick<Readonly<Record<string, PaneWords>>>(PANES)

  return table[pane] ?? { title: pane, hint: '' }
}

const HUB = {
  en: {
    sections: { work: 'Work', safety: 'Safety', meter: 'Meters & settings', upkeep: 'Upkeep' } as Record<Section, string>,
    idleTitle: 'All quiet',
    idleLine: 'Agents, tests and plans show here when they move.',
    now: 'Now',
    attention: 'Needs you',
    folded: (titles: string[]) => foldedLine(titles),
    open: 'Open',
    openPane: (title: string) => `Open ${title}`,
    unreadable: 'the mod list could not be read',
    updateReady: 'update ready',
    updateToast: 'A new MODZ is out. Open Updates in the modz panel to get it.',
    command: 'Opens the modz hub: agents, files, plan, tests and every mod',
    opened: 'Opened the modz panel.',
    customize: 'Customize',
    done: 'Done',
    up: 'Up',
    hide: 'Hide',
    show: 'Show',
    reset: 'Reset',
    hidden: 'Hidden',
    editLine: 'Move a row up or hide it. Hidden rows wait here.',
    noAnswer: 'did not answer: its panel did not open',
    inBand: (title: string) => `${title} has no panel: its question waits above the message box.`,
    plain: 'plain view: the drawing failed',
    more: (n: number) => `+${n} more`,
    ago: {
      now: 'now',
      seconds: (n: number) => `${n}s`,
      minutes: (n: number) => `${n}m`,
      hours: (h: number, m: number) => `${h}h ${String(m).padStart(2, '0')}m`,
    },
    firstRun: 'Only this panel is installed so far. Every mod you install adds a row here.',
    addMods: 'See the mods to install',
    panel: 'modz panel',
    helpTitle: 'modz: commands and settings',
    helpHub: '/modz opens the hub · /modz help prints this list · /modz check shows what Claude Code answers the mods',
    helpNone: 'No installed mod has a command or an option.',
    helpInstall: 'Not installed:',
    village: {
      alt: "This project's chats",
      thisChat: 'This chat',
      thisChatNamed: (title: string) => `This chat: ${title}`,
      thisChatTag: 'this chat',
      helperLine: (name: string, title: string) => (title === '' ? `↳ ${name}` : `↳ ${name}: ${title}`),
      moreHelpers: (n: number) => `+${n} more`,
      otherChat: 'Another chat',
      states: { working: 'At work', waiting: 'Waiting for you', idle: 'Resting' } as Record<'working' | 'waiting' | 'idle', string>,
      step: (n: number, m: number, subject: string) => `Step ${n}/${m}: ${subject}`,
      chats: (n: number) => `${n} chats`,
      working: (n: number) => `${n} at work`,
      waiting: (n: number) => `${n} waiting for you`,
      seeChats: 'See the chats',
    },
  },
  tr: {
    sections: { work: 'Çalışma', safety: 'Güvence', meter: 'Ölçüm ve ayarlar', upkeep: 'Bakım' } as Record<Section, string>,
    idleTitle: 'Sakin',
    idleLine: 'Ajan, test ya da plan hareketlenince burada görünür.',
    now: 'Şu an',
    attention: 'Seni bekleyenler',
    folded: (titles: string[]) => foldedLine(titles),
    open: 'Aç',
    openPane: (title: string) => `${title} panelini aç`,
    unreadable: 'mod listesi okunamadı',
    updateReady: 'güncelleme var',
    updateToast: "MODZ'un yeni sürümü çıktı. Almak için modz panelinde Güncellemeler'i aç.",
    command: 'modz ana panelini açar: ajanlar, dosyalar, plan, testler ve tüm modlar',
    opened: 'modz paneli açıldı.',
    customize: 'Düzenle',
    done: 'Bitti',
    up: 'Yukarı',
    hide: 'Gizle',
    show: 'Göster',
    reset: 'Sıfırla',
    hidden: 'Gizli',
    editLine: 'Bir satırı yukarı taşı ya da gizle. Gizlenenler burada bekler.',
    noAnswer: 'yanıt vermedi: paneli açılmadı',
    inBand: (title: string) => `${title} modunun paneli yok: sorusu mesaj kutusunun üstünde bekliyor.`,
    plain: 'düz görünüm: çizim başarısız',
    more: (n: number) => `+${n} tane daha`,
    ago: {
      now: 'şimdi',
      seconds: (n: number) => `${n} sn`,
      minutes: (n: number) => `${n} dk`,
      hours: (h: number, m: number) => `${h} sa ${String(m).padStart(2, '0')} dk`,
    },
    firstRun: 'Şimdilik yalnız bu panel kurulu. Kurduğun her mod buraya bir satır ekler.',
    addMods: 'Kurulacak modları gör',
    panel: 'modz paneli',
    helpTitle: 'modz: komutlar ve ayarlar',
    helpHub: "/modz ana paneli açar · /modz help bu listeyi yazar · /modz check modların Claude Code'dan aldığı cevapları gösterir",
    helpNone: 'Kurulu hiçbir modun komutu ya da seçeneği yok.',
    helpInstall: 'Kurulu değil:',
    village: {
      alt: 'Bu projenin sohbetleri',
      thisChat: 'Bu sohbet',
      thisChatNamed: (title: string) => `Bu sohbet: ${title}`,
      thisChatTag: 'bu sohbet',
      helperLine: (name: string, title: string) => (title === '' ? `↳ ${name}` : `↳ ${name}: ${title}`),
      moreHelpers: (n: number) => `+${n} daha`,
      otherChat: 'Başka bir sohbet',
      states: { working: 'Çalışıyor', waiting: 'Seni bekliyor', idle: 'Dinleniyor' } as Record<'working' | 'waiting' | 'idle', string>,
      step: (n: number, m: number, subject: string) => `Adım ${n}/${m}: ${subject}`,
      chats: (n: number) => `${n} sohbet`,
      working: (n: number) => `${n} çalışıyor`,
      waiting: (n: number) => `${n} seni bekliyor`,
      seeChats: 'Sohbetleri gör',
    },
  },
}

export const hubWords = () => pick(HUB)

// The word beside a row that is still being tried out.
export const badgeWord = (): string => pick({ en: 'Beta', tr: 'Deneme' })

const CATALOG = {
  en: {
    groups: { look: 'Look', safety: 'Safety', meter: 'Meter', flow: 'Flow', other: 'Other' } as Record<Group, string>,
    surfaces: { desktop: 'desktop', terminal: 'terminal' } as Record<Surface, string>,
    allMods: 'All mods',
    mods: (n: number) => count(n, 'mod', 'mods'),
    allOn: 'all on',
    on: (n: number) => `${n} on`,
    unknown: (n: number) => `${n} not installed`,
    allHealthy: 'all healthy',
    broken: (n: number) => `${n} broken`,
    brokenWord: 'broken',
    offWord: 'off',
    stateUnknown: 'not installed',
    from: (upstream: string) => `from ${upstream}`,
    unreadable: 'its settings file (plugin.json) could not be read',
    invalid: 'its line in the mod list is broken',
    remote: 'kept in its own project',
    entry: (n: number) => `entry ${n}`,
    emptyTitle: 'The mod list could not be read',
    emptyLine: 'The list file (marketplace.json) is missing or lists no mods.',
    install: 'Not installed',
    lead: 'The mods installed here: each adds one thing to Claude Code. A red line means that mod is not working.',
    installLine: 'Paste a line into the message box to install that mod.',
    copy: 'Copy',
    copied: 'Copied. Paste it into the message box.',
    notCopied: 'Could not copy; select the line instead.',
    options: (keys: string) => `Options under /plugin: ${keys}`,
  },
  tr: {
    groups: { look: 'Görünüm', safety: 'Koruma', meter: 'Ölçüm', flow: 'Akış', other: 'Diğer' } as Record<Group, string>,
    surfaces: { desktop: 'masaüstü', terminal: 'terminal' } as Record<Surface, string>,
    allMods: 'Tüm modlar',
    mods: (n: number) => `${n} mod`,
    allOn: 'hepsi açık',
    on: (n: number) => `${n} açık`,
    unknown: (n: number) => `${n} kurulu değil`,
    allHealthy: 'hepsi sağlıklı',
    broken: (n: number) => `${n} sorunlu`,
    brokenWord: 'sorunlu',
    offWord: 'kapalı',
    stateUnknown: 'kurulu değil',
    from: (upstream: string) => `asıl: ${upstream}`,
    unreadable: 'ayar dosyası (plugin.json) okunamadı',
    invalid: 'mod listesindeki satırı bozuk',
    remote: 'kendi projesinde tutuluyor',
    entry: (n: number) => `satır ${n}`,
    emptyTitle: 'Mod listesi okunamadı',
    emptyLine: 'Liste dosyası (marketplace.json) bulunamadı ya da içinde mod yok.',
    install: 'Kurulu değil',
    lead: "Burada kurulu modlar: her biri Claude Code'a bir özellik ekler. Kırmızı satır, o modun çalışmadığını söyler.",
    installLine: 'Bir satırı mesaj kutusuna yapıştır; o mod kurulur.',
    copy: 'Kopyala',
    copied: 'Kopyalandı. Mesaj kutusuna yapıştır.',
    notCopied: 'Kopyalanamadı; satırı seçip kopyala.',
    options: (keys: string) => `/plugin altındaki seçenekler: ${keys}`,
  },
}

export const catalogWords = () => pick(CATALOG)

// Where a mod draws and where it comes from, as the catalog's quiet line says it.
export function placeLine(mod: { surfaces: Surface[]; upstream: string | null }): string {
  const words = catalogWords()
  const source = mod.upstream === null ? 'modz' : words.from(mod.upstream)

  return `${mod.surfaces.map(surface => words.surfaces[surface]).join(' · ')} · ${source}`
}
