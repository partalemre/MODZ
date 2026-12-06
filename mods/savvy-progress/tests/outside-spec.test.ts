import { expect } from 'claude-code/testing'
import { test } from './fixtures'

import { en } from '../hooks/lang-en'
import { ru } from '../hooks/lang-ru'
import { tr } from '../hooks/lang-tr'
import { setLang } from '../hooks/i18n'
import { outsideCall, outsideOf, outsideWords, workerModelName } from '../hooks/outside'
import { configOf, topKeys } from '../hooks/outside-spec'
import { agentCard } from '../hooks/row-crab'
import { factsOf } from '../hooks/rows'
import { crewSvg } from '../hooks/strip-crew'
import { SCENE_H } from '../hooks/strip-land'
import { layoutOf } from '../hooks/strip-scene'
import type { AgentRun, Outside } from '../types'

setLang('tr')

// Which model and thinking level an outside worker runs on, and where: from the command's own flags first, then the
// profile file it names, then the default file; Antigravity's from its `--model=` flag or the wrapper script it ran.

const SOL_FILE = '# Sol\nmodel = "gpt-6.1-sol"\nmodel_reasoning_effort = "medium"\n'
const DEFAULT_FILE = 'model = "gpt-6.2-sol"\nmodel_reasoning_effort = "low"\n'
const AGY_SCRIPT = '#!/bin/bash\n  exec "$HOME/x/agentapi" new-conversation --model=gemini-4-neon --title="$2 (Claude verdi)" "$3"\n'

const courier = (description: string): AgentRun => ({
  id: 'c1', agentId: 'c1', type: 'general-purpose', description, model: 'claude-haiku', status: 'running', startedAt: 0,
  contextTokens: 0, contextMax: 1, tokens: 0, costUsd: 0, steps: 0, round: 1, toolCount: 0, outside: outsideOf(description),
})

const opened = (description: string, command: string): Outside => outsideCall(courier(description), { call: { tool: 'Bash', command }, at: 1 }).outside!

// The engine's file reader: a missing file rejects, as the real one does.
function engine(files: Record<string, string>, env: Record<string, string> = { HOME: '/h' }) {
  const reads: string[] = []
  const $ = {
    env: { get: async (key: string) => env[key] },
    fs: { read: async (path: string) => (reads.push(path), path in files ? files[path] : Promise.reject(new Error(`ENOENT ${path}`))) },
  }
  return { $, reads }
}

let clock = 0
// Each case its own moment far from the last, so no cached read carries over from one case to the next.
const resolved = async (o: Outside, files: Record<string, string>, env?: Record<string, string>) => configOf(engine(files, env).$ as any, o, (clock += 3_600_000))

test('flags win: -m and -c model_reasoning_effort, read from the codex command alone, need no file', async () => {
  const o = opened('Sol: x', `mkdir -p kanit && codex exec -m gpt-6-luna -c model_reasoning_effort='"high"' -o kanit/r.md "görev"`)
  expect(o).toMatchObject({ model: 'gpt-6-luna', effort: 'high' })
  expect(o.configFrom).toBe(undefined)
  expect(opened('Sol: x', `codex exec -c model="gpt-6-luna" -c 'model_reasoning_effort=low' "görev"`)).toMatchObject({ model: 'gpt-6-luna', effort: 'low' })
})

test("a flag before `codex exec` is not codex's: `mkdir -p kanit` names no profile", () => {
  expect(opened('Sol: x', 'mkdir -p kanit && codex exec -s read-only "görev"').configFrom).toEqual({ profile: undefined })
  expect(opened('Sol: x', 'codex exec -p sol -s read-only "görev"').configFrom).toEqual({ profile: 'sol' })
})

test('a profile: its file first, the default file for a key it lacks', async () => {
  const o = opened('Sol: x', 'cd /p && codex exec -p sol -s read-only -o r.md "görev"')
  expect(await resolved(o, { '/h/.codex/sol.config.toml': SOL_FILE, '/h/.codex/config.toml': DEFAULT_FILE })).toEqual({ model: 'gpt-6.1-sol', effort: 'medium' })
  const noModel = { '/h/.codex/sol.config.toml': 'model_reasoning_effort = "high"\n', '/h/.codex/config.toml': DEFAULT_FILE }
  expect(await resolved(o, noModel)).toEqual({ model: 'gpt-6.2-sol', effort: 'high' })
  // CODEX_HOME moves the folder.
  expect(await resolved(o, { '/c/sol.config.toml': SOL_FILE }, { HOME: '/h', CODEX_HOME: '/c' })).toEqual({ model: 'gpt-6.1-sol', effort: 'medium' })
})

test('no profile: the default file; a flag still wins over it', async () => {
  const files = { '/h/.codex/config.toml': DEFAULT_FILE }
  expect(await resolved(opened('Sol: x', 'codex exec "görev"'), files)).toEqual({ model: 'gpt-6.2-sol', effort: 'low' })
  expect(await resolved(opened('Sol: x', 'codex exec -m gpt-6-luna "görev"'), files)).toEqual({ model: 'gpt-6-luna', effort: 'low' })
})

test('agy is: the model and the title tail the wrapper script it ran pins; agy new-conversation: its own flags', async () => {
  const o = opened('Neon: x', '~/P/bin/agy is "Köprü incelemesi" "Raporu /p/r.md dosyasına yaz."')
  expect(o).toMatchObject({ title: 'Köprü incelemesi', configFrom: { script: '~/P/bin/agy' } })
  expect(await resolved(o, { '/h/P/bin/agy': AGY_SCRIPT })).toEqual({ model: 'gemini-4-neon', title: 'Köprü incelemesi (Claude verdi)' })
  const direct = opened('Neon: x', '/x/agy new-conversation --model=gemini-4-neon --title="Kurulum" "görev"')
  expect(direct).toMatchObject({ model: 'gemini-4-neon', title: 'Kurulum' })
  expect(direct.configFrom).toBe(undefined)
})

test('none: a bare agy, a missing file, an unsafe profile name: the fact is absent, never guessed', async () => {
  expect(opened('Neon: x', 'agy is "T" "görev"').configFrom).toBe(undefined)
  expect(await resolved(opened('Sol: x', 'codex exec -p sol "görev"'), {})).toEqual({})
  const { $, reads } = engine({})
  await configOf($ as any, opened('Sol: x', 'codex exec -p ../../etc/passwd "görev"'), (clock += 3_600_000))
  expect(reads.some(path => path.includes('passwd'))).toBe(false)
  expect(await resolved(opened('Sol: x', 'codex exec "görev"'), {}, {})).toEqual({})
})

test('a config file with secrets: only the two top-level keys are read, nothing else leaves the file', async () => {
  const secret = 'model = "gpt-6.1-sol"\napi_key = "sk-SECRET-123"\nmodel_provider = "SECRET-PROVIDER"\n[profiles.x]\nmodel = "SECRET-MODEL"\nmodel_reasoning_effort = "SECRET-EFFORT"\n'
  expect(topKeys(secret)).toEqual({ model: 'gpt-6.1-sol' })
  const o = opened('Sol: x', 'codex exec "görev"')
  const facts = await resolved(o, { '/h/.codex/config.toml': secret })
  const run = { ...courier('Sol: x'), outside: { ...o, ...facts, isConfigRead: true } }
  const drawn = JSON.stringify([run, outsideWords(run, tr), outsideWords(run, en), outsideWords(run, ru)])
  expect(drawn).not.toContain('SECRET')
  // A value that is no plain name is not shown either.
  expect(topKeys('model = "a b; rm -rf /"\nmodel_reasoning_effort = "medium"')).toEqual({ effort: 'medium' })
})

test('the model read as a person would say it; an id it does not know as it is', () => {
  expect(workerModelName('gpt-6.1-sol')).toBe('GPT-6.1 Sol')
  expect(workerModelName('gpt-6-luna')).toBe('GPT-6 Luna')
  expect(workerModelName('gemini-4-neon')).toBe('Gemini 4 Neon')
  expect(workerModelName('gpt-reserve')).toBe('gpt-reserve')
  expect(workerModelName('pro')).toBe('pro')
})

test('the model line and where it runs, in three languages', () => {
  const sol = { ...courier('Sol: x'), outside: { ...opened('Sol: x', 'codex exec -p sol -o /p/kanit/x-sol-rapor.md "g"'), model: 'gpt-6.1-sol', effort: 'medium' } }
  expect(outsideWords(sol, tr)).toMatchObject({ spec: 'GPT-6.1 Sol · orta düşünme', where: "bu Mac'te, komut satırında (Codex); ChatGPT uygulamasında görünmez", reportName: 'x-sol-rapor.md' })
  expect(outsideWords(sol, en)?.spec).toBe('GPT-6.1 Sol · medium thinking')
  expect(outsideWords(sol, ru)?.spec).toBe('GPT-6.1 Sol · среднее обдумывание')
  expect(outsideWords(sol, en)?.where).toBe("this Mac's command line (Codex); it does not show in the ChatGPT app")
  const neon = { ...courier('Neon: x'), outside: { worker: 'gemini', task: 'x', state: 'running', isSeen: true, model: 'gemini-4-neon', title: 'Köprü (Claude verdi)' } } as AgentRun
  expect(outsideWords(neon, tr)).toMatchObject({ spec: 'Gemini 4 Neon', where: "Antigravity uygulamasında, 'Köprü (Claude verdi)' adlı sohbette" })
  expect(outsideWords(neon, en)?.where).toBe("in the Antigravity app, in the chat 'Köprü (Claude verdi)'")
  expect(outsideWords(neon, ru)?.where).toContain('Antigravity')
  // An effort it does not know is left out rather than shown raw.
  expect(outsideWords({ ...sol, outside: { ...sol.outside, effort: 'turbo' } }, tr)?.spec).toBe('GPT-6.1 Sol')
})

test('the chat card, the strip tip and the Agents page say the same model line beside the same name', () => {
  for (const [lang, words, line] of [['tr', tr, 'GPT-6.1 Sol · orta düşünme'], ['en', en, 'GPT-6.1 Sol · medium thinking'], ['ru', ru, 'GPT-6.1 Sol · среднее обдумывание']] as const) {
    setLang(lang)
    const sol = { ...courier('Sol: köprü'), outside: { ...opened('Sol: köprü', 'codex exec -p sol "g"'), model: 'gpt-6.1-sol', effort: 'medium' } }
    const card = agentCard(sol)
    // Its worker and its own name, so two couriers to one worker are told apart.
    expect(card.name).toMatch(/^ChatGPT · \S+$/)
    expect(card.spec).toBe(line)
    expect(factsOf(sol, 0)[0]).toEqual([words.modelWord, line])
    const steps = [{ subject: 'a', status: 'in_progress' }]
    const lay = layoutOf({ width: 800, steps })
    const { hovers } = crewSvg({ box: { width: 800, height: SCENE_H }, at: lay.at, standIndex: 0, stand: lay.stand, steps, helpers: [{ run: sol, motion: '' }], now: 60_000 })
    // Russian words run past the card's one bold line, as a Claude helper's do: the model itself still shows.
    expect(hovers).toMatch(/ChatGPT · \S+ · GPT-6\.1 Sol/)
    expect(hovers).toContain(words.outside.where.codex)
    // Six lines at most, so the card stays inside the scene.
    expect(Number(/<rect class="cbg" width="\d+" height="(\d+)"/.exec(hovers)?.[1])).toBeLessThanOrEqual(SCENE_H)
  }
  setLang('tr')
})
