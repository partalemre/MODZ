import { expect } from 'claude-code/testing'

import { test, OTHERS, SURFACES, setup } from './fixtures'
import { isNewestWords, planStepOf, textKey } from '../hooks/agents'
import { agentCard, crabPic, firstSentences } from '../hooks/row-crab'
import { setLang } from '../hooks/i18n'
import { workKindOf } from '../hooks/work-kind'
import { crewAt } from '../hooks/crew-rows'

// The `progress` and `step` rows fold away in the transcript; anything else, or a failed call, stays.

const PROGRESS = 'mcp__savvy-progress__progress'
const STEP = 'mcp__savvy-progress__step'

// Each mount is its own instance, as each row of a transcript is.
let seq = 0
const nextId = () => `tu${++seq}`

type Surface = (typeof SURFACES)[number]

const row = (surface: Surface, tool: string, extra = {}) => {
  const id = nextId()
  return {
    plugin: 'savvy-progress',
    surface,
    component: 'ToolUse' as const,
    requestId: id,
    props: { tool_use_id: id, tool, input: {}, isRunning: false, isErrored: false, isInterrupted: false, ...extra },
  }
}

const group = (surface: Surface, tools: string[]) => ({
  plugin: 'savvy-progress',
  surface,
  component: 'ToolGroup' as const,
  requestId: nextId(),
  props: { calls: tools.map(tool => ({ tool, input: {}, isRunning: false, isErrored: false, isInterrupted: false })), isActive: false, isExpanded: false },
})

const isEmptyBox = (tree: any) => tree?.type === 'Box' && (tree.children ?? []).length === 0

for (const surface of SURFACES) {
  test(`${surface}: a progress or step call that went well draws nothing`, async ($, on) => {
    await setup($, on)
    for (const tool of [PROGRESS, STEP]) expect(isEmptyBox(await (await $.ui.mount(row(surface, tool))).drawn())).toBe(true)
    const id = nextId()
    const result = { plugin: 'savvy-progress', surface, component: 'ToolResult' as const, requestId: id, props: { tool_use_id: id, tool: PROGRESS, output: 'ok', isErrored: false } }
    expect(isEmptyBox(await (await $.ui.mount(result)).drawn())).toBe(true)
  })

  test(`${surface}: other tools and failed calls keep the engine's row`, async ($, on) => {
    await setup($, on)
    expect(await (await $.ui.mount(row(surface, 'Bash'))).drawn()).toEqual(OTHERS)
    expect(await (await $.ui.mount(row(surface, PROGRESS, { isErrored: true }))).drawn()).toEqual(OTHERS)
    expect(await (await $.ui.mount(row(surface, STEP, { isInterrupted: true }))).drawn()).toEqual(OTHERS)
  })

  test(`${surface}: a group of only these calls folds away, a mixed one keeps its count line`, async ($, on) => {
    await setup($, on)
    expect(isEmptyBox(await (await $.ui.mount(group(surface, [PROGRESS, PROGRESS]))).drawn())).toBe(true)
    expect(await (await $.ui.mount(group(surface, [PROGRESS, 'Read']))).drawn()).toEqual(OTHERS)
  })
}

// A helper agent's crab stands on the row of the Agent call that started it, at work and after.

const AGENT_CALL = { tool: 'Agent', tool_use_id: 'tu-agent' }
const helper = (over = {}) =>
  ({ id: 'a1', agentId: 'a1', toolUseId: 'tu-agent', type: 'Explore', description: 'look around', status: 'running', steps: 4, lastTool: 'Bash', lastKind: 'run', lastPlain: 'testleri çalıştırıyor', look: 1, ...over }) as any

test('an agent at work follows the conversation to its newest row; one that ended stays where it was set to work', async () => {
  const ids = (crew: { id: string }[]) => crew.map(run => run.id)
  const working = helper()
  const ended = helper({ id: 'a2', toolUseId: 'tu-old', status: 'done' })

  // With no newest row known, it stands on the row that set it to work, a waking message's included.
  expect(ids(crewAt([working], ['tu-agent'], ''))).toEqual(['a1'])
  expect(ids(crewAt([helper({ toolUseId: 'tu-message' })], ['tu-message'], ''))).toEqual(['a1'])
  expect(crewAt([working], ['another'], '')).toEqual([])

  // The conversation moved on: it left its first row and stands at the newest one, alone or folded into a run.
  expect(crewAt([working, ended], ['tu-agent'], 'tu-new')).toEqual([])
  expect(ids(crewAt([working, ended], ['tu-new'], 'tu-new'))).toEqual(['a1'])
  expect(ids(crewAt([working, ended], ['tu-x', 'tu-new'], 'tu-new'))).toEqual(['a1'])
  expect(ids(crewAt([working, ended], ['tu-old'], 'tu-new'))).toEqual(['a2'])
  expect(crewAt([helper({ isMain: true })], ['tu-agent'], 'tu-agent')).toEqual([])
})

test('the main loop\'s newest words are a row too: helpers at work stand under them', async () => {
  const said = 'Beş yardımcı ajan şu an beş projede aynı anda çalışıyor;\n  sonuçlar gelince hepsini kontrol edeceğim.'
  const key = textKey(said)

  expect(key).toBe(textKey(`  ${said.replace(/\n\s+/, ' ')}  `))
  expect(textKey('  \n ')).toBe('')
  expect(crewAt([helper()], [key], key).map(run => run.id)).toEqual(['a1'])
  expect(crewAt([helper()], [textKey('an earlier message')], key)).toEqual([])
  // Its first row is left: it has moved down to the words.
  expect(crewAt([helper()], ['tu-agent'], key)).toEqual([])
})

const called = (plain: string, over = {}) => ({ tool: 'Bash', target: '', plain, at: 1, ...over })

test('every kind of work has a picture and a motion of its own, and word sent to another session is one of them', async () => {
  const kinds = ['read', 'search', 'edit', 'run', 'test', 'save', 'web', 'message', 'agent', 'wait', 'other']
  const pictures = new Set(kinds.map(lastKind => crabPic(helper({ lastKind })).source))

  expect(pictures.size).toBe(kinds.length)
  expect(workKindOf('SendMessage', {})).toBe('message')
  expect(workKindOf('mcp__transceiver__send', {})).toBe('message')
  expect(workKindOf('Grep', { pattern: 'x' })).toBe('search')
  expect(workKindOf('Read', { file_path: '/w/a.ts' })).toBe('read')
  expect(crabPic(helper()).source).not.toContain('<script')
})

test('the crab is drawn from the state alone: it moves when the work changes, never on new words', async () => {
  const born = crabPic(helper({ history: [called('ilk iş')] }))
  expect(born.source).toContain('class="born"')

  const second = crabPic(helper({ history: [called('ilk iş'), called('ikinci iş')] }))
  expect(second.source).toContain('class="hop"')
  // More calls of the same kind keep the very same drawing, so its frame is not redrawn and the crab stays still.
  expect(crabPic(helper({ history: [called('ilk iş'), called('ikinci iş'), called('üçüncü iş')] })).source).toBe(second.source)
  expect(crabPic(helper({ history: [called('ilk iş'), called('ikinci iş')], lastKind: 'read' })).source).not.toBe(second.source)
  // Its loops stop after two turns, and an agent that ended rests with no bubble.
  expect(second.source).toContain('.once,.once *{animation-iteration-count:2!important}')
  expect(crabPic(helper({ status: 'done', history: [called('iş')] })).source).not.toContain('class="once mv-')
})

test('the card says what the agent does: the same call twice is one line with ×2, the work before it in the past', async () => {
  setLang('tr')
  const browse = (over = {}) => called('Tarayıcıda linkedin.com sayfasını açıyor', over)
  const card = agentCard(helper({ history: [called('client.ts dosyasını okuyor'), browse(), browse({ because: 'kurulum bitmeden test koşulamaz' })], steps: 41 }))

  expect(card.lines).toEqual([
    { text: 'client.ts dosyasını okudu', count: 1, state: 'done' },
    { text: 'Tarayıcıda linkedin.com sayfasını açıyor', count: 2, state: 'live' },
  ])
  expect(card.why).toBe('kurulum bitmeden test koşulamaz')
  expect(card.task).toBe('look around')
  // No tally of steps: it says nothing about what or why.
  expect(JSON.stringify({ ...card, crab: undefined })).not.toContain('41')
  // Under the call that started it, the row above already says its task.
  expect(agentCard(helper(), { isTaskSaid: true }).task).toBe('')
  // Its model and thinking level stand beside its name; a courier's own model is not its outside worker's.
  expect(agentCard(helper({ model: 'claude-opus-5-5', effort: 'medium' })).spec).toBe('Opus 5.5 · orta düşünme')
  expect(agentCard(helper({ model: 'inherit' })).spec).toBe('')
  expect(agentCard(helper({ model: 'claude-opus-5-5', outside: { app: 'codex' } })).spec).toBe('')

  const history = [called('bir iş')]
  expect(agentCard(helper({ history, planStep: { subject: 'Fix the tests', at: 3, of: 6 } })).why).toContain('Fix the tests')
  const noted = agentCard(helper({ history, stepDone: 2, stepTotal: 5, stepNote: 'writing the tests', planStep: { subject: 'Fix the tests', at: 3, of: 6 } }))
  expect(noted.why).toContain('writing the tests')
  expect(noted.why).not.toContain('Fix the tests')
  expect(planStepOf([{ subject: 'One', status: 'completed' }, { subject: 'Two', status: 'in_progress' }])).toEqual({ subject: 'Two', at: 2, of: 2 })
  expect(planStepOf(undefined)).toBe(undefined)
  setLang('en')
})

test('an agent that ended says what it found: the first sentences of its report; one that failed says why', async () => {
  setLang('tr')
  const report = '## Sonuç\nKart artık **gerçek yazı** ile çiziliyor ve row-crab.ts 2.1.335 sürümünde denendi. Üç test eklendi. Önizlemeler kanit klasöründe.'
  const done = agentCard(helper({ status: 'done', answer: report, history: [called('testleri çalıştırıyor')] }))

  expect(done.result).toBe('Sonuç Kart artık gerçek yazı ile çiziliyor ve row-crab.ts 2.1.335 sürümünde denendi. Üç test eklendi.')
  expect(done.lines).toEqual([])
  expect(done.why).toBe('')
  expect(firstSentences('x'.repeat(130) + '. İkinci cümle.')).toBe('x'.repeat(130) + '.')
  // Names keep their own marks; only paired emphasis, table rules and bars go; a list item ends a sentence.
  expect(firstSentences('Fixed MAX_RUNS and __init__.py, 3 * 4 is **twelve**.')).toBe('Fixed MAX_RUNS and __init__.py, 3 * 4 is twelve.')
  expect(firstSentences('|a|b|\n|---|---|\n|1|2|')).toBe('a b 1 2')
  // Seen in the app: a report that opened on a bold numbered item was summed up as "1.".
  expect(firstSentences('## Findings\n\n**1. Seven rooms, six rows: by design.**\nThe hub counts all.')).toBe('Findings Seven rooms, six rows: by design.')
  expect(firstSentences(`- ${'a'.repeat(300)}\n- ${'b'.repeat(300)}`)).toBe('a'.repeat(300))

  const failed = agentCard(helper({ status: 'failed', endReason: 'aborted', history: [called('testleri çalıştırıyor', { isError: true })] }))
  expect(failed.isFailed).toBe(true)
  expect(failed.result).toContain('durduruldu')
  expect(failed.lines).toEqual([{ text: 'testleri çalıştırdı', count: 1, state: 'failed' }])
  // The engine's code word is not said; an error's own sentence is.
  expect(agentCard(helper({ status: 'failed', endReason: 'error' })).result).toBe('başarısız')
  expect(agentCard(helper({ status: 'failed', endReason: 'API isteği zaman aşımına uğradı' })).result).toBe('başarısız: API isteği zaman aşımına uğradı')
  setLang('en')
})

test('long words are said whole, for the column to wrap: never cut', async () => {
  const card = agentCard(helper({ description: 'x'.repeat(400), history: [called('y'.repeat(400), { because: 'z'.repeat(400) })] }))
  const said = JSON.stringify(card)

  for (const letter of ['x', 'y', 'z']) expect(said).toContain(letter.repeat(400))
  expect(said).not.toContain('…')
})

test('an Agent row keeps the engine row and adds the crab with its words beneath, on the desktop alone', async ($, on) => {
  await setup($, on)
  // The row is found by the Agent call's id, which the fixtures' spawn does not name.
  await $.agent.spawn({ prompt: 'do it', description: 'Look around', subagentType: 'Explore', tool_use_id: 'tu-live' } as any)
  const agentRow = (surface: Surface) => ({ plugin: 'savvy-progress', surface, component: 'ToolUse' as const, requestId: 'tu-live', props: { tool_use_id: 'tu-live', tool: 'Agent', input: {}, isRunning: true, isErrored: false, isInterrupted: false } })
  const drawn = JSON.stringify(await (await $.ui.mount(agentRow('desktop'))).drawn())

  expect(drawn).toContain('"type":"Svg"')
  expect(drawn).toContain('"isInteractive":true')
  // Its words are text, not a picture; its task is the row above's, so the card does not say it again.
  expect(drawn).toContain('"type":"Text"')
  expect(drawn).not.toContain('Look around')
  // The words are in the text's own ink: only the model beside the name and the tick of finished work are quiet.
  expect(drawn).not.toContain('"size":"footnote"')
  expect(await (await $.ui.mount(agentRow('terminal'))).drawn()).toEqual(OTHERS)

  // Folded into a run of calls its row is not drawn, so the card stands under the run's fold line.
  const folded = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'ToolGroup' as const, requestId: 'g-live', props: { calls: [{ tool_use_id: 'tu-live', tool: 'Agent', input: {}, isRunning: true, isErrored: false, isInterrupted: false }, { tool: 'Read', input: {}, isRunning: false, isErrored: false, isInterrupted: false }], isActive: true, isExpanded: false } }
  expect(JSON.stringify(await (await $.ui.mount(folded)).drawn())).toContain('Look around')
})

test('two messages that close with the same sentence are two rows: helpers stand under the newer one only', async () => {
  const close = '\n\n- Bitince düzenlemeleri, boyutunu ve ne duyman gerektiğini aktaracağım.\n- Senden beklenen bir şey yok.'
  const earlier = textKey(`Ara haber: müzik yardımcısı son yeniden üretimi ve denetimini bekliyor; sonuç henüz yok.${close}`)
  const newest = textKey(`Ara haber: müzik yardımcısı şimdi iki kavimin müziğinin aynı maçta karşılaşma denemelerini koşturuyor; sonuç henüz yok.${close}`)

  expect(earlier).not.toBe(newest)
  expect(isNewestWords(earlier, newest)).toBe(false)
  expect(isNewestWords(newest, newest)).toBe(true)
  // A row that holds only the last block of what was written is still the newest words.
  expect(isNewestWords(textKey('Sonuçlar gelince hepsini kontrol edeceğim.'), textKey('Beş ajan çalışıyor.\n\nSonuçlar gelince hepsini kontrol edeceğim.'))).toBe(true)
  expect(isNewestWords('', newest)).toBe(false)
  expect(isNewestWords(newest, 'tu-new')).toBe(false)
})
