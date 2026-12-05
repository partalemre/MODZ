import { expect } from 'claude-code/testing'

import { test, BAND, setup, spawn } from './fixtures'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

// The strip above the prompt for bin/preview, as the desktop draws it at three widths, in Turkish and English: no
// plan, a plan at step 2 of 6 with a long step, the weekly allowance at 8, 75 and 95 %, two helpers at work.

// The engine's test clock starts at 0: the week's allowance resets four days on.
const DAY = 24 * 3_600_000
const PX_PER_COL = 8.8
const STEP = {
  tr: 'Giriş formundaki hata iletilerini sade Türkçeyle yeniden yaz, her alanın altında göster ve ekran okuyucuya da duyur',
  en: 'Rewrite the sign-in form error messages in plain words, show each one under its field and announce it to screen readers',
}
// Stands for plan-steps (it owns `tasks`) and the MODZ hub (it says it runs).
const STANDS = {
  plugins: [
    {
      name: 'plan-steps',
      register(on: any) {
        on('command.run', { command: 'plan-at' }, async ($: any, e: any) => {
          const steps = Array.from({ length: 6 }, (_, i) => ({ subject: i === 1 ? e.args : `Adım ${i + 1}`, status: i < 1 ? 'completed' : i === 1 ? 'in_progress' : 'pending' }))
          await $.state.set({ plugin: 'plan-steps', key: 'tasks' }, steps)
          return {}
        })
      },
    },
    {
      name: 'modz',
      register(on: any) {
        on('command.run', { command: 'hub-on' }, async ($: any) => {
          await $.state.set({ plugin: 'modz', key: 'isOn' }, true)
          return {}
        })
      },
    },
  ],
}

type Case = { name: string; week: number; hasPlan: boolean; helpers: number; five?: number }
const CASES: Case[] = [
  { name: 'bos', week: 8, hasPlan: false, helpers: 0 },
  { name: 'plan-75', week: 75, hasPlan: true, helpers: 2 },
  { name: 'plan-95', week: 95, hasPlan: true, helpers: 0, five: 40 },
]

for (const lang of ['tr', 'en'] as const) {
  for (const one of CASES) {
    test(`preview strip ${lang} ${one.name}`, STANDS, async ($, on) => {
      const resetsAt = new Date(4 * DAY).toISOString()
      const rateLimits = [{ kind: 'seven_day', percentUsed: one.week, resetsAt }, ...(one.five === undefined ? [] : [{ kind: 'five_hour', percentUsed: one.five, resetsAt }])]
      await setup($, on, { lang, usage: { cost: { usd: 3.42 }, rateLimits } })
      await $.command.run({ command: 'hub-on', args: '' } as never)
      if (one.hasPlan) await $.command.run({ command: 'plan-at', args: STEP[lang] } as never)
      for (let i = 0; i < one.helpers; i += 1) await spawn($, `Helper ${i + 1}`)
      for (const cols of [60, 93, 140]) {
        const ui = await $.ui.mount({ ...BAND, requestId: `strip-${cols}`, surface: 'desktop', props: { ...BAND.props, bodyColumns: cols } })
        const tree = await ui.drawn()
        const framed = { type: 'Box', props: { width: `${Math.floor(cols * PX_PER_COL)}px`, flexDirection: 'column' }, children: [tree] }
        console.log(`@@TREE@@strip-${lang}-${one.name}-${cols}@@${JSON.stringify(framed)}`)
        expect(tree).toBeDefined()
        await ui.unmount()
      }
    })
  }
}
