// A realistic project page: a café owner's menu site, 14 messages over 5 chats, 6 stated requests. Times count back
// from `globalThis.FIXTURE_NOW` (tests) or the clock (the page), so the live ask stays live in a screenshot.
// One helper is Sol's (Codex), one chat was Neon's (Antigravity). `globalThis.FIXTURE_EMPTY` gives the same project with an empty ledger, the first view any project will have.
;(() => {
  const now = globalThis.FIXTURE_NOW ?? Date.now()
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR
  const iso = ago => new Date(now - ago).toISOString()
  const CHATS = {
    A: ['3f2a9c1e-7b4d-4e8a-9c11-2b6f0a8d4e51', 'Menü sitesi'],
    B: ['8c41e7d2-1a9f-4b3c-8e72-5d0f9b6a2c13', 'Masadan sipariş'],
    C: ['b72d4f90-3e1c-4a6b-9f25-7c8e1d0a6b34', 'Renkler ve logo'],
    D: ['e19c5a3b-6d2f-4c7e-8a41-0f3b9d7e2c85', 'Haftalık kampanya'],
    E: ['5a0e8d61-9c3b-4f2a-b7d4-1e6c0f9a3d27', 'Müşteri yorumları'],
  }
  const SUB_WORDS = ['Proje dosyalarını inceledi', 'menu.html dosyasını değiştirdi', 'Stil dosyasını düzenledi', 'Sayfayı tarayıcıda açıp baktı', 'Testleri çalıştırdı', 'Fotoğrafları küçülttü', 'Değişiklikleri kaydetti (commit)']
  const subs = (n, at) => Array.from({ length: Math.min(n, 12) }, (_, i) => ({ at: iso(at - i * 2 * MIN), label: SUB_WORDS[i % SUB_WORDS.length], tool: i % 2 ? 'Edit' : 'Read' }))
  // A step: done (seen under way), bulk (ticked without being seen), doing, or todo.
  const step = (subject, how, at = 0, minutes = 0, helpers = [], calls = 0) => ({
    subject,
    status: how === 'doing' ? 'in_progress' : how === 'todo' ? 'pending' : 'completed',
    wasSeenUnderWay: how === 'done' || how === 'doing',
    startedAt: how === 'done' || how === 'doing' ? iso(at) : '',
    ms: how === 'done' ? minutes * MIN : 0,
    tools: calls,
    subs: how === 'done' || how === 'doing' ? subs(calls, at) : [],
    moreSubs: Math.max(0, calls - 12),
    helpers,
  })
  const helper = (id, description, type, model, minutes, tokens, usd, notes = [], isFinished = true) => ({ id, description, type, model, startedAt: iso(DAY), ms: minutes * MIN, tokens, cacheRead: tokens * 9, usd, tools: Math.round(tokens / 4000), isFinished, notes })
  const ask = (n, chat, at, text, o = {}) => ({
    id: `${CHATS[chat][0]}:${String(n).padStart(8, '0')}`, chat: CHATS[chat][0], chatTitle: CHATS[chat][1], at: iso(at), text, images: o.images ?? 0,
    scope: o.scope ?? (o.follows ? 'continuation' : 'new_task'), follows: o.follows ?? '', lists: o.lists ?? [], helpers: o.helpers ?? [], looseHelpers: o.loose ?? [],
    tools: o.tools ?? 0, ms: o.ms ?? 0, tokens: o.tokens ?? 0, usd: o.usd === undefined ? null : o.usd, reply: o.reply ?? '', isLive: o.isLive ?? false,
  })
  const id = (n, chat) => `${CHATS[chat][0]}:${String(n).padStart(8, '0')}`

  const asks = [
    ask(1, 'A', 12 * DAY, 'Kafem için bir menü sitesi yapmak istiyorum. Sade olsun, telefonda düzgün görünsün. Kahveler, tatlılar ve kahvaltı ayrı başlıklarda dursun.', {
      scope: 'first_task', ms: 95 * MIN, tokens: 412000, usd: 3.86, tools: 61, reply: 'Menü sitesi hazır: üç başlık, telefonda tek sütun. index.html dosyasını tarayıcıda açarak bakabilirsin.',
      helpers: [helper('h1', 'Benzer kafe sitelerini incele', 'Explore', 'claude-haiku-4-5', 6, 38000, 0.04, ['Beş örnek site açıldı', 'Başlık düzenleri karşılaştırıldı'])],
      lists: [{ intro: 'Menü sitesini kuruyorum.', steps: [
        step('Benzer siteleri incele', 'done', 12 * DAY, 9, ['h1'], 8), step('Sayfanın iskeletini kur', 'done', 12 * DAY - 10 * MIN, 22, [], 14),
        step('Menüyü üç başlığa böl', 'done', 12 * DAY - 35 * MIN, 18, [], 11), step('Telefonda tek sütun yap', 'done', 12 * DAY - 55 * MIN, 25, [], 19), step('Tarayıcıda açıp kontrol et', 'done', 12 * DAY - 82 * MIN, 8, [], 9),
      ] }],
    }),
    ask(2, 'A', 12 * DAY - 2 * HOUR, 'Fiyatlar TL olsun ve her ürünün yanında küçük bir fotoğraf olsun.', {
      follows: id(1, 'A'), ms: 40 * MIN, tokens: 160000, usd: 1.21, tools: 22, images: 2,
      lists: [{ intro: '', steps: [step('Fiyatları TL yaz', 'done', 12 * DAY - 2 * HOUR, 6, [], 5), step('Fotoğrafları küçült ve ekle', 'done', 12 * DAY - 2 * HOUR - 8 * MIN, 21, [], 14), step('Telefonda yeniden kontrol et', 'bulk')] }],
    }),
    ask(3, 'A', 11 * DAY, 'Siteyi internete koy, linkini bana ver.', {
      ms: 70 * MIN, tokens: 220000, usd: 2.4, tools: 30, reply: 'Site yayında. Bağlantı: kahveduragi.example',
      helpers: [helper('h2', 'Yayınlama ayarlarını hazırla', 'general-purpose', 'claude-opus-5-5', 31, 290000, 1.82, ['Alan adı ayarlandı', 'Yayın denendi', 'Bağlantı çalışıyor'])],
      lists: [{ intro: 'Siteyi yayına alıyorum.', steps: [step('Yayın yerini seç', 'bulk'), step('Ayarları hazırla', 'bulk', 0, 0, ['h2']), step('Siteyi yükle', 'bulk'), step('Bağlantıyı dene', 'bulk')] }],
    }),
    ask(4, 'B', 9 * DAY, 'Müşteriler masadaki QR kodu okutup sipariş verebilsin. Ödeme şimdilik kasada olsun.', {
      scope: 'first_task', ms: 3 * HOUR, tokens: 690000, usd: 6.1, tools: 94,
      helpers: [helper('h3', 'Sipariş formunu tasarla', 'Plan', 'claude-sonnet-4-5', 14, 120000, 0.61), helper('h4', 'QR kodlarını üret', 'general-purpose', '', 9, 64000, null, ['Masa başına bir kod'])],
      lists: [{ intro: 'Masadan sipariş özelliği.', steps: [
        step('Formu planla', 'done', 9 * DAY, 20, ['h3'], 12), step('Sipariş formunu yap', 'done', 9 * DAY - 25 * MIN, 48, [], 31), step('Masa numarasını forma ekle', 'done', 9 * DAY - 80 * MIN, 15, [], 9),
        step('QR kodlarını üret', 'done', 9 * DAY - 100 * MIN, 12, ['h4'], 6), step('Siparişi kafeye ilet', 'todo'), step('Baştan sona dene', 'todo'),
      ] }],
    }),
    ask(5, 'B', 9 * DAY - 4 * HOUR, 'Siparişler bana WhatsApp\'tan gelsin, ayrıca ekrana bakmayayım.', { follows: id(4, 'B'), ms: 12 * MIN, tokens: 41000, usd: 0.33, tools: 6, reply: 'WhatsApp için bir hesap gerekiyor; açınca söyle, bağlarım.' }),
    ask(6, 'B', 8 * DAY, 'Sipariş formunda alerjen uyarısı da olsun, fıstık ve gluten için.', {
      ms: 25 * MIN, tokens: 88000, usd: 0.71, tools: 12,
      lists: [{ intro: '', steps: [step('Alerjen listesini çıkar', 'done', 8 * DAY, 11, [], 7), step('Ürünlere işaret koy', 'todo'), step('Formda uyarı göster', 'todo')] }],
    }),
    ask(7, 'C', 7 * DAY, 'Logoyu biraz büyüt, renkleri kahverengi tonlarına çek.', {
      ms: 30 * MIN, tokens: 97000, usd: 0.9, tools: 15, images: 1,
      lists: [{ intro: '', steps: [step('Logoyu büyüt', 'done', 7 * DAY, 7, [], 4), step('Renkleri kahverengiye çek', 'done', 7 * DAY - 9 * MIN, 16, [], 10)] }],
    }),
    ask(8, 'C', 7 * DAY - HOUR, 'Yazı tipi çok resmi duruyor, daha samimi bir şey dene.', { ms: 8 * MIN, tokens: 30000, usd: 0.22, tools: 4 }),
    ask(9, 'C', 7 * DAY - 2 * HOUR, 'Bunu beğenmedim, eskisine dön.', { ms: 3 * MIN, tokens: 9000, usd: 0.07, tools: 2 }),
    ask(10, 'D', 5 * DAY, 'Her pazartesi ana sayfada haftanın kampanyası çıksın, cumartesi akşamı kendiliğinden kalksın.', {
      scope: 'first_task', ms: 80 * MIN, tokens: 265000, usd: 2.2, tools: 40,
      helpers: [{ ...helper('h7', 'Kampanya metnini yaz', 'codex', 'gpt-6.1-sol', 5, 22000, null), via: 'codex', steps: 14, report: 'Üç başlık yazdım; en kısası vitrine uygun.' }], loose: ['h7'],
      lists: [{ intro: 'Haftalık kampanya alanı.', steps: [step('Kampanya alanını tasarla', 'done', 5 * DAY, 18, [], 11), step('Gün ve saate göre göster', 'done', 5 * DAY - 20 * MIN, 34, [], 22), step('Cumartesi kaldırmayı dene', 'doing', 5 * DAY - 56 * MIN, 0, [], 6), step('Sana nasıl değiştireceğini anlat', 'todo')] }],
    }),
    ask(11, 'D', 5 * DAY - 3 * HOUR, 'Kampanya görselini ben yükleyeyim, bunun için basit bir yükleme yeri olsun.', {
      ms: 6 * MIN, tokens: 21000, usd: 0.15, tools: 3,
      lists: [{ intro: '', steps: [step('Yükleme yerini tasarla', 'todo'), step('Görseli küçült', 'todo'), step('Kampanya alanına bağla', 'todo')] }],
    }),
    ask(12, 'E', 2 * DAY, 'Sitenin altına Instagram hesabımı bağla.', { scope: 'first_task', ms: 4 * MIN, tokens: 12000, usd: 0.1, tools: 2, reply: 'Hesap adını yazarsan eklerim.' }),
    ask(13, 'E', 3 * HOUR, 'Müşteri yorumları bölümü ekle, yıldız puanıyla. Kötü yorumlar da görünsün, saklamayalım.', {
      ms: 2 * HOUR, tokens: 380000, usd: 3.1, tools: 52,
      helpers: [helper('h5', 'Yorum bölümü örneklerini topla', 'Explore', 'claude-haiku-4-5', 4, 26000, 0.03)],
      lists: [{ intro: 'Yorum bölümü.', steps: [step('Örnekleri incele', 'done', 3 * HOUR, 6, ['h5'], 5), step('Yorum kartını yap', 'done', 3 * HOUR - 8 * MIN, 31, [], 18), step('Yıldız puanını ekle', 'done', 3 * HOUR - 40 * MIN, 22, [], 15), step('Yorum gönderme formu', 'bulk')] }],
    }),
    ask(14, 'E', 25 * MIN, 'Yorumları ben onaylamadan yayınlama. Bana bir onay ekranı yap.', {
      follows: id(13, 'E'), ms: 25 * MIN, tokens: 96000, usd: 0.8, tools: 21, isLive: true,
      helpers: [helper('h6', 'Onay ekranını dene', 'general-purpose', '', 7, 31000, null, ['Ekran açıldı', 'Onay düğmesi deneniyor'], false)],
      lists: [{ intro: 'Onay ekranı.', steps: [step('Onay ekranını tasarla', 'done', 25 * MIN, 12, [], 9), step('Onaysız yorumu gizle', 'doing', 12 * MIN, 0, ['h6'], 14), step('Sana nasıl kullanılacağını göster', 'todo')] }],
    }),
  ].reverse()

  const row = (n, text, state, o) => ({
    id: `R${n}`, text, state, ...(o.topic ? { topic: o.topic } : {}), note: o.note ?? '', asks: o.asks, steps: o.steps ?? [], by: o.by ?? 'chat', at: iso(o.at), changedAt: iso(o.changed ?? o.at), chat: o.chat ?? '',
    history: o.history ?? [{ state, at: iso(o.at), by: o.by ?? 'chat', chat: o.chat ?? '' }],
  })
  const requests = [
    row(1, 'Telefonda düzgün görünen, üç başlıklı menü sitesi', 'seen', { topic: 'Menü', asks: [id(1, 'A'), id(2, 'A')], at: 12 * DAY, changed: 10 * DAY, by: 'owner', note: 'Site kuruldu, fiyatlar TL, fotoğraflar eklendi.',
      steps: [0, 1, 2, 3, 4].map(s => ({ ask: id(1, 'A'), list: 0, step: s })),
      history: [{ state: 'doing', at: iso(12 * DAY), by: 'chat', chat: CHATS.A[0] }, { state: 'written', at: iso(11.9 * DAY), by: 'chat', chat: CHATS.A[0] }, { state: 'seen', at: iso(10 * DAY), by: 'owner', chat: '' }] }),
    row(2, 'Siteyi internete koymak', 'live', { topic: 'Yayın', asks: [id(3, 'A')], at: 11 * DAY, note: 'Yayında; bağlantı verildi.', steps: [{ ask: id(3, 'A'), list: 0, step: 3 }] }),
    row(3, 'Masadan QR ile sipariş, siparişler WhatsApp\'tan gelsin', 'doing', { topic: 'Sipariş', asks: [id(4, 'B'), id(5, 'B')], at: 9 * DAY, changed: 9 * DAY - 4 * HOUR, note: 'Form ve QR kodları hazır; WhatsApp için hesap bekleniyor.',
      steps: [0, 1, 2, 3].map(s => ({ ask: id(4, 'B'), list: 0, step: s })) }),
    row(4, 'Sitenin altına Instagram bağlantısı', 'open', { asks: [id(12, 'E')], at: 2 * DAY, note: 'Hesap adı bekleniyor.' }),
    row(5, 'Daha samimi bir yazı tipi', 'dropped', { topic: 'Menü', asks: [id(8, 'C'), 'a0000000-0000-4000-8000-000000000000:deadbeef'], at: 7 * DAY, by: 'compile' }),
    row(6, 'Pazartesi çıkıp cumartesi kalkan haftalık kampanya', 'written', { topic: 'Kampanya', asks: [id(10, 'D')], at: 5 * DAY, note: 'Yazıldı; cumartesi kaldırma denenmedi.',
      steps: [{ ask: id(10, 'D'), list: 0, step: 0 }, { ask: id(10, 'D'), list: 0, step: 1 }, { ask: id(3, 'A'), list: 0, step: 9 }] }),
  ]
  const key = 'KahveDuragi-1x2y3z'
  const tokens = { input: 820000, cacheWrite: 1900000, cacheRead: 41000000, output: 640000 }
  globalThis.PROJECT_PAGE = {
    at: now - 20000, language: globalThis.FIXTURE_LANG ?? 'tr', key,
    project: {
      root: '/Users/ayse/Projects/KahveDuragi', name: 'KahveDuragi', isGit: true, isLive: true, lastAt: iso(MIN), sessions: 5, tokens,
      byModel: { 'claude-opus-5-5': tokens }, week: 980000,
      git: { branch: 'feature/yorumlar', head: 'a1b2c3d', subject: 'Yorum kartı eklendi', commitAt: now - 2 * HOUR, dirty: 3, commits: 41 },
      plans: [], percent: { kind: 'estimate', value: 64, at: now - DAY, isStale: false, basis: 'menü ve sipariş çalışıyor, yorumlar sürüyor' },
      estimate: null, leftOff: { title: 'Yorum onay ekranı', prompt: '', reply: '', recap: 'Onaysız yorumları gizleme adımı sürüyor; sonra sana nasıl kullanılacağı gösterilecek.', tasks: [], at: iso(MIN) },
      chats: [{ id: CHATS.E[0], title: CHATS.E[1], first: iso(2 * DAY), last: iso(MIN), isLive: true, tokens: 488000, tasks: [], earlier: [], recap: '' }], kinds: [], runs: [],
      log: [{ at: now - 2 * HOUR, subject: 'Yorum kartı eklendi', pr: 12 }, { at: now - DAY, subject: 'Kampanya alanı', pr: null }],
    },
    asks,
    ledger: { version: 1, project: '/Users/ayse/Projects/KahveDuragi', nextId: 7, requests: globalThis.FIXTURE_EMPTY ? [] : requests },
    ledgerPath: `/Users/ayse/.claude/mods/projects/ledger/${key}.json`,
    unreadChats: 1,
    outside: [{ id: 'o1', via: 'antigravity', title: 'Menü fotoğrafları', first: iso(3 * DAY), last: iso(3 * DAY - HOUR), model: 'gemini-3-pro', tokens: null, steps: 22, prompt: 'Fotoğrafları daha sıcak tonlara çek.', reply: 'Tonlar ısıtıldı; üç fotoğraf yeniden kaydedildi.' }],
  }
  if (typeof window !== 'undefined' && window.onProjectPage) window.onProjectPage()
})()
