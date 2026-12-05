import { expect } from 'claude-code/testing'

import { test, PANE, SECOND, finish, modelStep, setup, tool } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Agents page for bin/preview at 34, 50 and 80 columns, with the owner's real-life texts: no helper, three (one
// at work, one done with a long markdown report holding a path and a list, one failed), fourteen, and an open card.
// The wrapper cuts what runs past the pane, as the app's side panel does, so a row too wide shows in the picture.

const WIDTHS = [34, 50, 80]

async function dumpPane($: any, label: string, presses: string[] = []) {
  // A press is kept in the panel's state: pressed once, it holds for every width.
  for (const [i, cols] of WIDTHS.entries()) {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: cols } })
    if (i === 0) for (const key of presses) await ui.press({ key })
    const tree = await ui.drawn()
    console.log(`@@TREE@@${label}-${cols}@@${JSON.stringify({ type: 'Box', props: { width: cols, overflow: 'hidden', flexDirection: 'column' }, children: [tree] })}`)
    expect(tree).toBeDefined()
    await ui.unmount()
  }
}

const BRIEF = {
  tr: 'Sen çatalsın: yalnız mods/plan-steps/hooks, mods/modz/hooks/{pages/*,now.ts,now-pane.tsx,first-run.tsx,footer.tsx,upkeep-pane.tsx,upkeep-words.ts,plain-*.ts*,words.ts,view.ts} ve kit/plain*.ts alanını denetle, aynı 6 maddeye göre (basma doğruluğu, motorun reddedeceği şeyler, boş etiketler).\nRaporu /Users/me/Projects/AjanEkibi/kanit/modz-tasarim-denetim-rapor.md dosyasına yaz.\nHiçbir şeyi düzenleme, çalıştırma.\nSonunda tek paragraf özet ver.',
  en: 'You are a fork: audit only mods/plan-steps/hooks, mods/modz/hooks/{pages/*,now.ts,now-pane.tsx,first-run.tsx,footer.tsx,upkeep-pane.tsx,upkeep-words.ts,plain-*.ts*,words.ts,view.ts} and kit/plain*.ts against the same 6 points (press correctness, what the engine refuses, blank labels).\nWrite the report to /Users/me/Projects/AjanEkibi/kanit/modz-design-audit-report.md.\nEdit nothing, run nothing.\nEnd with a one-paragraph summary.',
}

const REPORT = {
  tr: 'Denetimi bitirdim. Raporu /Users/me/Projects/AjanEkibi/kanit/modz-tasarim-denetim-rapor.md dosyasına yazdım; hiçbir şeyi düzenlemedim, çalıştırmadım, uygulamaya dokunmadım.\n\n## Bulgular\n- **Basma doğruluğu:** `footer.tsx` içindeki düğme etiketi sayıyı taşıyor, her çizimde değişiyor.\n- **Boş etiket:** `kit/press.tsx` `PressRow` hâlâ U+3164 kullanıyor.\n- Motorun reddedeceği bir şey bulunmadı.\n\n## Önerilen sıra\n1. Etiketi sabitle, sayıyı yanındaki metne taşı.\n2. `PressRow` yerine gerçek etiketli düğme.\n\nAyrıntılar ve satır numaraları raporda.',
  en: 'I finished the audit. The report is at /Users/me/Projects/AjanEkibi/kanit/modz-design-audit-report.md; I edited nothing, ran nothing and did not touch the app.\n\n## Findings\n- **Press correctness:** the button label in `footer.tsx` carries the count and changes on every draw.\n- **Blank label:** `kit/press.tsx` `PressRow` still uses U+3164.\n- Nothing the engine would refuse was found.\n\n## Suggested order\n1. Pin the label, move the count to the text beside it.\n2. A real labelled button in place of `PressRow`.\n\nDetails and line numbers are in the report.',
}

const TASKS = {
  tr: ['Denetim bulgularını düzelt', 'Denetim: yeni tasarım dalı', 'plan-steps ve modz sayfalarını denetle', 'Şerit hareketlerini incele', 'Kancaları denetle', 'Hub düğmelerini say', 'Plan sayfası metinleri', 'Sade dil taraması', 'Rus dili eksikleri', 'Paket boyutunu ölç', 'Basma kaydını oku', 'Kit kopyalarını eşitle', 'Masaüstü testleri', 'Bağımsız inceleme'],
  en: ['Fix the audit findings', 'Audit: the new design branch', 'Audit the plan-steps and modz pages', 'Review the strip motion', 'Audit the hooks', 'Count the hub buttons', 'Plan page wording', 'Plain words sweep', 'Missing Russian words', 'Measure the bundle size', 'Read the press record', 'Sync the kit copies', 'Desktop tests', 'Independent review'],
}

const spawnBrief = ($: any, description: string, prompt: string) => $.agent.spawn({ prompt, description, subagentType: 'general-purpose' })
const answer = ($: any, agentId: string, text: string) =>
  $.turn.complete({ answer: text, durationMs: 1, isAborted: false, turnId: `turn-${agentId}`, agentId, reason: 'answer' })

async function three($: any, clock: any, lang: 'tr' | 'en') {
  const [fix, audit, pages] = TASKS[lang]
  await spawnBrief($, fix!, BRIEF[lang])
  await spawnBrief($, audit!, BRIEF[lang])
  await spawnBrief($, pages!, BRIEF[lang])
  for (const id of ['a1', 'a2', 'a3']) await modelStep($, id, 'high')
  await tool($, { tool: 'Read', file_path: '/Users/me/Projects/MODZ/mods/modz/hooks/footer.tsx', agentId: 'a2' })
  await tool($, { tool: 'Grep', pattern: 'PressRow', path: '/Users/me/Projects/MODZ/kit', agentId: 'a2' })
  await tool($, { tool: 'Write', file_path: '/Users/me/Projects/AjanEkibi/kanit/modz-tasarim-denetim-rapor.md', content: '', agentId: 'a2' })
  await tool($, { tool: 'Bash', command: 'bin/modz check plan-steps', agentId: 'a3' })
  await clock.advance(95 * SECOND)
  await tool($, { tool: 'Edit', file_path: '/Users/me/Projects/MODZ/mods/modz/hooks/footer.tsx', old_string: 'a', new_string: 'b', agentId: 'a1' })
  await answer($, 'a2', REPORT[lang])
  await finish($, 'a3', 'error')
  await clock.advance(20 * SECOND)
}

for (const lang of ['tr', 'en'] as const) {
  test(`preview: agents, no helper (${lang})`, async ($, on) => {
    await setup($, on, { lang })
    await dumpPane($, `aj2-zero-${lang}`)
  })

  test(`preview: agents, three (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await three($, clock, lang)
    await dumpPane($, `aj2-three-${lang}`)
    await dumpPane($, `aj2-open-done-${lang}`, ['open-a2'])
    await dumpPane($, `aj2-open-run-${lang}`, ['open-a2', 'open-a1'])
  })

  test(`preview: agents, fourteen (${lang})`, async ($, on) => {
    const { clock } = await setup($, on, { lang })
    await three($, clock, lang)
    for (let n = 4; n <= 14; n++) {
      await spawnBrief($, TASKS[lang][n - 1]!, BRIEF[lang])
      await tool($, { tool: 'Read', file_path: `/Users/me/Projects/MODZ/mods/modz/hooks/pages/agents-${n}.tsx`, agentId: `a${n}` })
      await clock.advance(9 * SECOND)
      if (n !== 14) await answer($, `a${n}`, REPORT[lang])
    }
    await dumpPane($, `aj2-fourteen-${lang}`)
  })
}
