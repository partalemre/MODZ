import type { Trade } from '../types'
import { kindOf, purposeOf } from './kit/plain'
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
  list.length === 0 ? /(?!)/ : new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map(stem => fold(stem).replace(/\$$/, '(?![\\p{L}\\p{N}])')).join('|')})`, 'u')

// [trade, heavy, topic, light]. Heavy: a verb that names the job whatever its object ("düzelt", "debug"). Topic: a
// noun that names the field ("test", "mesaj"). Light: a verb that takes the job of its object ("run", "yaz") or an
// ambiguous noun. Security words and plain web words weigh as a heavy verb. The order breaks ties, the more specific
// job first: "güvenliğini denetle" is guard, "web'de araştır" is web. No score depends on where a word sits.
const WORDS: readonly (readonly [Trade, RegExp, RegExp, RegExp])[] = [
  ['guard', stems('secur', 'güvenli', 'vulnerab', 'secret', 'leak', 'sızıntı', 'sızdır', 'cve$', 'xss$', 'csrf$', 'sql injection', 'prompt injection',
    'pentest', 'exploit', 'безопас', 'уязвим'), stems(), stems('permission', 'izin', 'auth$', 'gizli')],
  ['review', stems('review', 'denetle', 'critique', 'eleştir', 'değerlendir', 'assess', 'рецензи', 'ревью'),
    stems('denetim', 'incele', 'audit', 'verdict', 'second opinion', 'аудит'), stems('look over')],
  ['test', stems('verif', 'doğrula', 'validat', 'sına(?!v)', 'провер'), stems('test', 'qa$', 'e2e$', 'smoke', 'тест'),
    stems('check$', 'checks$', 'checking$', 'kontrol', 'lint$', 'typecheck')],
  ['design', stems('design', 'redesign', 'restyle', 'tasarla', 'дизайн'), stems('tasarım', 'ui$', 'ux$', 'css$', 'style', 'svg$', 'icon', 'ikon', 'layout', 'animat',
    'animasyon', 'hareket', 'motion', 'görsel', 'visual', 'logo', 'mockup', 'figma', 'arayüz', 'renk', 'colou?r', 'font', 'çerçeve'),
    stems('theme$', 'tema$', 'stil$', 'card', 'kart')],
  ['web', stems('browse', 'web$', 'internet', 'online', 'website', 'tarayıcı', 'интернет'), stems('google', 'reddit', 'youtube', 'сайт'),
    stems('fetch', 'url$', 'site$')],
  ['ship', stems('commit', 'publish', 'yayınla', 'merge', 'ship$', 'teslim et', 'опублик', 'коммит'),
    stems('pull request', 'pr$', 'release(?! notes)', 'sürüm(?! not)', 'deploy', 'деплой', 'релиз'), stems('push')],
  ['radio', stems('notify', 'bildir(?!im)', 'reply', 'yanıtla', 'cevapla', 'relay', 'haber ver', 'ilet(?!iş)', 'сообщи'),
    stems('message', 'mesaj', 'mail', 'e-posta', 'eposta', 'slack', 'courier', 'kurye', 'сообщ'), stems('send', 'gönder', 'tell$', 'söyle')],
  ['lead', stems('coordinat', 'koordin', 'orchestrat', 'delegat', 'devret', 'координ'), stems(), stems()],
  ['plan', stems('planla', 'спланир'), stems('architect', 'mimari', 'spec$', 'specification', 'roadmap', 'yol harita', 'görev listesi', 'task list',
    'breakdown', 'strateg'), stems('plan', 'план')],
  ['write', stems('belgele'), stems('readme', 'changelog', 'release notes', 'sürüm not', 'docs$', 'document', 'belge', 'rapor', 'report', 'makale', 'article', 'blog', 'отчет',
    'отчёт', 'документ'), stems('write', 'yaz(?!ilim)', 'draft', 'taslak', 'metin', 'напиш')],
  ['search', stems('find$', 'finds$', 'search', 'analy[sz]', 'analiz', 'investigat', 'debug', 'research', 'araştır', 'исслед', 'root cause', 'kök neden', 'bul$', 'bulun', 'bulup',
    'bulmak', 'ara$', 'arama', 'hata ayıkla', 'locate', 'track down', 'найд', 'найт', 'поиск', 'отлад'), stems('bug$', 'hata'), stems('why$', 'neden$')],
  ['scout', stems('explore', 'exploration', 'keşf', 'keşif', 'survey', 'обзор'),
    stems('map$', 'overview', 'genel bakış', 'harita', 'envanter', 'inventory', 'codebase', 'kod taban'), stems('repo$', 'structure')],
  ['read', stems('summar', 'özetle', 'expla', 'açıkla', 'объясн'), stems('read$', 'reading$', 'oku', 'özet', 'study', 'прочит', 'читай'),
    stems('incele', 'look at', 'bak$')],
  ['run', stems('execute', 'install', 'kurulum', 'compile', 'derle', 'запуст', 'установ'), stems('command', 'komut', 'script'),
    stems('run$', 'running$', 'çalıştır', 'kur$', 'kurun')],
  ['build', stems('implement', 'fix', 'refactor', 'düzelt', 'onar', 'uygula(?!ma)', 'geliştir', 'kodla', 'bağla(?![mn])', 'wire$', 'hook up', 'исправ', 'реализ'), stems(),
    stems('build$', 'building$', 'add$', 'adds$', 'ekle', 'update', 'güncelle', 'change', 'değiştir', 'create', 'oluştur', 'make$', 'yap(?!ay)',
      'remove', 'delete', 'migrat', 'upgrade', 'kaldır', 'sil$', 'silin', 'silme', 'rename', 'taşı', 'move$', 'connect', 'добав', 'удал')],
]
const TIERS = [3, 2, 1] as const

// Agent type names that say the job, plugin prefix dropped. Reviewers and documenters before the impeccable family.
const TYPES: readonly (readonly [Trade, RegExp])[] = [
  ['review', /review|verifier/], ['write', /documenter|writer/],
  ['design', /^impeccable-|frontend-architect|ui-designer|ux-architect|designer/], ['scout', /^explore$/],
  ['plan', /^plan$|backend-architect|system-architect|planner/], ['ship', /devops|deploy|release/], ['guard', /secur/],
  ['test', /quality-engineer|tester|^qa-/], ['search', /root-cause|debugger/], ['web', /research|web-fetch/],
  ['lead', /coordinator|orchestrat/], ['build', /builder/], ['read', /^claude-code-guide$/],
]

// The type outweighs every word. A label before a colon ("Denetim: …") is the job's own name and counts double.
// The brief's opening only breaks ties: all its tiers together stay below the lightest word of the description.
const TYPE_POINTS = 100
const LABEL_SHARE = 2
const BRIEF_SHARE = 1 / (TIERS.reduce((sum, tier) => sum + tier, 0) + 1)
const BRIEF_OPENING = 300
const LABEL = /^\s*([^\s:]+(?:\s+[^\s:]+)?)\s*:\s*([\s\S]*)$/

function addWords(score: Map<Trade, number>, text: string, share: number): void {
  const folded = fold(text)
  for (const [trade, ...tiers] of WORDS) {
    const points = tiers.reduce((sum, words, i) => sum + (words.test(folded) ? TIERS[i] ?? 0 : 0), 0)
    if (points) score.set(trade, (score.get(trade) ?? 0) + points * share)
  }
}

/** The trade of a helper, from the task it was started with; `cook` when nothing names one. */
export function tradeOfTask(who: { type: string; description: string; brief?: string }): Trade {
  const score = new Map<Trade, number>()
  const typed = TYPES.find(([, pattern]) => pattern.test(who.type.replace(/^.*:/, '').toLowerCase()))?.[0]
  if (typed) score.set(typed, TYPE_POINTS)
  const [, label = '', rest = who.description] = LABEL.exec(who.description) ?? []
  addWords(score, label, LABEL_SHARE)
  addWords(score, rest, 1)
  addWords(score, (who.brief ?? '').slice(0, BRIEF_OPENING), BRIEF_SHARE)

  return bestOf(score) ?? 'cook'
}

// The highest score; on a tie the trade WORDS names first.
function bestOf(score: Map<Trade, number>): Trade | undefined {
  let best: Trade | undefined
  let top = 0
  for (const [trade] of WORDS) {
    if ((score.get(trade) ?? 0) > top) [best, top] = [trade, score.get(trade) ?? 0]
  }

  return best
}

// A plain command's own words about itself ("Kart satırlarını oku"): most work goes through the shell.
function purposeTrade(input: unknown): Trade | undefined {
  const score = new Map<Trade, number>()
  addWords(score, purposeOf(input), 1)

  return bestOf(score)
}

const FROM: Record<Kind, Trade | null> = {
  read: 'read', search: 'search', edit: 'build', delete: 'build', run: 'run', install: 'run', test: 'test', save: 'ship', github: 'ship',
  web: 'web', service: null, agent: 'lead', plan: 'plan', wait: null, ask: null,
}

// By the tool's name (and a skill's name). This mod's own bookkeeping first: it must never dress the crab.
const BY_NAME: readonly (readonly [Trade | null, RegExp])[] = [
  [null, /update_plan|mark_chapter|savvy-progress|ccd_|^ToolSearch$/],
  ['guard', /secur|secret_scan|guvenlik|güvenlik/i],
  ['review', /(^|[_:-])(code-?)?review/i],
  ['design', /figma|canva|image|design|impeccable/i],
  ['ship', /publish|deploy|pull_request|push_files/i],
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
  // `cd x && git diff` is a plain command to the kit; the look for `-p` is bounded, so a long line costs nothing.
  ['review', ['read', 'github', 'run'], /\bgit(?: -C \S+)? (diff|show)\b|\bgit log\b[^|;&\n]{0,200}\s(-p|--patch)\b|\bgh pr (diff|view|checks)\b/],
]

// Agent types that stand in for a tool: a page fetched through a helper is still a look at the web, not leading.
const STAND_INS: Readonly<Record<string, Trade>> = { 'web-fetch': 'web' }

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
  const standIn = kind === 'agent' ? STAND_INS[fieldOf(input, 'subagent_type')] : undefined
  if (standIn) return standIn
  const command = fieldOf(input, 'command')
  const shell = SHELL.find(([, kinds, pattern]) => kinds.includes(kind) && pattern.test(command))
  if (shell) return shell[0]
  const path = fieldOf(input, 'file_path') || fieldOf(input, 'notebook_path')
  const file = kind === 'edit' ? FILES.find(([, pattern]) => pattern.test(path)) : undefined

  const said = kind === 'run' ? purposeTrade(input) : undefined

  return file?.[0] ?? said ?? FROM[kind] ?? null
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
