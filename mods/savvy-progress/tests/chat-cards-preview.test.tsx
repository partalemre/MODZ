import { expect } from 'claude-code/testing'

import { test, SECOND, finish, modelStep, setup, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The agent cards in the conversation for bin/preview, in Turkish and English: one agent at work that made the same
// call twice, one with a long reason for its step, one that ended with a three-sentence report, one that failed.
// They stand under a folded run of the four Agent calls, so each card says its task. The tree is wrapped in a box
// as wide as the transcript column (8 px a column).
const COLUMNS = 90

const WORDS = {
  tr: {
    tasks: ['İlan sitelerini tara', 'Başvuru mektubunu düzelt', 'Kart testlerini yaz', 'Fatura tablolarını taşı'],
    why: 'Mektubun ikinci paragrafı şirketin aradığı üç beceriyi hiç anmıyor; önce ilandaki maddeleri tek tek çıkarıp her birine özgeçmişten somut bir örnek eşleştiriyorum, sonra paragrafı bu örneklerle yeniden yazacağım ki okuyan kişi ilk bakışta uyumu görsün.',
    report: 'Kart artık gerçek yazıyla çiziliyor ve sütun genişliğinde satır kaydırıyor. Dört yeni test eklendi, hepsi geçiyor. Masaüstünde gerçek uygulamada henüz denenmedi.',
  },
  en: {
    tasks: ['Scan the job boards', 'Fix the cover letter', 'Write the card tests', 'Move the billing tables'],
    why: 'The second paragraph of the letter never names the three skills the company asks for; I am pulling each requirement out of the posting and matching it with a concrete example from the résumé, then I will rewrite the paragraph around those examples.',
    report: 'The card is now drawn as real text and wraps to the column. Four new tests were added and all pass. It has not been tried in the real desktop app yet.',
  },
} as const

const BROWSE = { tool: 'mcp__browse__execute', code: "await page.goto('https://www.linkedin.com/jobs/search?keywords=solutions%20engineer')\nreturn await snapshot()" }

async function crew($: any, clock: any, lang: 'tr' | 'en') {
  const words = WORDS[lang]
  for (const [i, task] of words.tasks.entries()) await $.agent.spawn({ prompt: 'do it', description: task, subagentType: 'general-purpose', tool_use_id: `tu-${i + 1}` } as any)
  for (const id of ['a1', 'a2', 'a3', 'a4']) await modelStep($, id, 'medium')
  const call = async (agentId: string, input: Record<string, unknown>) => {
    await clock.advance(7 * SECOND)
    await tool($, { ...input, agentId })
  }
  await call('a1', { tool: 'Read', file_path: '/w/notes/hedef-roller.md' })
  await call('a1', BROWSE)
  await call('a1', BROWSE)
  await call('a2', { tool: 'Read', file_path: '/w/basvuru/mektup.md' })
  await tool($, { tool: 'mcp__savvy-progress__step', done: 2, total: 4, note: words.why, agentId: 'a2' })
  await call('a3', { tool: 'Bash', command: 'claude plugin test mods/savvy-progress' })
  await $.turn.complete({ answer: words.report, durationMs: 1, isAborted: false, turnId: 'turn-a3', agentId: 'a3', reason: 'answer' })
  await call('a4', { tool: 'Bash', command: 'npm run migrate' })
  await finish($, 'a4', 'error')
}

const run = { plugin: 'savvy-progress', surface: 'desktop' as const, component: 'ToolGroup' as const, requestId: 'g-crew' }
const calls = [1, 2, 3, 4].map(n => ({ tool_use_id: `tu-${n}`, tool: 'Agent', input: {}, isRunning: n < 3, isErrored: false, isInterrupted: false }))

for (const lang of ['tr', 'en'] as const) {
  test(`preview: chat cards, four agents (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await crew($, clock, lang)
    const ui = await $.ui.mount({ ...run, viewport: { columns: COLUMNS + 10, rows: 40 }, props: { calls, isActive: true, isExpanded: false } })
    const tree = await ui.drawn()
    console.log(`@@TREE@@chat-cards-${lang}@@${JSON.stringify({ type: 'Box', props: { width: COLUMNS, flexDirection: 'column' }, children: [tree] })}`)
    expect(JSON.stringify(tree)).toContain(WORDS[lang].tasks[3])
  })
}
