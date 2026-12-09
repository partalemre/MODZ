// A helper's job in plain words, the same names MODZ gives its crabs. A page on disk cannot import the mod's
// classifier, so this is a copy of mods/savvy-progress/hooks/trade.ts `tradeOfTask` (type, then the task's words).
// shortcut: a copy can drift from trade.ts; when the page data carries each helper's trade, read that instead.
const ptFold = text => text.normalize('NFC').replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i')
const ptStems = (...list) => (list.length === 0 ? /(?!)/ : new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map(s => ptFold(s).replace(/\$$/, '(?![\\p{L}\\p{N}])')).join('|')})`, 'u'))

const PT_WORDS = [
  ['guard', ptStems('secur', 'güvenli', 'vulnerab', 'secret', 'leak', 'sızıntı', 'sızdır', 'cve$', 'xss$', 'csrf$', 'sql injection', 'prompt injection', 'pentest', 'exploit', 'безопас', 'уязвим'), ptStems(), ptStems('permission', 'izin', 'auth$', 'gizli')],
  ['review', ptStems('review', 'denetle', 'critique', 'eleştir', 'değerlendir', 'assess', 'рецензи', 'ревью'), ptStems('denetim', 'incele', 'audit', 'verdict', 'second opinion', 'аудит'), ptStems('look over')],
  ['test', ptStems('verif', 'doğrula', 'validat', 'sına(?!v)', 'провер'), ptStems('test', 'qa$', 'e2e$', 'smoke', 'тест'), ptStems('check$', 'checks$', 'checking$', 'kontrol', 'lint$', 'typecheck')],
  ['design', ptStems('design', 'redesign', 'restyle', 'tasarla', 'дизайн'), ptStems('tasarım', 'ui$', 'ux$', 'css$', 'style', 'svg$', 'icon', 'ikon', 'layout', 'animat', 'animasyon', 'hareket', 'motion', 'görsel', 'visual', 'logo', 'mockup', 'figma', 'arayüz', 'renk', 'colou?r', 'font', 'çerçeve'), ptStems('theme$', 'tema$', 'stil$', 'card', 'kart')],
  ['web', ptStems('browse', 'web$', 'internet', 'online', 'website', 'tarayıcı', 'интернет'), ptStems('google', 'reddit', 'youtube', 'сайт'), ptStems('fetch', 'url$', 'site$')],
  ['ship', ptStems('commit', 'publish', 'yayınla', 'merge', 'ship$', 'teslim et', 'опублик', 'коммит'), ptStems('pull request', 'pr$', 'release(?! notes)', 'sürüm(?! not)', 'deploy', 'деплой', 'релиз'), ptStems('push')],
  ['radio', ptStems('notify', 'bildir(?!im)', 'reply', 'yanıtla', 'cevapla', 'relay', 'haber ver', 'ilet(?!iş)', 'сообщи'), ptStems('message', 'mesaj', 'mail', 'e-posta', 'eposta', 'slack', 'courier', 'kurye', 'сообщ'), ptStems('send', 'gönder', 'tell$', 'söyle')],
  ['lead', ptStems('coordinat', 'koordin', 'orchestrat', 'delegat', 'devret', 'координ'), ptStems(), ptStems()],
  ['plan', ptStems('planla', 'спланир'), ptStems('architect', 'mimari', 'spec$', 'specification', 'roadmap', 'yol harita', 'görev listesi', 'task list', 'breakdown', 'strateg'), ptStems('plan', 'план')],
  ['write', ptStems('belgele'), ptStems('readme', 'changelog', 'release notes', 'sürüm not', 'docs$', 'document', 'belge', 'rapor', 'report', 'makale', 'article', 'blog', 'отчет', 'отчёт', 'документ'), ptStems('write', 'yaz(?!ilim)', 'draft', 'taslak', 'metin', 'напиш')],
  ['search', ptStems('find$', 'finds$', 'search', 'analy[sz]', 'analiz', 'investigat', 'debug', 'research', 'araştır', 'исслед', 'root cause', 'kök neden', 'bul$', 'bulun', 'bulup', 'bulmak', 'ara$', 'arama', 'hata ayıkla', 'locate', 'track down', 'найд', 'найт', 'поиск', 'отлад'), ptStems('bug$', 'hata'), ptStems('why$', 'neden$')],
  ['scout', ptStems('explore', 'exploration', 'keşf', 'keşif', 'survey', 'обзор'), ptStems('map$', 'overview', 'genel bakış', 'harita', 'envanter', 'inventory', 'codebase', 'kod taban'), ptStems('repo$', 'structure')],
  ['read', ptStems('summar', 'özetle', 'expla', 'açıkla', 'объясн'), ptStems('read$', 'reading$', 'oku', 'özet', 'study', 'прочит', 'читай'), ptStems('incele', 'look at', 'bak$')],
  ['run', ptStems('execute', 'install', 'kurulum', 'compile', 'derle', 'запуст', 'установ'), ptStems('command', 'komut', 'script'), ptStems('run$', 'running$', 'çalıştır', 'kur$', 'kurun')],
  ['build', ptStems('implement', 'fix', 'refactor', 'düzelt', 'onar', 'uygula(?!ma)', 'geliştir', 'kodla', 'bağla(?![mn])', 'wire$', 'hook up', 'исправ', 'реализ'), ptStems(),
    ptStems('build$', 'building$', 'add$', 'adds$', 'ekle', 'update', 'güncelle', 'change', 'değiştir', 'create', 'oluştur', 'make$', 'yap(?!ay)', 'remove', 'delete', 'migrat', 'upgrade', 'kaldır', 'sil$', 'silin', 'silme', 'rename', 'taşı', 'move$', 'connect', 'добав', 'удал')],
]
const PT_TIERS = [3, 2, 1]
const PT_TYPES = [
  ['review', /review|verifier/], ['write', /documenter|writer/], ['design', /^impeccable-|frontend-architect|ui-designer|ux-architect|designer/], ['scout', /^explore$/],
  ['plan', /^plan$|backend-architect|system-architect|planner/], ['ship', /devops|deploy|release/], ['guard', /secur/], ['test', /quality-engineer|tester|^qa-/],
  ['search', /root-cause|debugger/], ['web', /research|web-fetch/], ['lead', /coordinator|orchestrat/], ['build', /builder/], ['read', /^claude-code-guide$/],
]
const PT_TYPE_POINTS = 100
const PT_LABEL_SHARE = 2
const PT_LABEL = /^\s*([^\s:]+(?:\s+[^\s:]+)?)\s*:\s*([\s\S]*)$/

function ptAdd(score, text, share) {
  const folded = ptFold(text)
  for (const [trade, ...tiers] of PT_WORDS) {
    const points = tiers.reduce((sum, words, i) => sum + (words.test(folded) ? PT_TIERS[i] : 0), 0)
    if (points) score.set(trade, (score.get(trade) ?? 0) + points * share)
  }
}

// The trade of a helper from its type and task; `cook` (general work) when nothing names one.
function ptTradeOf(helper) {
  const score = new Map()
  const typed = PT_TYPES.find(([, pattern]) => pattern.test(String(helper.type).replace(/^.*:/, '').toLowerCase()))?.[0]
  if (typed) score.set(typed, PT_TYPE_POINTS)
  const [, label = '', rest = helper.description ?? ''] = PT_LABEL.exec(helper.description ?? '') ?? []
  ptAdd(score, label, PT_LABEL_SHARE)
  ptAdd(score, rest, 1)
  let best = 'cook', top = 0
  for (const [trade] of PT_WORDS) if ((score.get(trade) ?? 0) > top) [best, top] = [trade, score.get(trade)]
  return best
}

// "claude-opus-5-5" reads "Opus 5.5"; an id it does not know is shown as it is, '' as nothing.
function ptModel(id) {
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/i.exec(id || '')
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ''}` : id || ''
}

globalThis.ProjectTrade = { tradeOf: ptTradeOf, model: ptModel }
