import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { en } from '../hooks/lang-en'
import { tr } from '../hooks/lang-tr'
import { lookAt, lookOf } from '../hooks/identity'
import { setLang } from '../hooks/i18n'
import { QUIET_MS, outsideCall, outsideEnded, outsideOf, outsideWords, tokensUsed } from '../hooks/outside'
import type { AgentRun, Outside } from '../types'

setLang('tr')

// The couriers' real commands and output, from the 2026-12-04 run (modz-ajan-ekibi-takip-rapor.md §1.2).
const SOL_COMMAND = `cd /Users/partalle/Projects/AjanEkibi && codex exec -s read-only --skip-git-repo-check -C /Users/partalle/Projects/AjanEkibi -m gpt-6.1-sol -c model_reasoning_effort='"medium"' -o kanit/deneme-1-sol-rapor.md "Salt-okunur inceleme. Dosya: bin/agy. Dosyayı DEĞİŞTİRME. Raporu Türkçe yaz." 2>&1 | tail -15; echo "EXIT=\${PIPESTATUS[0]}"`
const SOL_OUTPUT = 'hook: Stop\nhook: Stop Completed\ntokens used\n39.275\n1. **Yüksek — [Satır 6](/Users/partalle/Projects/AjanEkibi/bin/agy:6): Keşif okuma hatası yürütmeyi durdurmuyor.**'
const NEON_COMMAND = `/Users/partalle/Projects/AjanEkibi/bin/agy new-conversation --model=pro --title="Deneme 1: agy betigi incelemesi (Claude verdi)" "Salt-okunur inceleme. Raporu Türkçe yaz ve yalnızca şu dosyaya kaydet: /Users/partalle/Projects/AjanEkibi/kanit/deneme-1-neon-rapor.md . Raporun ilk satırına hangi model olduğunu yaz."`
const NEON_OUTPUT = '{\n  "response": {\n    "newConversation": {\n      "prompt": "Salt-okunur inceleme.",\n      "conversationId": "e7d581f1-e05a-4147-b0d4-7a075a12c78f"\n    }\n  }\n}'
const POLL_COMMAND = `F=/Users/partalle/Projects/AjanEkibi/kanit/deneme-1-neon-rapor.md; /Users/partalle/Projects/AjanEkibi/bin/agy api GetConversation '{"conversationId":"e7d581f1-e05a-4147-b0d4-7a075a12c78f"}' 2>&1 | grep -oE '"(runState|updateTime)":"[^"]*"'; date -u +%H:%M:%S; ls -l "$F" 2>&1`
const POLL_OUTPUT = '"runState":"RUN_STATE_RUNNING"\n"updateTime":"2026-12-04T15:53:37.106220Z"\n15:53:41\nls: /Users/partalle/Projects/AjanEkibi/kanit/deneme-1-neon-rapor.md: No such file or directory'
const LOOP_OUTPUT = '1 "runState":"RUN_STATE_RUNNING" dosya-yok\n2 "runState":"RUN_STATE_RUNNING" dosya-yok'
const IDLE_OUTPUT = '{"id":"ff3b0328", "state":{"summary":"…", "runState":"RUN_STATE_IDLE", "updateTime":"2026-12-05T11:12:00.390064Z"}}'
// Codex's own profile form of today's rule.
const SOL_PROFILE = `codex exec -p sol -s read-only --skip-git-repo-check -C /p/AjanEkibi -o kanit/x-sol-rapor.md "görev" 2>&1 | tail -15`

const UPDATED = Date.parse('2026-12-04T15:53:37.106220Z')

const courier = (description: string, status: AgentRun['status'] = 'running'): AgentRun => ({
  id: 'c1', agentId: 'c1', type: 'general-purpose', description, model: 'claude-haiku', status, startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, outside: outsideOf(description),
})

// One Bash call of the courier, as it opens and as it closes.
function bash(a: AgentRun, command: string, output: unknown, at: number): AgentRun {
  const call = { tool: 'Bash', command }
  const open = outsideCall(a, { call, at })

  return outsideCall(open, { call, at, result: output, isClosed: true })
}

test('the prefix names the worker and leaves the task; other helpers are no couriers', () => {
  expect(outsideOf('Sol: köprü betiğini incele (Codex)')).toEqual({ worker: 'chatgpt', task: 'köprü betiğini incele (Codex)', state: 'starting' })
  expect(outsideOf('Neon: köprü betiğini incele (Antigravity)')?.worker).toBe('gemini')
  expect(outsideOf('Solve the login bug')).toBe(undefined)
  expect(outsideOf('Read the Sol: notes')).toBe(undefined)
})

test("a Sol courier's codex call gives the report's absolute path, the model asked for, and Codex's tokens", () => {
  const opened = outsideCall(courier('Sol: incele'), { call: { tool: 'Bash', command: SOL_COMMAND }, at: 10 })
  expect(opened.outside?.state).toBe('running')
  const closed = bash(courier('Sol: incele'), SOL_COMMAND, { stdout: SOL_OUTPUT, stderr: '' }, 20)
  expect(closed.outside).toEqual({
    worker: 'chatgpt', task: 'incele', state: 'done', isSeen: true, tokens: 39275, model: 'gpt-6.1-sol', effort: 'medium', updatedAt: 20,
    reportPath: '/Users/partalle/Projects/AjanEkibi/kanit/deneme-1-sol-rapor.md',
  })
  expect(bash(courier('Sol: incele'), SOL_PROFILE, '', 5).outside?.reportPath).toBe('/p/AjanEkibi/kanit/x-sol-rapor.md')
  expect(tokensUsed('tokens used\n1,204')).toBe(1204)
})

test('a codex call that ends in an error with no tokens is a failure; the report text echoed after tokens is not', () => {
  expect(bash(courier('Sol: x'), SOL_PROFILE, { stdout: 'ERROR: You have hit your usage limit.', stderr: '' }, 5).outside?.state).toBe('failed')
  expect(bash(courier('Sol: x'), SOL_PROFILE, { stdout: `${SOL_OUTPUT}\nerror: in the reviewed file`, stderr: '' }, 5).outside?.state).toBe('done')
})

test("other commands of the courier change nothing, nor does a Neon courier's codex", () => {
  const sol = courier('Sol: x')
  expect(bash(sol, 'ls -l /p/kanit/x-sol-rapor.md && wc -l /p/kanit/x-sol-rapor.md', 'x', 5)).toBe(sol)
  expect(outsideCall(sol, { call: { tool: 'Read', command: SOL_PROFILE }, at: 5 })).toBe(sol)
  const neon = courier('Neon: x')
  expect(bash(neon, SOL_PROFILE, SOL_OUTPUT, 5)).toBe(neon)
})

test("a Neon courier's new conversation gives the report path named in the task and the conversation id", () => {
  const started = bash(courier('Neon: incele'), NEON_COMMAND, { stdout: NEON_OUTPUT, stderr: '' }, 100)
  expect(started.outside).toEqual({
    worker: 'gemini', task: 'incele', state: 'running', isSeen: true, model: 'pro', updatedAt: 100, title: 'Deneme 1: agy betigi incelemesi (Claude verdi)',
    reportPath: '/Users/partalle/Projects/AjanEkibi/kanit/deneme-1-neon-rapor.md', conversationId: 'e7d581f1-e05a-4147-b0d4-7a075a12c78f',
  })
  expect(bash(courier('Neon: x'), 'agy is "Başlık" "Raporu /p/kanit/x-neon-rapor.md dosyasına yaz."', '', 1).outside?.reportPath).toBe('/p/kanit/x-neon-rapor.md')
})

test('the report is the path after the report instruction, never a brief named before it; no instruction, no path', () => {
  const brief = 'agy is "Başlık" "/p/kanit/tasarim-brif.md oku, raporu /p/kanit/x-rapor.md\'ye yaz."'
  expect(bash(courier('Neon: x'), brief, '', 1).outside?.reportPath).toBe('/p/kanit/x-rapor.md')
  expect(bash(courier('Neon: x'), 'agy is "T" "Read /p/brief.md first. Write your report to /p/out.md."', '', 1).outside?.reportPath).toBe('/p/out.md')
  expect(bash(courier('Neon: x'), 'agy is "T" "Read /p/kanit/x-rapor.md and fix it."', '', 1).outside?.reportPath).toBe(undefined)
})

test('Neon is maybe waiting only when two polls read the same updateTime 45 s or more after it', () => {
  const started = bash(courier('Neon: incele'), NEON_COMMAND, NEON_OUTPUT, 100)
  const first = bash(started, POLL_COMMAND, POLL_OUTPUT, UPDATED + 4_000)
  expect(first.outside?.state).toBe('running')
  expect(first.outside?.updatedAt).toBe(UPDATED)
  expect(bash(first, POLL_COMMAND, POLL_OUTPUT, UPDATED + QUIET_MS - 1).outside?.state).toBe('running')
  const frozen = bash(first, POLL_COMMAND, POLL_OUTPUT, UPDATED + QUIET_MS)
  expect(frozen.outside?.state).toBe('maybe-waiting')
  // The record moved again: at work.
  const moved = POLL_OUTPUT.replace('15:53:37', '15:54:30')
  expect(bash(frozen, POLL_COMMAND, moved, UPDATED + QUIET_MS + 60_000).outside?.state).toBe('running')
  // The courier's own polling loop (no updateTime, the id only as $ID) keeps what was known.
  expect(bash(first, `ID=e7d5; for i in $(seq 1 20); do S=$(/x/bin/agy api GetConversation "{\\"conversationId\\":\\"$ID\\"}"); done`, LOOP_OUTPUT, UPDATED + 90_000).outside).toEqual(first.outside)
})

test('an idle conversation is done', () => {
  const idle = bash(courier('Neon: x'), `agy api GetConversation '{"conversationId":"ff3b0328-aaaa"}'`, IDLE_OUTPUT, 1)
  expect(idle.outside?.state).toBe('done')
  expect(idle.outside?.conversationId).toBe('ff3b0328-aaaa')
})

test("the courier's end: Codex ended with it, Antigravity last seen at work is not called done", () => {
  const working = (worker: Outside['worker'], state: Outside['state']): Outside => ({ worker, task: 't', state, isSeen: true })
  expect(outsideEnded(working('chatgpt', 'running'), true)?.state).toBe('done')
  expect(outsideEnded(working('chatgpt', 'running'), false)?.state).toBe('failed')
  expect(outsideEnded(working('gemini', 'starting'), true)?.state).toBe('failed')
  expect(outsideEnded(working('gemini', 'maybe-waiting'), true)?.state).toBe('maybe-waiting')
  expect(outsideEnded(working('gemini', 'done'), false)?.state).toBe('done')
})

test('a run whose prefix was never confirmed by a recognised command ends as an ordinary helper, never failed', () => {
  expect(outsideEnded({ worker: 'chatgpt', task: 'menüyü düzelt', state: 'starting' }, true)).toBe(undefined)
  expect(outsideEnded({ worker: 'gemini', task: 'x', state: 'starting' }, false)).toBe(undefined)
  const run = bash(courier('Sol: menüyü düzelt'), 'ls -la && npm test', 'ok', 5)
  expect(run.outside?.isSeen).toBe(undefined)
})

test('the words: badge, plain state with its honest limits, and the report', () => {
  const run = { ...courier('Neon: x'), outside: { worker: 'gemini', task: 'x', state: 'maybe-waiting', reportPath: '/p/r.md' } } as AgentRun
  expect(outsideWords(run, tr)).toMatchObject({ badge: 'Gemini', app: 'Antigravity', tone: 'wait', state: 'izin bekliyor olabilir ya da uzun bir komut çalıştırıyor: Antigravity penceresine bak', report: undefined })
  // The file the command named shows once the work is done, under what it is: Codex's is its last message.
  expect(outsideWords({ ...run, outside: { ...run.outside!, state: 'done' } }, tr)).toMatchObject({ report: '/p/r.md', reportLabel: 'Rapor' })
  const sol = { ...courier('Sol: x'), outside: { worker: 'chatgpt', task: 'x', state: 'done', reportPath: '/p/s.md' } } as AgentRun
  expect(outsideWords(sol, tr)).toMatchObject({ report: '/p/s.md', reportLabel: "Codex'in son mesajı" })
  expect(outsideWords(sol, en)?.reportLabel).toBe("Codex's last message")
  expect(outsideWords({ ...run, status: 'done' }, tr)?.state).toBe('Claude yardımcısı ayrıldı; Antigravity son görüldüğünde hâlâ çalışıyordu')
  expect(outsideWords(courier('Sol: x'), en)).toMatchObject({ badge: 'ChatGPT', app: 'Codex', tone: 'work', state: 'starting', report: undefined })
  expect(outsideWords({ ...courier('Sol: x'), outside: { worker: 'chatgpt', task: 'x', state: 'failed' } }, tr)?.state).toBe('başarısız')
  // A failed worker wrote nothing: no file is promised.
  expect(outsideWords({ ...courier('Sol: x'), outside: { worker: 'chatgpt', task: 'x', state: 'failed', reportPath: '/p/s.md' } }, tr)?.reportPath).toBe(undefined)
  expect(outsideWords(courier('Plain helper'), tr)).toBe(undefined)
})

test('no Claude helper is named Sol or Neon; a courier is named by its worker, with a name of its own beside it', () => {
  const names = Array.from({ length: 64 }, (_, slot) => lookAt(slot).name)
  expect(names.some(name => name === 'Sol' || name === 'Neon')).toBe(false)
  expect(lookOf({ ...courier('Sol: x'), look: 0 }).name).toBe('ChatGPT · Pip')
  expect(lookOf({ ...courier('Neon: x'), look: 1 }).name).toBe('Gemini · Mako')
  // Two couriers to one worker are told apart.
  expect(lookOf({ ...courier('Sol: x'), look: 2 }).name).not.toBe(lookOf({ ...courier('Sol: y'), look: 3 }).name)
})
