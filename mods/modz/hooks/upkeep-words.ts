// The words of the hub's two side panes, Connections and Dead weight, in English and in Turkish (MODZ_LANG=tr).
import { pick } from './kit/lang'

// "8.2k" / "8,2 bin": a token count short enough for a row.
const short = (tokens: number, point: string, unit: string): string =>
  tokens < 1000 ? String(tokens) : `${(tokens / 1000).toFixed(1).replace('.', point)}${unit}`

// A name drawn with non-breaking hyphens, so "alpha-tools" never splits at a line end. Drawn text only.
export const unbroken = (name: string): string => name.replaceAll('-', '\u2011')

const LINKS = {
  en: {
    lead: 'Outside tool connections (MCP) are the doors Claude uses to reach other apps and services in this chat.',
    summary: (total: number, parts: string[]) => `${total} ${total === 1 ? 'connection' : 'connections'}: ${parts.join(' · ')}`,
    failed: 'Broken',
    failedNote: 'What to do: type /mcp in the message box and reconnect it, or switch off the plugin that brings it if you do not use it.',
    noUrlNote:
      'With no address set, reconnecting cannot help: the plugin that brings it has to be fixed (its address filled in) or switched off with /plugin.',
    reasons: {
      noUrl: 'it has no address set',
      notFound: 'its address does not answer',
      cooling: 'it just failed; Claude tries again by itself in 15 minutes',
      timeout: 'it took too long to answer',
      denied: 'it refused the sign-in',
      other: 'it could not connect',
    },
    pending: 'Still connecting',
    pendingNote: 'Starting up; usually ready in a few seconds.',
    waiting: 'Waiting for sign-in',
    waitingNote: 'Unusable until you sign in.',
    viaMcp: 'Sign in with /mcp in the message box:',
    viaClaudeAi: 'Sign in on claude.ai, Settings › Connectors:',
    connected: 'Working',
    showAll: 'Show the working ones',
    hideAll: 'Hide the working ones',
    nameless: 'unnamed connection',
    tools: (n: number) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
    prefix: (word: string) => `most start with ${word}_`,
    none: 'No connections in this chat.',
    unread: 'Not looked at yet.',
    check: 'Look again',
    failedCount: (n: number) => `${n} broken`,
    waitingCount: (n: number) => `${n} waiting for sign-in`,
    pendingCount: (n: number) => `${n} connecting`,
    connectedCount: (n: number) => `${n} working`,
  },
  tr: {
    lead: "Dış araç bağlantıları (MCP), Claude'un bu sohbette başka uygulama ve servislere ulaştığı kapılardır.",
    summary: (total: number, parts: string[]) => `${total} bağlantı: ${parts.join(' · ')}`,
    failed: 'Bozuk',
    failedNote: 'Ne yapmalı: mesaj kutusuna /mcp yazıp yeniden bağla; kullanmıyorsan onu getiren eklentiyi kapat.',
    noUrlNote: 'Adresi tanımlı olmayanı yeniden bağlamak işe yaramaz: onu getiren eklenti düzeltilmeli (adresi yazılmalı) ya da /plugin ile kapatılmalı.',
    reasons: {
      noUrl: 'adresi tanımlı değil',
      notFound: 'adresi yanıt vermiyor',
      cooling: 'az önce bağlanamadı; Claude 15 dakika içinde kendisi yeniden dener',
      timeout: 'zamanında yanıt vermedi',
      denied: 'girişi reddetti',
      other: 'bağlanamadı',
    },
    pending: 'Hâlâ bağlanıyor',
    pendingNote: 'Açılıyor; genelde birkaç saniyede hazır olur.',
    waiting: 'Giriş bekliyor',
    waitingNote: 'Giriş yapmadan kullanılamaz.',
    viaMcp: 'Mesaj kutusuna /mcp yazıp giriş yap:',
    viaClaudeAi: "claude.ai'de Ayarlar › Bağlayıcılar'dan giriş yap:",
    connected: 'Çalışıyor',
    showAll: 'Çalışanları göster',
    hideAll: 'Çalışanları gizle',
    nameless: 'adsız bağlantı',
    tools: (n: number) => `${n} araç`,
    prefix: (word: string) => `çoğu ${word}_ ile başlıyor`,
    none: 'Bu sohbette hiç bağlantı yok.',
    unread: 'Henüz bakılmadı.',
    check: 'Yeniden bak',
    failedCount: (n: number) => `${n} bozuk`,
    waitingCount: (n: number) => `${n} giriş bekliyor`,
    pendingCount: (n: number) => `${n} bağlanıyor`,
    connectedCount: (n: number) => `${n} çalışıyor`,
  },
}

export const linkWords = () => pick(LINKS)

const WEIGHT = {
  en: {
    lead: (n: number, days: number, tokens: string) =>
      `${n} ${n === 1 ? 'plugin or skill has' : 'plugins and skills have'} not been used in ${days} days. Claude still reads each one's short description at the start of every chat: about ${tokens} tokens (word pieces) each time.`,
    what: 'You can switch off the ones you do not need: "Copy command" copies the line that switches it off, you paste it into the message box. Nothing here switches anything off by itself.',
    heaviest: 'Heaviest first',
    kinds: { plugin: 'plugin', skill: 'skill' },
    skills: (n: number) => `${n} ${n === 1 ? 'skill' : 'skills'}`,
    tokens: (tokens: number) => `~${short(tokens, '.', 'k')} tokens`,
    total: (tokens: number) => short(tokens, '.', 'k'),
    never: 'never used',
    idle: (days: number) => `not used for ${days} days`,
    how: 'Your own skills have no switch: they are folders under ~/.claude/skills.',
    copy: 'Copy command',
    showAll: 'Show all',
    hideAll: 'Show fewer',
    more: (n: number) => `${n} more, lighter`,
    none: 'No unused add-ons: everything installed gets used.',
    noneShort: 'everything gets used',
    unread: 'Not measured yet.',
    count: (n: number, tokens: number) => `${n} ${n === 1 ? 'plugin or skill' : 'plugins and skills'} unused · ~${short(tokens, '.', 'k')} tokens in every chat`,
  },
  tr: {
    lead: (n: number, days: number, tokens: string) =>
      `${n} eklenti ve beceri ${days} gündür kullanılmadı. Claude yine de her sohbetin başında hepsinin kısa tanıtımını okur: her seferinde yaklaşık ${tokens} token (kelime parçası).`,
    what: 'İhtiyacın olmayanları kapatabilirsin: "Komutu kopyala" onu kapatan satırı kopyalar, sen mesaj kutusuna yapıştırırsın. Burada hiçbir şey kendiliğinden kapanmaz.',
    heaviest: 'En ağırlar önce',
    kinds: { plugin: 'eklenti', skill: 'beceri' },
    skills: (n: number) => `${n} beceri`,
    tokens: (tokens: number) => `~${short(tokens, ',', ' bin')} token`,
    total: (tokens: number) => short(tokens, ',', ' bin'),
    never: 'hiç kullanılmadı',
    idle: (days: number) => `${days} gündür kullanılmadı`,
    how: 'Kendi becerilerinin düğmesi yok: ~/.claude/skills altındaki klasörlerdir.',
    copy: 'Komutu kopyala',
    showAll: 'Hepsini göster',
    hideAll: 'Daha azını göster',
    more: (n: number) => `${n} tane daha, daha hafif`,
    none: 'Kullanılmayan eklenti yok: kurulu her şey kullanılıyor.',
    noneShort: 'her şey kullanılıyor',
    unread: 'Henüz ölçülmedi.',
    count: (n: number, tokens: number) => `${n} eklenti ve beceri kullanılmıyor · her sohbette ~${short(tokens, ',', ' bin')} token`,
  },
}

export const weightWords = () => pick(WEIGHT)

const UPDATES = {
  en: {
    lead: 'New MODZ versions come from GitHub. Nothing new runs on your computer until you take it.',
    local: 'This copy loads from a folder on your computer, so it is always the latest.',
    current: 'You have the latest version.',
    fresh: 'A new version is out.',
    autoOn: 'Automatic updates are on: new versions download in the background and start with your next session.',
    autoOff: 'Automatic updates are off: you take each new version yourself.',
    turnOn: 'Turn on automatic updates',
    turnOff: 'Turn off automatic updates',
    byHand: 'To update now, paste these into a terminal, then start a new session:',
    copy: 'Copy',
    check: 'Look again',
    failed: 'Could not change the setting.',
    cardNew: 'new version out',
    cardAuto: 'automatic · up to date',
    cardAutoNew: 'new version · comes in at the next start',
    cardCurrent: 'up to date',
  },
  tr: {
    lead: "Yeni MODZ sürümleri GitHub'dan gelir. Sen almadan bilgisayarında yeni hiçbir şey çalışmaz.",
    local: 'Bu kopya bilgisayarındaki bir klasörden yükleniyor; hep en son sürüm.',
    current: 'En son sürüm sende.',
    fresh: 'Yeni bir sürüm çıktı.',
    autoOn: 'Otomatik güncelleme açık: yeni sürümler arka planda iner, bir sonraki oturumda devreye girer.',
    autoOff: 'Otomatik güncelleme kapalı: her yeni sürümü sen alırsın.',
    turnOn: 'Otomatik güncellemeyi aç',
    turnOff: 'Otomatik güncellemeyi kapat',
    byHand: 'Şimdi güncellemek için bunları bir terminale yapıştır, sonra yeni bir oturum başlat:',
    copy: 'Kopyala',
    check: 'Yeniden bak',
    failed: 'Ayar değiştirilemedi.',
    cardNew: 'yeni sürüm var',
    cardAuto: 'otomatik · güncel',
    cardAutoNew: 'yeni sürüm · bir sonraki açılışta gelir',
    cardCurrent: 'güncel',
  },
}

export const updateWords = () => pick(UPDATES)
