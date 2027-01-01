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

// Where a courier hands its work, with the dative a brand name takes as it is said: ChatGPT'ye, Gemini'ye, Dimi'ye.
const TO = { chatgpt: "ChatGPT'ye", gemini: "Gemini'ye", dimi: "Dimi'ye" } as const

const STATES = [
  ['running', 'çalışıyor'],
  ['waiting', 'bekliyor'],
  ['quiet', 'sessiz'],
  ['done', 'bitti'],
  ['failed', 'başarısız'],
  ['stopped', 'durduruldu'],
  ['ended', 'sonucu bilinmeden kapandı'],
] as const

// "3 dk'dır", "2 sa'tir": the "for" suffix as the unit's own sound takes it.
const SINCE: Record<string, string> = { sn: "'dir", dk: "'dır", sa: "'tir" }
const forSpan = (span: string): string => `${span}${SINCE[span.split(' ').at(-1) ?? ''] ?? ''}`

// "1 yardımcı ajan çalışıyor", "3 yardımcı ajanın hepsi bitti", "3 yardımcı ajandan 1'i çalışıyor, 2'si bitti".
const crewSay = (c: CrewCount): string => {
  const parts = STATES.filter(([key]) => (c[key] ?? 0) > 0)
  if (parts.length === 1) return c.total === 1 ? `1 yardımcı ajan ${parts[0]![1]}` : `${c.total} yardımcı ajanın hepsi ${parts[0]![1]}`
  return `${c.total} yardımcı ajandan ${parts.map(([key, word]) => `${ofThem(c[key] ?? 0)} ${word}`).join(', ')}`
}

export const tr: Strings = {
  pane: 'Ajanlar',
  backdropAlt: 'Dışarıdaki saatte ve havada bir kıyı: Claude çalışırken kıvılcımlar yükselir',
  command: 'Ajanlar panelini aç/kapat: kim ne yapıyor, bitenler ne buldu; süre ve maliyet, sessiz ajan uyarısı; mesaj, durdur ve yeni görev',
  cost: 'Maliyet',
  tokens: 'Token',
  time: 'Süre',
  running: 'Çalışıyor',
  silentGroup: 'Sessiz',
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
  history: 'Adımlar',
  context: 'hafıza',
  efforts: { minimal: 'en az düşünme', low: 'az düşünme', medium: 'orta düşünme', high: 'derin düşünme', xhigh: 'çok derin düşünme', max: 'en derin düşünme' },
  cheerFailed: '(×_×) olmadı',
  show: 'Göster',
  details: 'Detay',
  thinking: 'Düşünüyor',
  doing: { read: 'Okuyor', edit: 'Düzenliyor', run: 'Komut çalıştırıyor', agent: 'Ajanla çalışıyor', other: 'Araç kullanıyor' },
  files: 'Dosyalar',
  fileEdits: n => `${n} değişiklik`,
  fileReads: n => `${n} okuma`,
  fileGone: path => `${path} artık yok`,
  fileNotOpened: path => `${path} açılamadı`,
  moreFiles: n => `+${n} dosya daha`,
  showAll: 'Tamamını göster',
  stepsWord: 'adım',
  modelWord: 'model',
  saysEnded: 'Nasıl bitti',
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
  logOpen: 'Tüm adımlar',
  after: list => `${list} sonrası`,
  tools: n => `${n} adım`,
  errors: n => `${n} başarısız`,
  crew: n => `${n} yardımcı ajan`,
  stripCost: 'maliyet',
  stripTokens: 'token',
  stripTime: 'çalışma süresi',
  rowDoing: { read: 'okuyor', search: 'arıyor', edit: 'yazıyor', run: 'komut çalıştırıyor', test: 'kontrol ediyor', save: 'sürüm kaydediyor', web: 'internette', message: 'haber gönderiyor', agent: 'ajan yönetiyor', wait: 'bekliyor', other: 'düşünüyor' },
  trades: { read: 'okuma', write: 'belge yazımı', search: 'arama', scout: 'keşif', build: 'kod yazımı', run: 'komut çalıştırma', test: 'kontrol', ship: 'kaydetme ve gönderme', web: 'internet araştırması', radio: 'haberleşme', lead: 'ekip yönetimi', plan: 'planlama', review: 'inceleme', design: 'tasarım', guard: 'güvenlik', cook: 'genel iş' },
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
  rowEnded: { done: 'işini bitirdi', failed: 'başarısız', stopped: 'durduruldu', gone: 'sonucu bilinmeden kapandı' },
  stripPlan: 'Plan',
  stripPlanDone: total => `${total} adımın hepsi bitti`,
  stripPlanAt: (at, total) => `Adım ${at}/${total}`,
  stripWeek: 'haftalık hak',
  stripFive: '5 saatlik hak',
  stripPace: { label: 'Bu hızla', ends: (allowance, when) => `${allowance} ${when} civarı biter`, full: allowance => `${allowance} doldu`, lasts: allowance => `${allowance} yenilenene kadar yetiyor` },
  stripUsed: n => `%${n} kullanıldı`,
  andMore: (first, n) => `${first} ve ${n} iş daha`,
  stripTeamPress: 'Ekip mesajları',
  stripDays: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  stripResting: { sleeping: 'dinleniyor', working: 'çalışıyor', happy: 'işini bitirdi, sıra sende', worried: 'son işi yarıda kaldı' },
  stripAsks: 'senden cevap bekliyor',
  stripCard: { done: 'bitti', now: 'şu an sürüyor', next: 'sırada', by: 'Çalışan', task: 'Görevi', where: 'Nerede', doing: 'Şu an', time: 'Süre', cost: 'Maliyet', main: 'Claude, bu sohbetin kendisi', ended: 'işini bitirdi, ayrılıyor', failed: 'başarısız, ayrılıyor', stopped: 'durduruldu, ayrılıyor', gone: 'sonucu bilinmeden kapandı, ayrılıyor' },
  stripTeam: {
    away: name => `${name} şu an çalışmıyor`,
    isWorking: name => `${name} şimdi çalışıyor`,
    wrote: name => `${name} yazdı`,
    aiWrote: name => `${name} adlı kişinin yapay zekâsı yazdı`,
  },
  hubCrew: (running, ended) => `${running} yardımcı ajan çalışıyor${ended > 0 ? ` · ${ended} bitti` : ''}`,
  hubEnded: n => `${n} yardımcı bitti`,
  hubLast: task => `sonuncusu: ${task}`,
  pct: n => `%${n}`,
  minutes: n => `${n} dk`,
  seconds: n => `${n} sn`,
  hours: n => `${n} sa`,
  quiet: span => `${forSpan(span)} ses yok`,
  waits: { own: 'kendi arka plan işini bekliyor', message: 'mesaj bekliyor', child: name => `alt ajanını bekliyor: ${name}` },
  stopWho: name => `${accusative(name)} durdur`,
  messageTo: name => `${dative(name)} yaz, Enter gönderir`,
  you: 'Sen',
  answering: name => `${name} yanıtlıyor…`,
  followUp: name => `${dative(name)} devam sorusu sor, Enter gönderir`,
  launched: name => `${name} işe koyuldu`,
  denied: reason => `Reddedildi: ${reason}`,
  decimal: ',',
  crewSay,
  inChat: said => `Bu sohbette: ${said}`,
  inAsk: said => `Bu istekte: ${said}`,
  soloSay: isRunning => (isRunning ? 'Claude bu işi kendisi yapıyor, yardımcı ajan yok' : 'Bu sohbette yardımcı ajan yok'),
  spentBy: isCrew => (isCrew ? 'Bu ajanlar' : 'Bu sohbet'),
  shareUsed: pct => `5 saatlik haktan ${pct}`,
  atLeast: sum => `en az ${sum}`,
  saysNow: 'Şimdi',
  lastSaid: 'Son söylediği',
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
    badges: { chatgpt: 'ChatGPT', gemini: 'Gemini', dimi: 'Dimi' },
    states: { starting: 'başlıyor', running: 'çalışıyor', done: 'bitti', failed: 'başarısız' },
    maybeWaiting: app => `izin bekliyor olabilir ya da uzun bir komut çalıştırıyor: ${app} penceresine bak`,
    left: app => `Claude yardımcısı ayrıldı; ${app} son görüldüğünde hâlâ çalışıyordu`,
    short: { wait: 'izin bekliyor olabilir', left: 'son görüldüğünde çalışıyordu' },
    hint: { wait: app => `İzin mi bekliyor, uzun bir komut mu çalıştırıyor? ${app} penceresine bak`, left: app => `Claude yardımcısı ayrıldı; ${app} kendi başına sürüyor olabilir` },
    where: {
      codex: "bu Mac'te, komut satırında (Codex)",
      notInApp: 'ChatGPT uygulamasında görünmez',
      agy: title => (title ? `Antigravity uygulamasında, '${title}' adlı sohbette` : 'Antigravity uygulamasında'),
      dimi: 'bu bilgisayarda, komut satırında (Dimi)',
    },
    lands: 'sonuç şuraya yazılacak',
    report: 'Rapor',
    lastMessage: "Codex'in son mesajı",
    tokens: (app, n) => `${app} ${n} token kullandı`,
    helperModel: model => `Claude yardımcısı: ${model}`,
    stopNote: app => `Durdurursan yalnız Claude yardımcısı durur; ${app} penceresindeki iş sürer`,
    handed: counts => `Bunlardan ${counts.map(([n, worker], i) => `${ofThem(n)} ${i === 0 ? 'işi ' : ''}${TO[worker]}`).join(', ')} verdi`,
    live: {
      names: { chatgpt: 'ChatGPT', gemini: 'Antigravity', dimi: 'Dimi' },
      nicks: { chatgpt: 'Sol', gemini: 'Neon', dimi: 'Dimi' },
      by: { here: 'Claude bu sohbetten verdi', chat: 'Başka bir Claude sohbeti verdi', owner: 'Kendin başlattın' },
      byLabel: 'Kim verdi',
      step: n => (n > 0 ? `${n}. adımda çalışıyor` : 'çalışıyor'),
      quiet: 'bir süredir ses yok: izin bekliyor ya da uzun bir komut çalıştırıyor olabilir',
      done: 'işini bitirdi',
      unknown: 'çalışıyor',
      where: { exec: 'Codex uygulamasında görünmez, komutla çalışıyor', codexApp: 'Codex uygulamasında' },
      otherProject: folder => `başka bir projede: ${folder}`,
      tokens: n => `${n} token`,
      more: n => `ve ${n} tane daha çalışıyor (Ajanlar panelinde)`,
      open: 'Ajan panelinde aç ›',
      pinned: 'kapatmak için yine bas',
      title: 'Claude dışında çalışanlar',
      dimi: {
        quiet: '3 dakikadan uzun süredir kayıt yok: uzun bir adımda ya da takılmış olabilir',
        quietShort: 'bir süredir ses yok',
        endings: { failed: 'hatayla bitti', cut: 'yarıda kesildi' },
        where: { worker: 'bu bilgisayarda, komut satırında', web: 'tarayıcıdaki Dimi ajanı' },
        modes: { plan: 'yalnız okuyor', edit: 'dosya değiştirebilir' },
        crew: (working, ended) => [working > 0 ? `${working} alt ajan çalışıyor` : '', ended > 0 ? `${ended} ${working > 0 ? '' : 'alt ajan '}bitti` : ''].filter(Boolean).join(', '),
        moreHelpers: n => `ve ${n} alt ajan daha (Ajanlar panelinde)`,
        steps: n => `${n} adım`,
        openLog: 'Adım günlüğünü aç ›',
        recent: "Dimi'nin son işleri",
      },
    },
  },
  crab: {
    moods: { sleeping: 'uyuyor', working: 'çalışıyor', happy: 'mutlu', worried: 'endişeli' },
  },
}
