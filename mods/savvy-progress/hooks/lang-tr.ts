import type { CrewCount, Strings } from './strings'

// Turkish, with MODZ_LANG=tr. Names take their case with vowel harmony: Pip'i, Mako'yu, Coral'a, Nori'ye.
const VOWELS = 'aeıioöuü'
const HARMONY: Record<string, string> = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }

const BACK = 'aıou'

const lastVowel = (lower: string): string => [...lower].reverse().find(ch => VOWELS.includes(ch)) ?? 'i'

// A name ending in a vowel takes a buffer y: Mako'yu, Nori'ye.
const suffixed = (name: string, pick: (vowel: string) => string): string => {
  const lower = name.toLocaleLowerCase('tr')
  const buffer = VOWELS.includes(lower.at(-1) ?? '') ? 'y' : ''
  return `${name}'${buffer}${pick(lastVowel(lower))}`
}

// A brand is suffixed as it is said, not as it is spelt: "ChatGPT" is said "çetcipiti", so ChatGPT'yi.
const SAID_ACCUSATIVE: Record<string, string> = { ChatGPT: "ChatGPT'yi" }

const accusative = (name: string): string => SAID_ACCUSATIVE[name] ?? suffixed(name, vowel => HARMONY[vowel] ?? 'i')

const dative = (name: string): string => suffixed(name, vowel => (BACK.includes(vowel) ? 'a' : 'e'))

// The suffix a number takes as "of them" ("1'i", "2'si", "6'sı"), by how its last spoken word ends.
const ONES = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u']
const TENS = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı']
const HUNDRED = 100
const TEN = 10
const ofThem = (n: number): string => {
  const suffix = n % TEN ? ONES[n % TEN] : n % HUNDRED ? TENS[Math.floor((n % HUNDRED) / TEN)] : 'ü'
  return `${n}'${suffix}`
}

// Where a courier hands its work, with the dative a brand name takes as it is said: ChatGPT'ye, Gemini'ye.
const TO = { chatgpt: "ChatGPT'ye", gemini: "Gemini'ye" } as const

const STATES = [['running', 'çalışıyor'], ['done', 'bitti'], ['failed', 'başarısız'], ['stopped', 'durduruldu']] as const

// "1 yardımcı ajan çalışıyor", "3 yardımcı ajanın hepsi bitti", "3 yardımcı ajandan 1'i çalışıyor, 2'si bitti".
const crewSay = (c: CrewCount): string => {
  const parts = STATES.filter(([key]) => (c[key] ?? 0) > 0)
  if (parts.length === 1) return c.total === 1 ? `1 yardımcı ajan ${parts[0]![1]}` : `${c.total} yardımcı ajanın hepsi ${parts[0]![1]}`
  return `${c.total} yardımcı ajandan ${parts.map(([key, word]) => `${ofThem(c[key] ?? 0)} ${word}`).join(', ')}`
}

export const tr: Strings = {
  pane: 'Ajanlar',
  command: 'Ajanlar panelini aç/kapat: kim ne yapıyor, bitenler ne buldu; süre ve maliyet, sessiz ajan uyarısı; mesaj, durdur ve yeni görev',
  cost: 'Maliyet',
  tokens: 'Token',
  time: 'Süre',
  running: 'Çalışıyor',
  finished: 'Bitti',
  planned: 'Planlı',
  emptyTitle: 'Henüz ajan yok',
  paneFailed: 'Panel çizilemedi, düz liste gösteriliyor.',
  moreAgents: n => `+${n} ajan daha`,
  empty: 'Bir görev ver, bir yengeç işe koyulsun: durumu, ilerlemesi ve maliyeti burada canlı görünür.',
  round: 'tur',
  failed: 'başarısız',
  aborted: 'durduruldu',
  tokensWord: 'token',
  isRunning: 'çalışıyor',
  isFinished: 'bitti',
  isPlanned: 'planlı',
  opened: 'Ajanlar paneli açıldı.',
  closed: 'Ajanlar paneli kapandı.',
  done: 'Bitti',
  plan: 'Plan',
  design: 'Tasarım',
  tasks: 'Görevler',
  review: 'Gözden geçirme',
  agents: 'Ajanlar',
  busy: 'çalışıyor',
  total: 'toplam',
  completed: 'tamamlandı',
  starting: 'başlıyor',
  mainName: 'Ana oturum',
  mainType: 'bu sohbet',
  mainTask: 'Bu sohbetteki iş',
  dismiss: 'Kapat',
  brief: 'Görev',
  history: 'İş geçmişi',
  context: 'hafıza',
  kinds: { read: 'okuma', edit: 'düzenleme', run: 'komut', agent: 'ajan', other: 'diğer' },
  efforts: { low: 'az düşünme', medium: 'orta düşünme', high: 'derin düşünme', xhigh: 'çok derin düşünme', max: 'en derin düşünme' },
  cheerFailed: '(×_×) olmadı',
  show: 'Göster',
  hide: 'Gizle',
  details: 'Detay',
  current: 'Şu an',
  thinking: 'Düşünüyor',
  lastStep: 'Son adım',
  doing: { read: 'Okuyor', edit: 'Düzenliyor', run: 'Komut çalıştırıyor', agent: 'Ajanla çalışıyor', other: 'Araç kullanıyor' },
  files: 'Dokunduğu dosyalar',
  moreFiles: n => `+${n} dosya daha`,
  showAll: 'Görevin tamamı',
  ago: span => `${span} önce`,
  now: 'şimdi',
  look: 'Bak',
  failedNow: 'başarısız',
  newTask: 'Yeni görev',
  agentLabel: 'Ajan',
  taskLabel: 'Görev',
  taskHint: 'İşi anlat, Enter başlatır',
  start: 'başlat',
  cancel: 'Vazgeç',
  noTypes: 'Henüz bilinen ajan türü yok.',
  noDescription: 'Açıklama yok.',
  spawnFailed: 'Ajan başlatılamadı',
  builtins: { 'general-purpose': 'Araştırma, arama ve çok adımlı iş', Explore: 'Kodu hızlıca tarar, hiçbir şeyi değiştirmez', Plan: 'İşin nasıl yapılacağını planlar' },
  sources: { 'built-in': 'yerleşik', plugin: 'eklenti', project: 'proje', user: 'kullanıcı' },
  shareOf: share => `5 saatlik hakkın ≈%${share} kadarı`,
  earlier: n => `${n} önceki adım gizli`,
  logOpen: 'Tüm adımlar',
  log: 'Adım adım kayıt',
  because: 'Neden',
  after: list => `${list} sonrası`,
  tools: n => `${n} adım`,
  errors: n => `${n} başarısız`,
  crew: n => `${n} yardımcı ajan`,
  crewAtWork: n => `${n} ajan çalışıyor`,
  stripCost: 'maliyet',
  stripTokens: 'token',
  stripTime: 'çalışma süresi',
  stripLast: cost => `son tur ${cost}`,
  stripTurns: n => `${n} tur`,
  stripPerTurn: span => `tur başına ${span}`,
  stripDoing: { read: 'okuyor', edit: 'yazıyor', run: 'komut', agent: 'ajan yönetiyor', other: 'düşünüyor' },
  rowDoing: { read: 'okuyor', search: 'arıyor', edit: 'yazıyor', run: 'komut çalıştırıyor', test: 'kontrol ediyor', save: 'sürüm kaydediyor', web: 'internette', message: 'haber gönderiyor', agent: 'ajan yönetiyor', wait: 'bekliyor', other: 'düşünüyor' },
  rowStep: (done, total) => `adım ${done}/${total}`,
  rowPlan: (at, of, subject) => `Adım ${at}/${of}: ${subject}`,
  aboutWhy: 'Neden',
  headerWhy: (at, of, subject) => `Adım ${at}/${of} için çalışıyorlar: ${subject}`,
  aboutForRequest: 'bu sohbette verdiğin iş için',
  aboutLog: 'Kaydı',
  aboutLogText: 'bilgisayarında, bu dosyada',
  aboutLearns: 'Öğreniyor mu',
  aboutLearnsText: written =>
    `bu sohbette hatırlar; başka sohbete kendiliğinden geçmez. Kalan, yazdığı dosyalardır${written > 0 ? ` (${written} dosya)` : ''}.`,
  rowEnded: { done: 'işini bitirdi', failed: 'işi yarıda kaldı' },
  stripPlan: 'Plan',
  stripPlanDone: total => `${total} adımın hepsi bitti`,
  stripPlanAt: (at, total) => `Adım ${at}/${total}`,
  stripWeek: 'haftalık hak',
  stripFive: '5 saatlik hak',
  stripRunsOut: when => `bu hızla ${when} biter`,
  stripResets: when => `${when} yenilenir`,
  stripFull: 'doldu',
  stripUsed: n => `%${n} kullanıldı`,
  stripHelpers: n => `${n} yardımcı ajan çalışıyor`,
  stripPanel: 'modz',
  stripTeamPress: 'Ekip mesajları',
  stripDays: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  stripResting: { sleeping: 'uyuyor', working: 'çalışıyor', happy: 'keyifli', worried: 'tedirgin' },
  stripStep: (n, subject) => `${n}. adım: ${subject}`,
  stripCard: { done: 'bitti', now: 'şu an sürüyor', next: 'sırada', by: 'Çalışan', task: 'Görevi', doing: 'Şu an', time: 'Süre', cost: 'Maliyet', main: 'Claude, bu sohbetin kendisi', ended: 'işini bitirdi, ayrılıyor', failed: 'başarısız, ayrılıyor', stopped: 'durduruldu, ayrılıyor' },
  stripTeam: {
    fresh: n => `${n} yeni`,
    away: name => `${name} şu an çalışmıyor`,
    working: 'şimdi çalışıyor',
    isWorking: name => `${name} şimdi çalışıyor`,
    worked: (name, ago) => `${name} ${ago} çalıştı`,
    on: branch => `çalışma dalı ${branch}`,
    more: n => `bu projede ${n} kişi daha`,
    wrote: name => `${name} yazdı`,
    aiWrote: name => `${name} adlı kişinin yapay zekâsı yazdı`,
  },
  hubCrew: (running, ended) => `${running} yardımcı ajan çalışıyor${ended > 0 ? ` · ${ended} bitti` : ''}`,
  pct: n => `%${n}`,
  minutes: n => `${n} dk`,
  seconds: n => `${n} sn`,
  hours: n => `${n} sa`,
  quiet: span => `sessiz ${span}`,
  longTool: (_tool, span) => `tek adım ${span} sürüyor`,
  stopWho: name => `${accusative(name)} durdur`,
  messageTo: name => `${dative(name)} yaz, Enter gönderir`,
  you: 'Sen',
  answering: name => `${name} yanıtlıyor…`,
  followUp: name => `${dative(name)} devam sorusu sor, Enter gönderir`,
  launched: name => `${name} işe koyuldu`,
  denied: reason => `Reddedildi: ${reason}`,
  decimal: ',',
  crewSay,
  soloSay: isRunning => (isRunning ? 'Claude bu işi kendisi yapıyor, yardımcı ajan yok' : 'Bu sohbette yardımcı ajan yok'),
  spentBy: isCrew => (isCrew ? 'Bu ajanlar' : 'Bu sohbet'),
  shareUsed: pct => `5 saatlik haktan ${pct}`,
  saysNow: 'Şimdi',
  saysFound: 'Sonuç',
  saysStopped: 'Son adımı',
  agentShare: pct => `bu ajanın 5 saatlik haktan payı ${pct}`,
  message: 'Mesaj',
  send: 'gönder',
  stop: 'Durdur',
  delivered: 'Mesaj iletildi',
  stopAsked: 'Durdurma istendi',
  stopRefused: 'Durdurma reddedildi',
  stopFailed: 'Bu ajan durdurulamadı',
  allDone: 'Hepsi bitti',
  notDelivered: reason => `İletilemedi: ${reason}`,
  chats: {
    title: 'Diğer sohbetler',
    waitingTitle: 'Seni bekliyor',
    waiting: span => (span ? `${span} bekliyor` : 'bekliyor'),
    states: { working: 'çalışıyor', idle: 'boşta' },
    untitled: 'Yeni sohbet',
    more: n => `+${n} daha`,
    agentsTitle: 'Diğer sohbetlerdeki ajanlar',
    emptyHere: 'Bu sohbette ajan yok',
    hubWaits: n => `${n} sohbet bekliyor`,
    hubWorks: n => `${n} sohbet çalışıyor`,
  },
  outside: {
    badges: { chatgpt: 'ChatGPT', gemini: 'Gemini' },
    states: { starting: 'başlıyor', running: 'çalışıyor', done: 'bitti', failed: 'başarısız' },
    maybeWaiting: app => `izin bekliyor olabilir ya da uzun bir komut çalıştırıyor: ${app} penceresine bak`,
    left: app => `Claude yardımcısı ayrıldı; ${app} son görüldüğünde hâlâ çalışıyordu`,
    short: { wait: 'izin bekliyor olabilir', left: 'son görüldüğünde çalışıyordu' },
    hint: { wait: app => `ya da uzun bir komut çalıştırıyor: ${app} penceresine bak`, left: app => `Claude yardımcısı ayrıldı; ${app} kendi başına sürüyor olabilir` },
    mark: 'Claude dışında',
    lead: 'Durum',
    report: 'Rapor',
    lastMessage: "Codex'in son mesajı",
    tokens: (app, n) => `${app} ${n} token kullandı`,
    runsIn: (app, model) => `Çalıştığı yer: ${app}${model ? ` · model ${model}` : ''}`,
    stopNote: app => `Durdurursan yalnız Claude yardımcısı durur; ${app} penceresindeki iş sürer`,
    handed: counts => `Bunlardan ${counts.map(([n, worker], i) => `${ofThem(n)} ${i === 0 ? 'işi ' : ''}${TO[worker]}`).join(', ')} verdi`,
  },
  crab: {
    moods: { sleeping: 'uyuyor', working: 'çalışıyor', happy: 'mutlu', worried: 'endişeli' },
  },
}
