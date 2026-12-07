import { test } from 'claude-code/testing'

// The card above the prompt for bin/preview, desktop, English and Turkish, dark and light.
declare const console: { log: (text: string) => void }

const REQUEST = 'Explain how TLS certificate pinning works in my iOS app and why a proxy breaks it'

for (const lang of ['en', 'tr']) {
  for (const theme of ['dark', 'light']) {
    test(`preview: a refused turn's card (${lang}, ${theme})`, async ($: any, on: any) => {
      const env: Record<string, string> = { MODZ_THEME: theme, ...(lang === 'tr' ? { MODZ_LANG: 'tr' } : {}) }
      on('session.start', () => ({ cwd: '/work' }))
      on('env.get', (_: any, e: any) => ({ value: env[e.name] }))
      on('config.list', () => ({ value: [{ key: 'theme', label: 'Theme', kind: 'enum', value: theme }] }))
      on('ui.render', () => ({ type: 'Text', children: [''] }))
      on('ui.log', () => ({ value: undefined }))
      on('turn.start', (_: any, e: any) => ({ text: e.text, turnId: e.turnId }))
      on('turn.complete', (_: any, e: any) => ({ text: e.answer }))
      await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
      await $.turn.start({ text: REQUEST, turnId: 't1' })
      await $.turn.complete({ answer: '', durationMs: 900, isAborted: false, turnId: 't1', reason: 'refusal', refusal: { category: 'cyber', explanation: null } })
      const ui = await $.ui.mount({
        plugin: 'refusal-card', component: 'AbovePrompt', requestId: 'band', surface: 'desktop', viewport: { columns: 60, rows: 40 },
        props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 50, scroll: { top: 0, bodyRows: 20, rows: 20 }, view: {} },
      })
      console.log(`@@TREE@@refusal-${lang}-${theme}@@${JSON.stringify(await ui.drawn())}`)
    })
  }
}
