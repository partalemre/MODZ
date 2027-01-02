// Every word the hub and the catalog show, in English and in Turkish (MODZ_LANG=tr). Each is read
// through `pick` while drawing, since the language is known only once the session starts.
import { pick } from './kit/lang'
import type { Group, Surface } from './meta'

export type Section = 'work' | 'safety' | 'meter' | 'upkeep'

export type PaneWords = { title: string; hint: string }

// "1 mod" / "3 mods": English counts take an s, Turkish ones never do.
const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

// Beside the shut upkeep fold: what it holds, by name, so the label says more than a count. One name, then how many
// pages more, in words: two names ("Modlar · Araç bağlantıları") wrapped under the label in a 34-column pane.
const FOLDED_NAMES = 1
const foldedLine = (titles: string[], more: (n: number) => string): string => {
  const rest = titles.length - FOLDED_NAMES

  return `▸ ${titles.slice(0, FOLDED_NAMES).join(' · ')}${rest > 0 ? more(rest) : ''}`
}

// Each hint stands on one line of the panel as the app opens it (365 px, about 42 letters): a wrapped one made the list
// a screen longer than the laptop's window.
const PANES = {
  en: {
    agents: { title: 'Agents', hint: 'Who is helping, and what they found' },
    files: { title: 'Files', hint: 'Files Claude read and changed' },
    plan: { title: 'Plan', hint: 'Where we are, what comes next' },
    transceiver: { title: 'Team messages', hint: 'Chat rooms with your team (Transceiver)' },
    tests: { title: 'Tests', hint: 'How the last test run went' },
    checkpoints: { title: 'Restore points', hint: 'Take back what a turn changed' },
    replay: { title: 'Watch last turn', hint: 'What the last turn changed, step by step' },
    usage: { title: 'Usage', hint: 'Your allowance so far, and the cost' },
    effort: { title: 'Thinking level', hint: 'How hard Claude thinks each turn' },
    handoff: { title: 'Note for the next chat', hint: 'Carries a summary into a fresh chat' },
    skins: { title: 'Look', hint: 'Theme and colors' },
    'modz-settings': { title: 'Settings', hint: 'Notifications, plain words, this panel' },
    'modz-mods': { title: 'Mods', hint: 'Installed mods and whether they work' },
    'modz-links': { title: 'Tool connections', hint: 'Outside tools (MCP) and their state' },
    'modz-weight': { title: 'Unused add-ons', hint: 'Installed, but never used' },
    'modz-updates': { title: 'Updates', hint: 'New MODZ versions, by hand or automatic' },
  },
  tr: {
    agents: { title: 'Ajanlar', hint: 'Yardımcılar: kim ne yapıyor, ne buldu' },
    files: { title: 'Dosyalar', hint: 'Okunan ve değişen dosyalar' },
    plan: { title: 'Plan', hint: 'Nerede kaldık, sırada ne var' },
    transceiver: { title: 'Ekip mesajları', hint: 'Ekibinle sohbet odaları (Transceiver)' },
    tests: { title: 'Testler', hint: 'Testlerin son sonucu' },
    checkpoints: { title: 'Geri dönüş noktaları', hint: 'Bir turun yaptıklarını geri al' },
    replay: { title: 'Son turu izle', hint: 'Son turda ne değişti, adım adım' },
    usage: { title: 'Kullanım', hint: 'Hakkının ne kadarı gitti, maliyeti' },
    effort: { title: 'Düşünme düzeyi', hint: 'Claude her turda ne kadar derin düşünüyor' },
    handoff: { title: 'Sonraki sohbete not', hint: 'Yeni sohbete taşınan özet' },
    skins: { title: 'Görünüm', hint: 'Tema ve renkler' },
    'modz-settings': { title: 'Ayarlar', hint: 'Bildirimler, anlatım ve bu panel' },
    'modz-mods': { title: 'Modlar', hint: 'Kurulu modlar ve çalışıp çalışmadıkları' },
    'modz-links': { title: 'Araç bağlantıları', hint: 'Dış araçlar (MCP) ve durumları' },
    'modz-weight': { title: 'Kullanılmayan eklentiler', hint: 'Kurulu ama hiç kullanılmamış' },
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
    lead: {
      answer: 'Claude is waiting for your answer',
      answerLine: 'Its question stands in the chat.',
      waiting: (n: number) => (n === 1 ? '1 thing needs you' : `${n} things need you`),
      alsoWorking: 'Claude keeps working meanwhile.',
      working: 'Claude is working',
      helpers: 'Helper agents are working',
      nothingAsked: 'Nothing is needed from you now.',
      elsewhere: (n: number) => (n === 1 ? 'Another chat is waiting for you.' : `${n} other chats are waiting for you.`),
      openChat: (title: string) => `Go to “${title}”`,
      finished: 'The plan is done',
      finishedLine: (total: number) => (total === 1 ? 'Its one step is finished.' : `All ${total} of its steps are finished.`),
      quiet: 'Claude is ready',
      quietLine: 'Write what you want in the message box.',
      yourTurn: 'Your turn',
      carryOn: 'Carry on',
      carryOnText: 'Carry on with the plan from where you left off.',
      steps: (done: number, total: number) => (done === 0 ? `A plan of ${count(total, 'step', 'steps')}, none finished yet` : `${done} of ${count(total, 'step', 'steps')} done, ${total - done} to go`),
    },
    intro: {
      title: 'What this panel is for',
      lines: ['The top line says what Claude is doing and whether it needs you.', 'Press a name to open its page; “‹ modz” brings you back here.'],
      undo: 'If something goes wrong, Restore points takes it back.',
      view: 'Look can put a living shore behind the chat.',
      pickView: 'Choose a view',
      done: 'Got it',
    },
    recent: {
      title: 'Your last request',
      ended: {
        answer: (when: string) => `Claude finished · ${when}`,
        stopped: (when: string) => `You stopped it halfway · ${when}`,
        failed: (when: string) => `It broke off halfway · ${when}`,
      },
      changed: (n: number) => `${count(n, 'file', 'files')} changed`,
      moreFiles: (n: number) => `and ${count(n, 'more file', 'more files')}`,
      watch: 'See what changed',
      undo: 'Take it back',
    },
    left: (percent: number) => `${percent}% left`,
    now: 'Now',
    attention: 'Needs you',
    folded: (titles: string[]) => foldedLine(titles, n => ` and ${count(n, 'more page', 'more pages')}`),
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
    fallen: { said: 'This page could not be drawn just now.', next: 'It is tried again by itself in a moment. Your work is not affected.', again: 'Try again' },
    more: (n: number) => `+${n} more`,
    ago: {
      now: 'now',
      seconds: (n: number) => `${n}s`,
      minutes: (n: number) => `${n}m`,
      hours: (h: number, m: number) => `${h}h ${String(m).padStart(2, '0')}m`,
    },
    firstRun: 'Only this panel is installed so far. Every mod you install adds a row here: what Claude is doing, what it needs from you, how much allowance is left.',
    addMods: 'See the mods to install',
    starter: {
      title: 'One line brings the rest',
      line: 'Only this panel is installed so far. The starter set adds your helpers at work, the plan, the files, your usage, a living shore and three safety nets.',
      desktop: 'Copy it, paste it into the message box and send: Claude installs the set. Then open a new chat.',
      terminal: 'Paste this line into the message box and press Enter. Then start a new session.',
      copy: 'Copy the line',
      oneByOne: 'Pick one by one',
    },
    panel: 'modz panel',
    helpTitle: 'modz: commands and settings',
    helpHub: '/modz opens the hub · /modz help prints this list · /modz check shows what Claude Code answers the mods',
    helpNone: 'No installed mod has a command or an option.',
    helpInstall: 'Not installed (type a line in a terminal, or ask Claude to run it):',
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
      notOpened: 'The chat could not be opened from here.',
    },
  },
  tr: {
    sections: { work: 'Çalışma', safety: 'Güvence', meter: 'Ölçüm ve ayarlar', upkeep: 'Bakım' } as Record<Section, string>,
    idleTitle: 'Sakin',
    lead: {
      answer: 'Claude senden cevap bekliyor',
      answerLine: 'Sorusu sohbette duruyor.',
      waiting: (n: number) => `${n} şey seni bekliyor`,
      alsoWorking: 'Claude bu arada çalışmayı sürdürüyor.',
      working: 'Claude çalışıyor',
      helpers: 'Yardımcı ajanlar çalışıyor',
      nothingAsked: 'Şu an senden bir şey beklenmiyor.',
      elsewhere: (n: number) => (n === 1 ? 'Başka bir sohbet seni bekliyor.' : `Başka ${n} sohbet seni bekliyor.`),
      openChat: (title: string) => `“${title}” sohbetine geç`,
      finished: 'Plan bitti',
      finishedLine: (total: number) => (total === 1 ? 'Tek adımı da tamam.' : `${total} adımın hepsi tamam.`),
      quiet: 'Claude hazır',
      quietLine: 'Ne istediğini mesaj kutusuna yaz.',
      yourTurn: 'Sıra sende',
      carryOn: 'Devam et',
      carryOnText: 'Plana kaldığın yerden devam et.',
      steps: (done: number, total: number) => (done === 0 ? `Planda ${total} adım var, henüz biten yok` : `${total} adımdan ${done} tanesi bitti, ${total - done} adım kaldı`),
    },
    intro: {
      title: 'Bu panel ne işe yarar?',
      lines: ['En üstteki cümle, Claude ne yapıyor ve senden bir şey bekliyor mu, onu söyler.', 'Bir adın üstüne bas, sayfası açılır; “‹ modz” seni buraya getirir.'],
      undo: 'Bir şey ters giderse Geri dönüş noktaları ile geri alırsın.',
      view: 'Görünüm, sohbetin arkasına yaşayan bir kıyı koyabilir.',
      pickView: 'Manzara seç',
      done: 'Anladım',
    },
    recent: {
      title: 'Son isteğin',
      ended: {
        answer: (when: string) => `Claude işini bitirdi · ${when}`,
        stopped: (when: string) => `İşi yarıda durdurdun · ${when}`,
        failed: (when: string) => `İş yarıda kesildi · ${when}`,
      },
      changed: (n: number) => `${n} dosya değişti`,
      moreFiles: (n: number) => `ve ${n} dosya daha`,
      watch: 'Değişenleri gör',
      undo: 'Geri al',
    },
    left: (percent: number) => `%${percent} kaldı`,
    now: 'Şu an',
    attention: 'Seni bekleyenler',
    folded: (titles: string[]) => foldedLine(titles, n => ` ve ${n} sayfa daha`),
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
    fallen: { said: 'Bu sayfa şu an çizilemedi.', next: 'Birazdan kendiliğinden yeniden denenir. İşin bundan etkilenmez.', again: 'Yeniden dene' },
    more: (n: number) => `+${n} tane daha`,
    ago: {
      now: 'şimdi',
      seconds: (n: number) => `${n} sn`,
      minutes: (n: number) => `${n} dk`,
      hours: (h: number, m: number) => `${h} sa ${String(m).padStart(2, '0')} dk`,
    },
    firstRun: 'Şimdilik yalnız bu panel kurulu. Kurduğun her mod buraya bir satır ekler: Claude ne yapıyor, senden ne bekliyor, ne kadar hakkın kaldı.',
    addMods: 'Kurulacak modları gör',
    starter: {
      title: 'Gerisi tek satırla gelir',
      line: 'Şimdilik yalnız bu panel kurulu. Başlangıç seti şunları ekler: çalışan yardımcılar, plan, dosyalar, kalan hakkın, yaşayan bir kıyı ve üç güvenlik ağı.',
      desktop: 'Kopyala, mesaj kutusuna yapıştırıp gönder: seti Claude kurar. Sonra yeni bir sohbet aç.',
      terminal: 'Bu satırı mesaj kutusuna yapıştırıp Enter’a bas. Sonra yeni bir oturum aç.',
      copy: 'Satırı kopyala',
      oneByOne: 'Tek tek seç',
    },
    panel: 'modz paneli',
    helpTitle: 'modz: komutlar ve ayarlar',
    helpHub: "/modz ana paneli açar · /modz help bu listeyi yazar · /modz check modların Claude Code'dan aldığı cevapları gösterir",
    helpNone: 'Kurulu hiçbir modun komutu ya da seçeneği yok.',
    helpInstall: 'Kurulu değil (satırı terminale yaz ya da Claude’dan çalıştırmasını iste):',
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
      notOpened: 'Sohbet buradan açılamadı.',
    },
  },
}

export const hubWords = () => pick(HUB)

// The word beside a row that is still being tried out.
export const badgeWord = (): string => pick({ en: 'Beta', tr: 'Deneme' })

const CATALOG = {
  en: {
    groups: { look: 'Look', safety: 'Safety', meter: 'Usage', flow: 'Work', other: 'Other' } as Record<Group, string>,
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
    lead: 'Each mod adds one thing to Claude Code. A red line means that mod is not working.',
    installLine: 'Paste a line into the message box to install that mod.',
    installAsk: 'Copy a line, paste it into the message box and send: Claude installs it. It works from the next chat on.',
    ask: (command: string) => `Run this for me: ${command}`,
    starter: { title: 'Starter set', summary: 'The nine core mods at once, this panel among them' },
    onlyTerminal: 'terminal only',
    copy: 'Copy',
    copied: 'Copied. Paste it into the message box.',
    notCopied: 'Could not copy; select the line instead.',
    options: (keys: string) => `Options under /plugin: ${keys}`,
  },
  tr: {
    groups: { look: 'Görünüm', safety: 'Güvence', meter: 'Kullanım', flow: 'Çalışma', other: 'Diğer' } as Record<Group, string>,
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
    lead: "Her mod Claude Code'a bir özellik ekler. Kırmızı satır, o modun çalışmadığını söyler.",
    installLine: 'Bir satırı mesaj kutusuna yapıştır; o mod kurulur.',
    installAsk: 'Bir satırı kopyala, mesaj kutusuna yapıştırıp gönder: Claude kurar. Yeni sohbette çalışır.',
    ask: (command: string) => `Bunu benim için çalıştır: ${command}`,
    starter: { title: 'Başlangıç seti', summary: 'Dokuz temel mod bir arada, bu panel de içinde' },
    onlyTerminal: 'yalnız terminalde',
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
