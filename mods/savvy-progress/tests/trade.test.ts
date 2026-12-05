import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { TRADES, settled, tradeOfCall, tradeOfTask } from '../hooks/trade'
import type { Trade } from '../types'

// Each crab's costume says its job. Tables, so one wrong row names itself instead of hiding the rest.

type Task = [type: string, description: string, Trade, brief?: string]

const TASKS: Task[] = [
  ['general-purpose', 'Read the hooks and summarise them', 'read'], ['claude-code-guide', 'How do hooks work', 'read'],
  ['savvy-flow:savvy-light', 'Dosyaları oku ve özetle', 'read'], ['general-purpose', 'Son sürüm notlarını özetle', 'read'],
  ['general-purpose', 'Update the README', 'write'], ["savvy-flow:savvy-medium", "README'yi güncelle", 'write'],
  ['impeccable-documenter', 'Record DESIGN.md', 'write'], ['general-purpose', 'Haftalık rapor yaz', 'write'],
  ['general-purpose', 'Find where tokens are counted', 'search'], ['root-cause-analyst', 'Login fails after refresh', 'search'],
  ['general-purpose', 'Hatanın kök nedenini bul', 'search'], ['general-purpose', 'Найди, где считаются токены', 'search'],
  ['Explore', 'Find the pane code', 'scout'], ['general-purpose', 'Kod tabanını keşfet', 'scout'], ['general-purpose', 'Explore the repo', 'scout'],
  ['savvy-flow:savvy-careful', 'Fix the login redirect', 'build'], ['general-purpose', 'Implement the trade classifier', 'build'],
  ['ruflo-ai-team:builder', 'Patch the hub', 'build'], ['general-purpose', 'Giriş yönlendirmesini düzelt', 'build'],
  ['savvy-flow:savvy-light', 'Install dependencies and compile', 'run'], ['general-purpose', 'Bağımlılıkları kur ve derle', 'run'],
  ['general-purpose', 'Run the build', 'run'],
  ['general-purpose', 'Run the tests', 'test'], ['general-purpose', 'Testleri çalıştır', 'test'], ['quality-engineer', 'Edge cases of the parser', 'test'],
  ['general-purpose', 'Write tests for the parser', 'test'], ['general-purpose', 'Sonucu doğrula', 'test'],
  ['general-purpose', 'Commit and open a pull request', 'ship'], ['general-purpose', 'Sürümü yayınla', 'ship'], ['devops-architect', 'Pipeline', 'ship'],
  ['deep-research-agent', 'State of Swift macros', 'web'], ['general-purpose', 'Fetch the release page from the website', 'web'],
  ['general-purpose', 'İnternette araştır', 'web'], ['web-fetch', 'Read docs page', 'web'],
  ['general-purpose', 'Send the summary to the other session by message', 'radio'], ['general-purpose', "Windows'a mesaj gönder", 'radio'],
  ['ruflo-ai-team:team-coordinator', 'Split the objective', 'lead'], ['general-purpose', 'Ajan ekibini koordine et', 'lead'],
  ['general-purpose', 'Orchestrate the helpers', 'lead'],
  ['Plan', 'Trades for crabs', 'plan'], ['general-purpose', 'Geçişi planla', 'plan'], ['backend-architect', 'Storage for runs', 'plan'],
  ['general-purpose', 'Plan the migration', 'plan'],
  ['code-reviewer', 'Look at PR 12', 'review'], ['ruflo-ai-team:verifier', 'Check run 4', 'review'], ['general-purpose', 'Review the diff', 'review'],
  ['general-purpose', 'Son değişikliği denetle', 'review'], ['impeccable-finish-reviewer', 'Hub page', 'review'],
  ['ui-designer', 'Hub layout', 'design'], ['general-purpose', 'Arayüz tasarımını yenile', 'design'], ['impeccable-asset-producer', 'Hero art', 'design'],
  ['general-purpose', 'Restyle the crab SVG', 'design'], ['general-purpose', 'Plan sayfası hareketi ve sayfa çerçevesi', 'design'],
  ['general-purpose', 'Sohbet içi ajan kartları ve sade satırlar', 'design'],
  ['general-purpose', 'Research competitors', 'search'], ["general-purpose", "Rakipleri web'de araştır", 'web'],
  ['general-purpose', 'Modz şikayet envanteri ve kod kaynakları', 'scout'],
  ['general-purpose', 'Denetim: tıklama düzeltmesi PR 108', 'review'],
  ['security-engineer', 'Hub tools', 'guard'], ['general-purpose', 'Projenin güvenliğini denetle', 'guard'],
  ['general-purpose', 'Scan for leaked secrets', 'guard'],
  ['general-purpose', 'Do the thing', 'cook'], ['savvy-flow:savvy-heavy', 'Quarterly numbers', 'cook'], ['fork', '', 'cook'],
]

// Words that hold a stem inside them, and descriptions whose verb is not the loudest word.
const FALSE_FRIENDS: Task[] = [
  ['general-purpose', 'Summarise the latest release notes', 'read'], ['general-purpose', 'Explain the plan', 'read'],
  ['general-purpose', 'Redesign Transceiver pane', 'design'], ['general-purpose', 'Fix the checkout', 'build'], ['general-purpose', 'Update the Dockerfile', 'build'],
  ['general-purpose', 'Explanation of the address process', 'read'], ['general-purpose', 'Yazılımı bulut sunucusuna kur', 'run'],
  ['general-purpose', 'Arayüz kuralları', 'design'], ['general-purpose', 'Tarayıcı penceresini aç', 'web'],
  ['general-purpose', 'Yapay zeka notlarını oku', 'read'], ['general-purpose', 'Specific tokens', 'cook'],
  // Rows from real Agent calls of past sessions: the verb names the job, the noun only its field.
  ['general-purpose', 'Denetim bulgularını düzelt', 'build'], ['general-purpose', 'Uygulama çiziminde tıklama neden düşüyor', 'search'],
  ['general-purpose', 'Ajan ekibi takibi için veri kaynakları', 'cook'], ['general-purpose', 'Fix the fetch retry', 'build'],
  ['general-purpose', 'Fix the error message', 'build'], ['general-purpose', 'Giriş mesajını düzelt', 'build'],
  ['general-purpose', 'Implement push notifications', 'build'], ['general-purpose', 'Push bildirimlerini uygula', 'build'],
  ['general-purpose', 'Debug the failing deploy', 'search'], ['general-purpose', 'Fix the failing tests', 'build'],
  ['general-purpose', 'Research how the roster path works in the codebase', 'search'],
  ['general-purpose', 'Remove Jev from MODZ', 'build', 'Work only in this worktree. Never commit, never push, never publish a release or open a PR.'],
  ['general-purpose', 'Update the README', 'write',
    `${'Edit the opening section so it names the new mods and keeps the voice of the rest. '.repeat(8)}Finally run the tests.`],
  ['general-purpose', 'Implement the trade classifier',
    'build', 'Work only in this worktree. Never cd elsewhere, never run bin/modz build or bin/modz check, never commit, never touch other files.'],
]

const misses = (rows: Task[]): string =>
  rows.map(([type, description, want, brief]) => [type, description, want, tradeOfTask({ type, description, brief })])
    .filter(([, , want, got]) => want !== got).map(row => row.join(' | ')).join('\n')

test('every trade is reachable from a task, in English, Turkish and a little Russian', () => {
  expect(misses(TASKS)).toBe('')
  expect([...new Set(TASKS.map(row => row[2]))].sort()).toEqual([...TRADES].sort())
})

test('false friends: stems inside other words, loud nouns, the far end of a brief', () => {
  expect(misses(FALSE_FRIENDS)).toBe('')
})

type Call = [tool: string, input: Record<string, unknown>, Trade | null]

const CALLS: Call[] = [
  ['Read', { file_path: '/p/hooks/agents.ts' }, 'read'], ['Read', { file_path: '/p/README.md' }, 'read'],
  ['Grep', { pattern: 'addRun' }, 'search'],
  ['Edit', { file_path: '/p/hooks/agents.ts' }, 'build'], ['Bash', { command: 'rm -rf dist' }, 'build'],
  ['Edit', { file_path: '/p/README.md' }, 'write'], ['Write', { file_path: '/p/docs/guide.ts' }, 'write'],
  ['Edit', { file_path: '/p/site/style.css' }, 'design'], ['Write', { file_path: '/p/art/crab.svg' }, 'design'],
  ['mcp__be0a6aef__get_design_context', {}, 'design'], ['Skill', { skill: 'impeccable' }, 'design'],
  ['Edit', { file_path: '/p/tests/trade.test.ts' }, 'test'], ['Bash', { command: 'bun test' }, 'test'],
  ['Bash', { command: 'gitleaks detect --source .' }, 'guard'], ['Bash', { command: 'cd app && npm audit' }, 'guard'],
  ['Skill', { skill: 'security-review' }, 'guard'],
  ['Bash', { command: 'git diff main' }, 'review'], ['Bash', { command: 'gh pr view 12 --comments' }, 'review'],
  ['Skill', { skill: 'code-review:code-review' }, 'review'], ['mcp__github__pull_request_review_write', {}, 'review'],
  ['Bash', { command: 'git diff --stat && git commit -m x' }, 'ship'], ['Bash', { command: 'git push' }, 'ship'],
  ['mcp__github__create_pull_request', {}, 'ship'],
  ['Bash', { command: 'npm install' }, 'run'], ['Bash', { command: 'node tools/build.mjs' }, 'run'],
  ['WebFetch', { url: 'https://example.com' }, 'web'], ['mcp__exa__web_search_exa', { query: 'x' }, 'web'],
  ['SendMessage', { to: 'x' }, 'radio'], ['mcp__transceiver__send', {}, 'radio'], ['mcp__transceiver__ask', {}, 'radio'],
  ['Agent', { description: 'Fix it' }, 'lead'], ['Agent', { subagent_type: 'web-fetch', prompt: 'https://example.com' }, 'web'],
  ['Agent', { subagent_type: 'Explore', description: 'Map it' }, 'lead'], ['TodoWrite', {}, 'plan'],
  ['AskUserQuestion', {}, null], ['ScheduleWakeup', {}, null], ['EnterWorktree', {}, null],
  ['mcp__savvy-progress__step', {}, null], ['mcp__ccd_session__mark_chapter', {}, null], ['mcp__ccd_session__start_session', {}, null],
  ['update_plan', {}, null],
  // A plain command carries its purpose in its own words; with none that names a job it stays a command.
  ['Bash', { command: 'cd /p && sed -n 1,80p hooks/rows.tsx', description: 'Kart satırlarını oku' }, 'read'],
  ['Bash', { command: 'cd /p && python3 - <<EOF', description: 'Kıyafeti mesleğe bağla: kayıtlar, şerit, satır kartı' }, 'build'],
  ['Bash', { command: 'bun sheet.ts && chrome --screenshot', description: 'Yeni kıyafet çizimlerini yaz ve ilk önizleme görüntüsünü al' }, 'write'],
  ['Bash', { command: 'node build.mjs', description: 'Modu derle' }, 'run'], ['Bash', { command: 'make', description: 'Do it' }, 'run'],
  ['Bash', { command: 'git diff', description: 'Fix nothing, just look' }, 'review'],
]

test('a call of the main loop names its trade; bookkeeping, waits and questions name none', () => {
  const wrong = CALLS.map(([tool, input, want]) => [tool, JSON.stringify(input), want, tradeOfCall(tool, input)])
    .filter(([, , want, got]) => want !== got).map(row => row.join(' | ')).join('\n')
  expect(wrong).toBe('')
  // A call alone never says scout or cook: those come from a helper's task.
  const reached = new Set(CALLS.map(([tool, input]) => tradeOfCall(tool, input)).filter(one => one !== null))
  expect([...reached].sort()).toEqual(TRADES.filter(one => one !== 'scout' && one !== 'cook').sort())
})

const walk = (calls: Trade[], start: { trade?: Trade; tradeTrail?: Trade[] } = {}): (Trade | undefined)[] => {
  let state = start
  return calls.map(seen => (state = settled(state, seen)).trade)
}
const changes = (worn: (Trade | undefined)[]): number => worn.filter((one, i) => i > 0 && one !== worn[i - 1]).length

test('the main loop changes costume rarely: one stray call never does', () => {
  const day: Trade[] = ['read', 'read', 'build', 'test', 'build', 'test', 'build', 'read', 'build', 'test', 'test', 'test', 'ship', 'ship', 'ship']
  expect(changes(walk(day)) <= 4).toBe(true)
  expect(changes(walk(['build', 'test', 'build', 'test', 'build', 'test', 'build', 'test', 'build', 'test']))).toBe(0)
  expect(walk(['build', 'build', 'build', 'lead', 'read', 'build'])).toEqual(['build', 'build', 'build', 'lead', 'lead', 'build'])
})

test('null changes nothing and the trail keeps six', () => {
  const prev = { trade: 'build' as Trade, tradeTrail: ['build' as Trade] }
  expect(settled(prev, null)).toBe(prev)
  expect(settled(prev, 'read')).toEqual({ trade: 'build', tradeTrail: ['build', 'read'] })
  expect(settled({}, 'read')).toEqual({ trade: 'read', tradeTrail: ['read'] })
  const long = settled({ trade: 'read', tradeTrail: ['read', 'read', 'read', 'read', 'read', 'read'] }, 'build')
  expect(long.tradeTrail).toEqual(['read', 'read', 'read', 'read', 'read', 'build'])
})

test('found in review: the machine\'s own tools are no web, a publish ships, a look at changes behind a cd reviews', () => {
  expect(tradeOfCall('mcp__computer-use__app_click', {})).toBe(null)
  expect(tradeOfCall('mcp__blender__execute_blender_code', { code: 'x' })).toBe(null)
  expect(tradeOfCall('ToolSearch', { query: 'select:SendMessage' })).toBe(null)
  expect(tradeOfCall('mcp__claude-artifacts__publish_version', { content: '<!DOCTYPE html>' })).toBe('ship')
  expect(tradeOfCall('Bash', { command: 'cd /p && git diff --stat' })).toBe('review')
  expect(tradeOfCall('Bash', { command: 'git log --patch -3' })).toBe('review')
  for (const [description, trade] of [
    ['ELITI uygulamasını incele', 'review'], ['Summarize the findings', 'read'], ['Analyze the crash report', 'search'],
    ['Sürüm notlarını yaz', 'write'], ['Migrate the store to atoms', 'build'],
    // Found in the second review: a stem that also opens another word, and a look that lost to the thing looked at.
    ['Release notes for v2', 'write'], ['Sürüm notları', 'write'], ['Bağlantıları listele', 'cook'], ['Bağlam dosyasını oku', 'read'],
    ['İletişim formunu düzelt', 'build'], ['Sınav takvimini araştır', 'search'], ["PR'ı incele", 'review'], ['Kıyafeti mesleğe bağla', 'build'],
  ] as const) expect([description, tradeOfTask({ type: 'general-purpose', description })]).toEqual([description, trade])
})
