// The board's words in both languages. A plain script: a page opened from disk may not load modules.
// Turkish needs a suffix on a number ("86'sı", "3'ü"); project-words.js has the same rule for the project page.
const BW_ONES = ['', "'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"]
const BW_TENS = ['', "'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"]
function boardTrOf(n) {
  const whole = Math.abs(Math.round(n))
  if (whole === 0) return "0'ı"
  if (whole % 10) return `${n}${BW_ONES[whole % 10]}`
  if (whole % 100) return `${n}${BW_TENS[(whole / 10) % 10]}`
  return `${n}${whole % 1000 ? "'ü" : "'i"}`
}

// "6'sında", "2'sinde": the place ending follows the last vowel of the one before it.
const boardTrIn = n => { const of = boardTrOf(n); return `${of}${/[ıua]$/.test(of) ? 'nda' : 'nde'}` }

globalThis.BOARD_WORDS = {
  tr: {
    locale: 'tr-TR', title: 'Projeler',
    summary: (n, live) => `${n} proje. ${live ? `${live === 1 ? 'Birinde' : boardTrIn(live)} şu an çalışılıyor.` : 'Şu an çalışılan yok.'}`,
    allAsked: (total, done, open) => `Listesi çıkarılmış projelerde ${total} isteğin ${boardTrOf(done)} yapıldı${open ? `, ${open} tanesi eksik ya da sürüyor` : ''}.`,
    nowTitle: 'Şu an çalışan ajanlar', nowWasTitle: clock => `Son okumada (${clock}) çalışan ajanlar`, nowWasHow: 'Sayfa o andan beri yenilenmedi; şu an çalışıp çalışmadıkları bilinmiyor. Figürler bu yüzden duruyor.',
    crewMain: 'sohbetin ana ajanı', crewHelper: 'yardımcı ajan', crewOutside: { codex: 'ChatGPT (Sol)', antigravity: 'Antigravity (Neon)' },
    crewSpan: (h, m) => (h ? `${h} sa ${m} dk` : `${m} dk`), crewFor: span => `${span}'dır çalışıyor`, crewWasFor: span => `okunduğunda ${span} olmuştu`, crewMore: n => `ve ${n} ajan daha`,
    readAgo: ago => `Veri ${ago} okundu`,
    week: 'Bu hafta çalışılanlar', month: 'Bu ay', older: 'Daha eski',
    other: n => `Ayrıca ${n} klasörde sohbet var; proje sayılacak bir kayıt geçmişi ya da planı olmadığı için listelenmedi.`,
    liveNow: 'şu an çalışılıyor', worked: ago => `${ago} çalışıldı`, chatsN: n => `${n} sohbet`,
    answer: (total, done) => `${total} isteğin ${boardTrOf(done)} yapıldı`, answerAll: total => `${total} isteğin hepsi yapıldı`, answerNone: total => `${total} istek, henüz yapılan yok`,
    rest: { doing: n => `${n} sürüyor`, written: n => `${n} yazıldı, yayında değil`, open: n => `${n} eksik` }, dropped: n => `${n} vazgeçildi`,
    noList: 'İstek listesi henüz çıkarılmadı', noListHow: 'Projede bir sohbet çalıştıkça küçük bir model eski mesajlarını okuyup listeyi kendiliğinden çıkarır.',
    next: 'Sırada', nextNone: 'Bekleyen istek yok', lastTopic: 'Son konu', doneLately: 'Son yapılanlar', doneNone: 'Henüz yapılmış istek yok.',
    log: 'Son değişiklikler', logPr: n => `değişiklik isteği ${n}`, noLog: 'Kayıt geçmişi yok.',
    chats: 'Son sohbetler', untitled: 'Adsız sohbet', openChat: 'Sohbeti aç', noChats: 'İş yapılan bir sohbet yok.',
    openPage: 'Proje sayfasını aç', noPage: 'Bu projenin sayfası henüz hazırlanmadı; projede bir sohbet çalışınca kendiliğinden hazırlanır.',
    detail: 'Ayrıntı', group: { done: 'Yapıldı', doing: 'Sürüyor', written: 'Yazıldı, yayında değil', open: 'Eksik' },
    spend: (week, all) => `Bu hafta ${week}, toplam ${all} token harcandı.`, spendTip: 'Token, yapay zekânın okuyup yazdığı metnin ölçü birimidir (kelime parçası). Burada yalnız yeni okunan ve yazılan metin sayılır; önbellekten yeniden okunan ayrı tutulur. Ajan takibi sayfası onu da sayar, o yüzden oradaki sayı çok daha büyüktür.',
    guess: (pct, ago) => `Claude'un kaba tahmini: %${pct} (${ago} tahmin edildi).`, guessTip: 'Bu sayı istek listesinden gelmez; bir modelin projeye bakıp verdiği tahmindir. İstek listesi varsa ona bak.',
    branch: (name, dirty) => `Çalışma dalı ${name}${dirty ? `, ${dirty} kaydedilmemiş değişiklik` : ''}.`,
    ago: { now: 'az önce', m: n => `${n} dk önce`, h: n => `${n} sa önce`, d: n => `${n} gün önce` },
    pct: n => `%${n}`, pctTip: 'İstek listesinden sayılır: yapılan istekler, vazgeçilenler dışındaki bütün isteklere bölünür. Tahmin değildir.',
    minutes: n => `${n} dk`, hours: n => `${n} saat`,
    leftWork: (n, low, high) => `Ajanlara kalan ${n} iş: ${low} ile ${high} arası çalışma`, leftPlain: n => `Ajanlara kalan ${n} iş`, leftNone: 'Ajanlara kalan iş yok',
    workTip: n => `Bu projede biten son ${n} isteğin ölçülen çalışma süresinden hesaplanır; geçmişte her 10 seferin yaklaşık 8'i bu aralığa düştü. Ajanın çalışma süresidir: senin bakman, onayın ve beklemeler buna dahil değil.`,
    noWorkTip: 'Süre söylenmiyor: bu projede henüz 30 biten isteğin süresi ölçülmedi, daha azıyla verilen tahmin geçmişte yarı yarıya yanıldı.',
    mineN: n => `${n === 1 ? 'biri' : boardTrOf(n)} sende bekliyor`, othersN: n => `${n === 1 ? 'biri' : boardTrOf(n)} başka birinde bekliyor`,
    heldTitle: 'Ajanın ilerleyemediği işler', onYou: 'Sende:', onOther: 'Başka birinde:',
    mineTitle: n => `Senin adımını bekleyen ${n} iş`, mineMore: n => `${n} tane daha var; projelerin ayrıntısında.`,
    loading: 'Projeler okunuyor…', empty: 'Henüz listelenecek proje yok.',
  },
  en: {
    locale: 'en-GB', title: 'Projects',
    summary: (n, live) => `${n} project${n === 1 ? '' : 's'}. ${live ? `${live} being worked on now.` : 'None being worked on now.'}`,
    allAsked: (total, done, open) => `In the projects with a list, ${done} of ${total} requests are done${open ? `; ${open} missing or under way` : ''}.`,
    nowTitle: 'Agents at work now', nowWasTitle: clock => `Agents at work at the last read (${clock})`, nowWasHow: 'The page has not been refreshed since; whether they are still at work is not known. The figures stand still for that reason.',
    crewMain: "the chat's own agent", crewHelper: 'helper', crewOutside: { codex: 'ChatGPT (Sol)', antigravity: 'Antigravity (Neon)' },
    crewSpan: (h, m) => (h ? `${h} h ${m} min` : `${m} min`), crewFor: span => `at work for ${span}`, crewWasFor: span => `${span} in when read`, crewMore: n => `and ${n} more`,
    readAgo: ago => `Data read ${ago}`,
    week: 'Worked on this week', month: 'This month', older: 'Older',
    other: n => `${n} more folder${n === 1 ? ' has' : 's have'} chats; not listed, having no saved history or plan to count as a project.`,
    liveNow: 'being worked on now', worked: ago => `worked on ${ago}`, chatsN: n => `${n} chat${n === 1 ? '' : 's'}`,
    answer: (total, done) => `${done} of ${total} requests done`, answerAll: total => `All ${total} requests done`, answerNone: total => `${total} requests, none done yet`,
    rest: { doing: n => `${n} under way`, written: n => `${n} built, not released`, open: n => `${n} missing` }, dropped: n => `${n} dropped`,
    noList: 'No request list yet', noListHow: 'As chats work in the project, a small model reads your old messages and makes the list by itself.',
    next: 'Next', nextNone: 'Nothing waiting', lastTopic: 'Last topic', doneLately: 'Done lately', doneNone: 'No request is done yet.',
    log: 'Latest changes', logPr: n => `change request ${n}`, noLog: 'No saved history.',
    chats: 'Latest chats', untitled: 'Untitled chat', openChat: 'Open the chat', noChats: 'No chat did work here.',
    openPage: 'Open the project page', noPage: 'This project has no page yet; it is made by itself once a chat works in the project.',
    detail: 'Details', group: { done: 'Done', doing: 'Under way', written: 'Built, not released', open: 'Missing' },
    spend: (week, all) => `${week} tokens spent this week, ${all} in all.`, spendTip: 'A token is the unit of the text the model reads and writes (a piece of a word). Only text newly read and written is counted here; text read again from the cache is kept apart. A page that counts that too shows a far larger number.',
    guess: (pct, ago) => `Claude's rough guess: ${pct}% (guessed ${ago}).`, guessTip: 'This number does not come from the request list; a model looked at the project and guessed. Read the request list where there is one.',
    branch: (name, dirty) => `Line of work ${name}${dirty ? `, ${dirty} unsaved change${dirty === 1 ? '' : 's'}` : ''}.`,
    ago: { now: 'just now', m: n => `${n} min ago`, h: n => `${n} h ago`, d: n => `${n} d ago` },
    pct: n => `${n}%`, pctTip: 'Counted from the request list: requests done over every request not dropped. Not a guess.',
    minutes: n => `${n} min`, hours: n => `${n} h`,
    leftWork: (n, low, high) => `${n} left for the agents: ${low} to ${high} of work`, leftPlain: n => `${n} left for the agents`, leftNone: 'Nothing left for the agents',
    workTip: n => `From the measured working time of the last ${n} finished requests of this project; about 8 in 10 past runs fell inside this span. It is the agent's working time: your look, your yes and the waits are not in it.`,
    noWorkTip: 'No time is given: fewer than 30 finished requests were measured here, and with fewer the estimate was off by half in the past.',
    mineN: n => `${n} waiting on you`, othersN: n => `${n} waiting on someone else`,
    heldTitle: 'Where the agents cannot go on', onYou: 'On you:', onOther: 'On someone else:',
    mineTitle: n => `${n} waiting on your move`, mineMore: n => `${n} more, in the projects' details.`,
    loading: 'Reading the projects…', empty: 'No project to list yet.',
  },
}
