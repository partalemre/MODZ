import { test } from 'claude-code/testing'

import { slidesFor } from '../hooks/story'
import { parseOutput } from '../hooks/scan'
import { wrappedOf } from '../hooks/stats'
import { OUTPUT, opened, PANE, READS } from './stubs'

/** The test runner's console: bin/preview reads the trees it prints. */
declare const console: { log: (text: string) => void }

const log = async (label: string, ui: any) => console.log(`@@TREE@@${label}@@${JSON.stringify(await ui.drawn())}`)
const READ_TICKS = 5
const PANE_NARROW = 62

// Each page of the story in the pane, names hidden, as the person first sees it.
for (const lang of ['en', 'tr'] as const) {
  test(`preview wrapped pages ${lang}`, { timeoutMs: 60_000 }, async ($: any, on: any) => {
    const { ui, clock } = await opened($, on, { awk: READS, lang })
    for (let tick = 0; tick < READ_TICKS; tick += 1) await clock.advance(1)
    const keys = slidesFor(wrappedOf(parseOutput(OUTPUT), { year: 2026, readAt: 1 }) ?? ({} as never)).map(slide => slide.key)
    for (const [index, key] of keys.entries()) {
      await log(`${lang}-${String(index).padStart(2, '0')}-${key}`, ui)
      await ui.press({ key: 'next' })
    }
    await ui.unmount()
    const narrow = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: PANE_NARROW } })
    await log(`${lang}-pane-400`, narrow)
    await narrow.unmount()
    const terminal = await $.ui.mount({ ...PANE, surface: 'terminal' })
    await log(`${lang}-terminal`, terminal)
  })
}
