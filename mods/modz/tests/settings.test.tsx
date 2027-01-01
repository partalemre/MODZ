// The Settings page (hooks/settings.ts, settings-pane.tsx): only what Claude Code lists, in plain words, and a press writes it.
import { expect } from 'claude-code/testing'
import { test } from './budget'

import { setLang } from '../hooks/kit/lang'
import { settingsOf } from '../hooks/settings'
import { stubWorld } from './world'

const PANE = { plugin: 'modz', component: 'Pane', requestId: 'modz', surface: 'desktop', viewport: { columns: 100, rows: 40 }, props: { bodyColumns: 50 } } as const
const row = (key: string, value: unknown, more: object = {}) => ({ key, label: key, kind: 'boolean', value, isLocked: false, ...more })
// A press is answered beside the drawing: a few engine round trips let that finish.
const settle = async ($: any) => {
  for (let turn = 0; turn < 40; turn++) await $.command.run({ command: 'wait', args: '' })
}

test('only the settings Claude Code lists are shown, in groups; a list that is no list shows none', () => {
  setLang('tr')
  const groups = settingsOf([row('theme', 'dark'), row('modz.sayWhy', false), row('filetree.follow', 'on'), row('modz.unknown', true), row('modz.plainWords', { odd: 1 }), null])
  expect(groups.map(group => [group.key, group.settings.map(one => [one.key, one.isOn])])).toEqual([['chat', [['modz.sayWhy', false]]], ['panel', [['filetree.follow', true]]]])
  expect(settingsOf(undefined)).toEqual([])
  setLang(undefined)
})

test('a press since the page opened wins over the list; a value set elsewhere that is no choice is still told', () => {
  const rows = [row('modz.sayWhy', false), row('done-ping.thresholdSeconds', 90), row('done-ping.soundPack', 'soft')]
  const settings = settingsOf(rows, new Map([['modz.sayWhy', true]])).flatMap(group => group.settings)
  expect(settings.map(one => [one.key, one.value, one.other])).toEqual([['modz.sayWhy', true, null], ['done-ping.thresholdSeconds', 90, '90'], ['done-ping.soundPack', 'soft', null]])
})

test('the hub opens the page; a press writes the choice, a refused one says so and changes nothing', async ($: any, on: any) => {
  const written: unknown[] = []
  let isRefusing = false
  const rows = [row('modz.sayWhy', false), row('filetree.follow', 'on'), row('done-ping.soundPack', 'off'), row('modz.openOnStart', false, { isLocked: true })]
  stubWorld(on, { config: rows })
  on('config.set', (_: unknown, e: { key: string; value: unknown }) => {
    if (isRefusing) return { deny: 'locked' }
    written.push([e.key, e.value])

    return { value: e.value }
  })
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'open-modz-settings' })
  await settle($)
  expect(await ui.find({ type: 'Text', text: 'Her adımın nedenini yaz' })).toBeDefined()
  // What an organization set is told, with nothing to press.
  expect(await ui.find({ key: 'set-on-modz.openOnStart' })).toBeUndefined()

  await ui.press({ key: 'set-on-modz.sayWhy' })
  await settle($)
  expect((await ui.find({ key: 'set-off-modz.sayWhy' }))?.props.label).toBe('Kapat')
  await ui.press({ key: 'set-off-filetree.follow' })
  await settle($)
  await ui.press({ key: 'set-done-ping.soundPack-chime' })
  await settle($)
  expect(written).toEqual([['modz.sayWhy', true], ['filetree.follow', 'off'], ['done-ping.soundPack', 'chime']])
  expect(await ui.find({ type: 'Text', text: '✓ Çan' })).toBeDefined()

  isRefusing = true
  await ui.press({ key: 'set-off-modz.sayWhy' })
  await settle($)
  expect(await ui.find({ key: 'set-off-modz.sayWhy' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Kaydedilemedi. Yeniden dene.' })).toBeDefined()
})
