import { expect } from 'claude-code/testing'

import { COURIER_CALLS, courierOutput, couriers } from './couriers'
import { BAND, PANE, SECOND, finish, setup, test, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// One busy session for the combined preview (AjanEkibi/kanit/modz-tasarim/butun): plan step 2 of 6, three Claude
// helpers (one at work, one done with a report, one failed) and two couriers (ChatGPT done with its report and
// tokens, Gemini maybe waiting). It prints the Agents page, its open card, the band with the strip, the chat cards,
// and the hub card this mod writes (the hub preview in mods/modz draws that card).

const COLS = 52
const PANE_COLS = [34, 50, 80]
const STRIP_COLS = [60, 93, 140]
const MINUTE = 60 * SECOND

const WORDS = {
  tr: {
    steps: ['Giriş formunu incele', 'Giriş formunu bağla ve hataları açık açık göster', 'Mobil görünümü düzelt', 'Testleri yaz', 'Belgeyi güncelle', 'Yayına al'],
    tasks: ['Form doğrulamasını yaz ve hata sözlerini ekle', 'Giriş sayfasının erişilebilirliğini denetle', 'Ödeme sayfasındaki hatayı bul ve testini ekle'],
    report: 'Erişilebilirlik denetimi bitti: üç düğmenin adı yok ve hata sözleri ekran okuyucuya ulaşmıyor. İkisi için düzeltme önerisi raporda.',
    couriers: ['köprü betiğini incele ve zaman aşımlarını bul', 'kurulum belgesini baştan sona gözden geçir'] as [string, string],
  },
  en: {
    steps: ['Read the login form', 'Wire up the login form and say its errors plainly', 'Fix the mobile layout', 'Write the tests', 'Update the docs', 'Ship it'],
    tasks: ['Write the form validation and its error words', 'Check the login page for accessibility', 'Find the bug on the checkout page and add a test for it'],
    report: 'The accessibility check is done: three buttons have no name and the error words never reach a screen reader. The report suggests fixes for two.',
    couriers: ['read the bridge script and find its timeouts', 'review the setup guide from start to end'] as [string, string],
  },
}

// Stand-ins for plan-steps (it owns `tasks`) and the MODZ hub (it says it runs): only an owner writes its value.
const HUB = {
  name: 'modz',
  register(on: any) {
    on('command.run', { command: 'hub-on' }, async ($: any) => {
      await $.state.set({ plugin: 'modz', key: 'isOn' }, true)
      return {}
    })
  },
}

const PLAN = {
  name: 'plan-steps',
  register(on: any) {
    on('command.run', { command: 'plan-set' }, async ($: any, e: any) => {
      const titles = JSON.parse(e.args) as string[]
      await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, titles.map((subject, i) => ({ id: `s${i}`, subject, status: i === 0 ? 'completed' : i === 1 ? 'in_progress' : 'pending' })))
      return {}
    })
    on('command.run', { command: 'read-hub' }, async ($: any) => ({ text: JSON.stringify((await $.state.get({ plugin: 'savvy-progress', key: 'hub' })).value ?? null) }))
  },
}

const print = (label: string, tree: unknown, cols = COLS) =>
  console.log('@@TREE@@' + label + '@@' + JSON.stringify({ type: 'Box', props: { width: cols, flexDirection: 'column' }, children: [tree] }))

async function busy($: any, on: any, lang: 'tr' | 'en') {
  const w = WORDS[lang]
  const soon = (minutes: number) => new Date(minutes * MINUTE).toISOString()
  const rateLimits = [{ kind: 'five_hour', percentUsed: 44, resetsAt: soon(150) }, { kind: 'seven_day', percentUsed: 17, resetsAt: soon(4 * 24 * 60) }]
  const { clock } = await setup($, on, { lang, output: courierOutput, usage: { cost: { usd: 3.42 }, rateLimits } })
  await $.command.run({ command: 'hub-on', args: '' } as never)
  await $.command.run({ command: 'plan-set', args: JSON.stringify(w.steps) } as never)
  for (const [i, task] of w.tasks.entries()) await $.agent.spawn({ prompt: 'do it', description: task, subagentType: 'general-purpose', tool_use_id: `tu-${i + 1}` } as any)
  await tool($, { tool: 'Edit', file_path: '/w/site/src/LoginForm.tsx', old_string: 'a', new_string: 'b', agentId: 'a1' })
  await tool($, { tool: 'Read', file_path: '/w/site/src/Login.tsx', agentId: 'a2' })
  await tool($, { tool: 'Bash', command: 'npm test -- checkout', agentId: 'a3' })
  await clock.advance(40 * SECOND)
  $.turn.complete({ answer: w.report, durationMs: 1, isAborted: false, turnId: 'turn-a2', agentId: 'a2', reason: 'answer' })
  await finish($, 'a3', 'error')
  await couriers($, { clock, lang, before: 3, tasks: w.couriers })
  await tool($, { tool: 'Read', file_path: '/w/site/src/validate.ts', agentId: 'a1' })
}

const CALLS = [1, 2, 3].map(n => ({ tool_use_id: `tu-${n}`, tool: 'Agent', input: {}, isRunning: n === 1, isErrored: false, isInterrupted: false }))

for (const lang of ['tr', 'en'] as const) {
  test(`preview: the whole busy session (${lang})`, { plugins: [HUB, PLAN] }, async ($: any, on: any) => {
    await busy($, on, lang)
    // Every width shut first, then the card opened once (the pane's own state) and every width again.
    for (const isOpen of [false, true]) {
      for (const cols of PANE_COLS) {
        const page = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: cols } })
        if (isOpen && cols === PANE_COLS[0]) await page.press({ key: 'open-a5' })
        print(`agents${isOpen ? '-open' : ''}-${lang}-${cols}`, await page.drawn(), cols)
        await page.unmount()
      }
    }
    for (const cols of STRIP_COLS) {
      const band = await $.ui.mount({ ...BAND, requestId: `strip-${cols}`, surface: 'desktop', props: { ...BAND.props, bodyColumns: cols } })
      print(`strip-${lang}-${cols}`, await band.drawn(), cols)
      await band.unmount()
    }
    const chat = await $.ui.mount({ plugin: 'savvy-progress', surface: 'desktop', component: 'ToolGroup', requestId: 'g-all', viewport: { columns: 80, rows: 40 }, props: { calls: [...CALLS, ...COURIER_CALLS], isActive: true, isExpanded: false } } as any)
    print(`chat-${lang}`, await chat.drawn(), 70)
    const card = JSON.parse(((await $.command.run({ command: 'read-hub', args: '' } as never)) as { text: string }).text)
    console.log(`@@CARD@@${lang}@@${JSON.stringify(card)}`)
    expect(card.live.lines.length).toBeGreaterThan(0)
  })
}
