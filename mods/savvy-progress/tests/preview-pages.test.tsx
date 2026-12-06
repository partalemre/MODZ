import { expect } from 'claude-code/testing'

import { test, PANE, SECOND, finish, prompt, setup, spawn, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Agents page in the states the owner reads it in, Turkish and English, for bin/preview: the main chat alone,
// three agents (one at work, one done with a long report, one failed) and a crew of eight.

const COLS = 52

// One model request of the main loop: no agentId names it, and its row opens.
async function mainStep($: any) {
  const stream = $.turn.step({ turnId: 'main-1', index: 0, model: 'claude-opus-5-5', messageCount: 1 })
  let step = await stream.next()
  while (step.done !== true) step = await stream.next()
}

async function dumpPane($: any, label: string, presses: string[] = []) {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: COLS } })
  for (const key of presses) await ui.press({ key })
  const tree = await ui.drawn()
  console.log('@@TREE@@' + label + '@@' + JSON.stringify({ type: 'Box', props: { width: COLS, flexDirection: 'column' }, children: [tree] }))
  expect(tree).toBeDefined()
  await ui.unmount()
}

const REPORT = {
  tr: '## Özet\nRakiplerin üçü de fiyat sayfasını geçen ay yeniledi; ikisi yıllık planı öne çıkarıyor ve ilk ayı ücretsiz veriyor. **En güçlü fark** bizim kurulum süremiz: onlarda ortalama 40 dakika, bizde 6 dakika. Ayrıntılı tablo ve kaynaklar aşağıda.\n\n| Rakip | Fiyat |\n|---|---|',
  en: '## Summary\nAll three competitors redid their pricing page last month; two now lead with the yearly plan and give the first month free. **Our strongest difference** is setup time: about 40 minutes for them, 6 for us. The full table and sources are below.\n\n| Competitor | Price |\n|---|---|',
}

const TASKS = {
  tr: ['Rakiplerin fiyat sayfalarını karşılaştır ve farkları özetle', 'Açılış sayfasının hero bölümünü yeni metinle yeniden yaz', 'Ödeme sayfasındaki hatayı bul ve testini ekle'],
  en: ['Compare the competitors’ pricing pages and sum up the differences', 'Rewrite the landing page hero with the new copy', 'Find the bug on the checkout page and add a test for it'],
}

async function threeAgents($: any, clock: any, lang: 'tr' | 'en') {
  const [research, hero, bug] = TASKS[lang]
  await spawn($, research!, 'general-purpose')
  await spawn($, hero!, 'general-purpose')
  await spawn($, bug!, 'general-purpose')
  await tool($, { tool: 'WebSearch', query: 'competitor pricing 2026', agentId: 'a1' })
  await tool($, { tool: 'Read', file_path: '/w/site/src/Hero.tsx', agentId: 'a2' })
  await clock.advance(40 * SECOND)
  await tool($, { tool: 'Edit', file_path: '/w/site/src/Hero.tsx', old_string: 'a', new_string: 'b', agentId: 'a2' })
  await tool($, { tool: 'Bash', command: 'npm test -- checkout', agentId: 'a3' })
  await clock.advance(70 * SECOND)
  $.turn.complete({ answer: REPORT[lang], durationMs: 1, isAborted: false, turnId: 'turn-a1', agentId: 'a1', reason: 'answer' })
  await finish($, 'a3', 'error')
  await clock.advance(12 * SECOND)
}

for (const lang of ['tr', 'en'] as const) {
  test(`preview: agents page, the main chat alone (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await prompt($, lang === 'tr' ? 'Ana sayfadaki başlığı düzelt ve mobilde kontrol et' : 'Fix the home page title and check it on mobile')
    await mainStep($)
    await tool($, { tool: 'Read', file_path: '/w/site/src/Home.tsx' })
    await clock.advance(30 * SECOND)
    await dumpPane($, `agents-main-only-${lang}`)
  })

  test(`preview: agents page, three agents (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await threeAgents($, clock, lang)
    await dumpPane($, `agents-three-${lang}`)
    await dumpPane($, `agents-three-open-${lang}`, ['open-a1'])
  })

  test(`preview: agents page, a crew of eight (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await threeAgents($, clock, lang)
    for (let n = 4; n <= 8; n++) {
      await spawn($, `${lang === 'tr' ? 'Bölüm' : 'Section'} ${n}: ${TASKS[lang][n % 3]}`, 'general-purpose')
      await tool($, { tool: 'Grep', pattern: 'price', path: '/w/site/src', agentId: `a${n}` })
      await clock.advance(9 * SECOND)
    }
    await finish($, 'a4')
    await finish($, 'a5')
    await dumpPane($, `agents-eight-${lang}`)
  })
}
