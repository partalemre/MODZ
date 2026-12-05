import type { Trade } from '../types'
import { kindOf } from './kit/plain'
import type { Kind } from './kit/plain'
import { workKindOf } from './work-kind'

// The job an agent is dressed for. A helper gets one costume, from the task it was started with; the main loop
// gets the one its recent calls keep pointing at, so a single stray call never changes it.

export const TRADES: readonly Trade[] = [
  'read', 'write', 'search', 'scout', 'build', 'run', 'test', 'ship', 'web', 'radio', 'lead', 'plan', 'review', 'design', 'guard', 'cook',
]

// One case for every script: İ and ı fold to i, so "TASARIMI", "İncele" and English "I" all meet the same stems.
const fold = (text: string): string => text.normalize('NFC').replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i')

// Stems match at the start of a word, so Turkish suffixes still match ("testleri", "güvenliğini") and "test" stays
// out of "latest". A stem ending in $ is a whole word: "pr" is not "process", "add" is not "address".
const stems = (...list: string[]): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map(stem => fold(stem).replace(/\$$/, '(?![\\p{L}\\p{N}])')).join('|')})`, 'u')

// [trade, verbs that name the job, words that only lean towards it]. The order breaks ties: the more specific job
// first, so "güvenliğini denetle" is guard and "testleri çalıştır" is test. Running and building come last, they
// carry other work. No score depends on where a word sits: Turkish puts the verb last.
const WORDS: readonly (readonly [Trade, RegExp, RegExp])[] = [
  ['guard', stems('secur', 'güvenli', 'vulnerab', 'secret', 'leak', 'sızıntı', 'sızdır', 'cve$', 'xss$', 'csrf$', 'sql injection', 'prompt injection', 'pentest', 'exploit', 'безопас', 'уязвим'),
    stems('permission', 'izin', 'auth$', 'gizli')],
  ['review', stems('review', 'denetle', 'denetim', 'critique', 'eleştir', 'değerlendir', 'assess', 'verdict', 'second opinion', 'рецензи', 'ревью'),
    stems('audit', 'incele', 'аудит')],
  ['test', stems('test', 'verif', 'doğrula', 'validat', 'qa$', 'e2e$', 'smoke', 'sına', 'тест', 'провер'),
    stems('check$', 'checks$', 'checking$', 'kontrol', 'lint$', 'typecheck')],
  ['design', stems('design', 'tasarım', 'tasarla', 'ui$', 'ux$', 'css$', 'style', 'svg$', 'icon', 'ikon', 'layout', 'animat', 'animasyon', 'görsel', 'visual',
    'logo', 'mockup', 'figma', 'arayüz', 'renk', 'colou?r', 'font', 'дизайн'), stems('theme$', 'tema$', 'stil$')],
  ['web', stems('web$', 'internet', 'online', 'browse', 'tarayıcı', 'fetch', 'url$', 'website', 'site$', 'google', 'reddit', 'youtube', 'интернет', 'сайт'),
    stems('research', 'araştır', 'исслед')],
  ['ship', stems('commit', 'push', 'pull request', 'pr$', 'publish', 'yayınla', 'deploy', 'merge', 'ship$', 'teslim et', 'опублик', 'деплой', 'коммит'),
    stems('release', 'sürüm', 'релиз')],
  ['radio', stems('message', 'mesaj', 'notify', 'bildir', 'mail', 'e-posta', 'eposta', 'slack', 'reply', 'yanıtla', 'cevapla', 'relay', 'courier', 'kurye',
    'haber ver', 'ilet', 'сообщ'), stems('send', 'gönder', 'tell$', 'söyle', 'chat$', 'sohbet')],
  ['lead', stems('coordinat', 'koordin', 'orchestrat', 'delegat', 'devret', 'ajan ekib', 'координ'), stems('team$', 'ekip', 'yönet', 'manage', 'lead$')],
  ['plan', stems('planla', 'architect', 'mimari', 'spec$', 'specification', 'roadmap', 'yol harita', 'görev listesi', 'task list', 'breakdown', 'strateg',
    'спланир'), stems('plan', 'план')],
  ['write', stems('readme', 'changelog', 'docs$', 'document', 'belge', 'rapor', 'report', 'makale', 'article', 'blog', 'отчет', 'отчёт', 'документ'),
    stems('write', 'yaz(?!ilim)', 'draft', 'taslak', 'metin', 'notes$', 'notlar', 'напиш')],
  ['search', stems('find', 'search', 'investigat', 'debug', 'root cause', 'kök neden', 'bul$', 'bulun', 'bulup', 'bulmak', 'ara$', 'arama', 'hata ayıkla',
    'locate', 'track down', 'найд', 'найт', 'поиск', 'отлад'), stems('why$', 'neden$', 'bug$', 'hata')],
  ['scout', stems('explore', 'exploration', 'keşf', 'keşif', 'survey', 'map$', 'overview', 'genel bakış', 'harita', 'обзор'),
    stems('codebase', 'kod taban', 'repo$', 'structure')],
  ['read', stems('read$', 'reading$', 'oku', 'summar', 'özet', 'expla', 'açıkla', 'study', 'прочит', 'читай', 'объясн'), stems('incele', 'look at', 'bak$')],
  ['run', stems('execute', 'install', 'kurulum', 'compile', 'derle', 'command', 'komut', 'запуст', 'установ'),
    stems('run$', 'running$', 'çalıştır', 'kur$', 'kurun', 'script')],
  ['build', stems('implement', 'fix', 'refactor', 'düzelt', 'onar', 'uygula', 'geliştir', 'kodla', 'исправ', 'реализ'),
    stems('build$', 'building$', 'add$', 'adds$', 'ekle', 'update', 'güncelle', 'change', 'değiştir', 'create', 'oluştur', 'make$', 'yap(?!ay)', 'code$', 'kod$', 'добав')],
]

// Agent type names that say the job, plugin prefix dropped. Reviewers and documenters before the impeccable family.
const TYPES: readonly (readonly [Trade, RegExp])[] = [
  ['review', /review|verifier/], ['write', /documenter|writer/],
  ['design', /^impeccable-|frontend-architect|ui-designer|ux-architect|designer/], ['scout', /^explore$/],
  ['plan', /^plan$|backend-architect|system-architect|planner/], ['ship', /devops|deploy|release/], ['guard', /secur/],
  ['test', /quality-engineer|tester|^qa-/], ['search', /root-cause|debugger/], ['web', /research|web-fetch/],
  ['lead', /coordinator|orchestrat/], ['build', /builder/], ['read', /^claude-code-guide$/],
]

// The type outweighs every word; a word of the description outweighs the brief, whose opening only breaks ties
// (a brief names every verb by its end). Strong words count twice a weak one.
const TYPE_POINTS = 10
const STRONG = 2
const WEAK = 1
const BRIEF_SHARE = 0.25
const BRIEF_OPENING = 300

function addWords(score: Map<Trade, number>, text: string, share: number): void {
  const folded = fold(text)
  for (const [trade, strong, weak] of WORDS) {
    const points = strong.test(folded) ? STRONG : weak.test(folded) ? WEAK : 0
    if (points) score.set(trade, (score.get(trade) ?? 0) + points * share)
  }
}

/** The trade of a helper, from the task it was started with; `cook` when nothing names one. */
export function tradeOfTask(who: { type: string; description: string; brief?: string }): Trade {
  const score = new Map<Trade, number>()
  const typed = TYPES.find(([, pattern]) => pattern.test(who.type.replace(/^.*:/, '').toLowerCase()))?.[0]
  if (typed) score.set(typed, TYPE_POINTS)
  addWords(score, who.description, 1)
  addWords(score, (who.brief ?? '').slice(0, BRIEF_OPENING), BRIEF_SHARE)
  let best: Trade = 'cook'
  let top = 0
  for (const [trade] of WORDS) {
    if ((score.get(trade) ?? 0) > top) [best, top] = [trade, score.get(trade) ?? 0]
  }

  return best
}

const FROM: Record<Kind, Trade | null> = {
  read: 'read', search: 'search', edit: 'build', delete: 'build', run: 'run', install: 'run', test: 'test', save: 'ship', github: 'ship',
  web: 'web', service: 'web', agent: 'lead', plan: 'plan', wait: null, ask: null,
}

// By the tool's name (and a skill's name). This mod's own bookkeeping first: it must never dress the crab.
const BY_NAME: readonly (readonly [Trade | null, RegExp])[] = [
  [null, /update_plan|mark_chapter|savvy-progress|ccd_/],
  ['guard', /secur|secret_scan|guvenlik|güvenlik/i],
  ['review', /(^|[_:-])(code-?)?review/i],
  ['design', /figma|canva|image|design|impeccable/i],
]

// What an edited file is: a test before a style sheet before a document, so tests/README.md is test work.
const FILES: readonly (readonly [Trade, RegExp])[] = [
  ['test', /\.(test|spec)\.|(^|\/)(tests?|__tests__)\//],
  ['design', /\.(css|scss|sass|less|svg|html?|png|jpe?g|gif|webp|ico)$|(^|\/)design\//i],
  ['write', /\.(md|mdx|txt|rst)$|(^|\/)(readme|changelog|license)[^/]*$|(^|\/)docs\//i],
]

// A shell line by what it runs: a scanner guards; a look at changes already made reviews them.
const SHELL: readonly (readonly [Trade, Kind[], RegExp])[] = [
  ['guard', ['read', 'search', 'run', 'test', 'install', 'web'], /(^|[\s/;&|])(gitleaks|semgrep|trivy|osv-scanner|bandit|snyk)\b|\b(npm|pnpm|yarn) audit\b|guvenlik\/tara/],
  ['review', ['read', 'github'], /\bgit (diff|show)\b|\bgit log\b.*\s-p\b|\bgh pr (diff|view|checks)\b/],
]

const fieldOf = (input: unknown, name: string): string => {
  const value = typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[name] : undefined

  return typeof value === 'string' ? value : ''
}

/** The trade one call of the main loop points at; null for a call that says nothing about the job. */
export function tradeOfCall(tool: string, input: unknown): Trade | null {
  const named = BY_NAME.find(([, pattern]) => pattern.test(tool) || pattern.test(fieldOf(input, 'skill')))
  if (named) return named[0]
  const kind = kindOf(tool, input)
  if (kind === 'ask' || kind === 'wait') return null
  if (workKindOf(tool, input) === 'message') return 'radio'
  if (kind === 'service' && !tool.startsWith('mcp__')) return null
  const command = fieldOf(input, 'command')
  const shell = SHELL.find(([, kinds, pattern]) => kinds.includes(kind) && pattern.test(command))
  if (shell) return shell[0]
  const path = fieldOf(input, 'file_path') || fieldOf(input, 'notebook_path')
  const file = kind === 'edit' ? FILES.find(([, pattern]) => pattern.test(path)) : undefined

  return file?.[0] ?? FROM[kind] ?? null
}

// How many recent calls the main loop's costume weighs.
const TRAIL = 6

/**
 * The main loop's costume after one more call. It changes only when the new trade has been seen more often lately
 * than the one worn; starting helpers changes it at once, since the loop then waits on them.
 */
export function settled(prev: { trade?: Trade; tradeTrail?: Trade[] }, seen: Trade | null): { trade?: Trade; tradeTrail?: Trade[] } {
  if (seen === null) return prev
  const tradeTrail = [...(prev.tradeTrail ?? []), seen].slice(-TRAIL)
  const seenTimes = (trade: Trade): number => tradeTrail.filter(one => one === trade).length
  const isChange = !prev.trade || seen === 'lead' || seenTimes(seen) > seenTimes(prev.trade)

  return { trade: isChange ? seen : prev.trade, tradeTrail }
}
