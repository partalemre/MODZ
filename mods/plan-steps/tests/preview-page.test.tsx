import { expect, mock, test } from 'claude-code/testing'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The Plan page in the states the owner reads it in, Turkish and English, for bin/preview: six steps at the second
// with two helper agents on it, a finished plan, and a step whose words run to 180 characters.

const MIN = 60_000
const COLS = 52

const TITLES = {
  tr: ['Rakiplerin fiyat sayfalarını topla', 'Açılış sayfasının metnini yeniden yaz', 'Görselleri hazırla', 'Ödeme sayfasını bağla', 'Testleri çalıştır', 'Yayına al'],
  en: ['Collect the competitors’ pricing pages', 'Rewrite the landing page copy', 'Prepare the images', 'Connect the checkout page', 'Run the tests', 'Publish'],
}
const LONG = {
  tr: 'Ödeme sayfasındaki hata mesajlarını sade Türkçeye çevir, her hata için kişiye ne yapacağını söyleyen tek bir cümle yaz ve bunları hem masaüstünde hem telefonda tek tek dene, not al',
  en: 'Rewrite every error message on the checkout page in plain words, give each one a single sentence that tells the person what to do next, and try each of them on desktop and a phone.',
}

const todosOf = (titles: string[], current: number) =>
  titles.map((content, k) => ({ content, activeForm: content, status: k < current ? 'completed' : k === current ? 'in_progress' : 'pending' }))

const paneOf = {
  plugin: 'plan-steps', component: 'Pane', requestId: 'plan-steps', surface: 'desktop', viewport: { columns: 160, rows: 40 },
  props: { title: 'Plan', isFocused: false, bodyColumns: COLS, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

async function setup($: any, on: any, lang: 'tr' | 'en') {
  const clock = mock.clock(on)
  mock.env(on, lang === 'tr' ? { MODZ_LANG: 'tr' } : {})
  for (const name of ['command.register', 'ui.log', 'ui.status']) on(name, () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/w' }))
  on('config.list', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.render', () => ({ type: 'engine', ref: 1 }))
  on('fs.read', () => ({ value: '' }))
  let agents = 0
  on('tool.call', (_: any, e: any) => (e.tool === 'Agent' ? { result: { status: 'async_launched', agentId: `ag-${++agents}`, content: [] } } : { result: 'ok' }))
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/w' })
  return clock
}

async function dump($: any, label: string) {
  await $.command.run({ command: 'steps', args: '' })
  const pane = await $.ui.mount(paneOf)
  const tree = await pane.drawn()
  console.log(`@@TREE@@${label}@@` + JSON.stringify({ type: 'Box', props: { width: COLS, flexDirection: 'column' }, children: [tree] }))
  expect(tree).toBeDefined()
  await pane.unmount()
}

for (const lang of ['tr', 'en'] as const) {
  test(`preview: plan page, six steps at the second with two agents (${lang})`, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], 0) })
    await clock.advance(6 * MIN)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], 1) })
    await $.tool.call({ tool: 'Agent', description: lang === 'tr' ? 'Başlık ve alt başlık için üç seçenek yaz' : 'Write three options for the title and subtitle', prompt: 'p' })
    await $.tool.call({ tool: 'Agent', description: lang === 'tr' ? 'Rakip metinlerindeki ortak sözleri çıkar' : 'Pull the shared phrases out of the competitors’ copy', prompt: 'p' })
    await $.tool.call({ tool: 'Edit', file_path: '/w/site/src/Hero.tsx', old_string: 'a', new_string: 'b' })
    await clock.advance(3 * MIN)
    await dump($, `plan-step-two-${lang}`)
  })

  test(`preview: plan page, step 2 of 6 with a Claude helper and two couriers (${lang})`, async ($: any, on: any) => {
    // The crew as savvy-progress recorded it: plan-steps names a courier, and dresses each crab, only from that mod's
    // own record. The session works on Fable (writing), the Claude helper on Haiku (testing).
    const run = (o: Record<string, unknown>) => ({ type: 'general-purpose', description: 'd', status: 'running', startedAt: 0, steps: 1, toolCount: 1, ...o })
    const crew = [run({ id: 'main', isMain: true, type: 'main', model: 'claude-fable-5-2', trade: 'write', crew: { kind: 'working', since: 0 } }),
      run({ id: 'a1', toolUseId: 'tu-1', type: 'savvy-careful', model: 'claude-haiku-4-5', trade: 'test', look: 1 }),
      run({ id: 'a2', toolUseId: 'tu-2', model: 'claude-sonnet-4-6', look: 2, outside: { worker: 'chatgpt', task: lang === 'tr' ? 'köprü betiğini incele ve zaman aşımlarını bul' : 'read the bridge script and find its timeouts' } }),
      run({ id: 'a3', toolUseId: 'tu-3', model: 'claude-sonnet-4-6', look: 3, outside: { worker: 'gemini', task: lang === 'tr' ? 'kurulum belgesini baştan sona gözden geçir' : 'review the setup guide from start to end' } })]
    on('state.get', { plugin: 'savvy-progress', key: 'agents' }, () => ({ value: { value: crew, version: 1 } }))
    const clock = await setup($, on, lang)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], 0) })
    await clock.advance(6 * MIN)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], 1) })
    const tasks = lang === 'tr'
      ? ['Form doğrulamasını yaz ve hata sözlerini ekle', 'Sol: köprü betiğini incele ve zaman aşımlarını bul', 'Neon: kurulum belgesini baştan sona gözden geçir']
      : ['Write the form validation and its error words', 'Sol: read the bridge script and find its timeouts', 'Neon: review the setup guide from start to end']
    for (const [n, description] of tasks.entries()) await $.tool.call({ tool: 'Agent', tool_use_id: `tu-${n + 1}`, description, prompt: 'p' })
    await clock.advance(3 * MIN)
    await dump($, `plan-all-${lang}`)
  })

  test(`preview: plan page, every step done (${lang})`, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    for (let k = 0; k <= TITLES[lang].length; k++) {
      await $.tool.call({ tool: 'TodoWrite', todos: todosOf(TITLES[lang], k) })
      await clock.advance(4 * MIN)
    }
    await dump($, `plan-done-${lang}`)
  })

  test(`preview: plan page, a step of 180 characters (${lang})`, async ($: any, on: any) => {
    const clock = await setup($, on, lang)
    const titles = [TITLES[lang][0]!, LONG[lang], ...TITLES[lang].slice(4)]
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(titles, 0) })
    await clock.advance(5 * MIN)
    await $.tool.call({ tool: 'TodoWrite', todos: todosOf(titles, 1) })
    await clock.advance(MIN)
    await dump($, `plan-long-${lang}`)
  })
}
