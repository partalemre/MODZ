// A chat row's detail control and whether its card is open (2026-12-07). The owner found the hover reveal broken: the
// row grew the instant the pointer touched it, everything under it jumped, and moving the mouse across the chat
// opened and shut rows in a cascade. Now hover only restyles (the control comes up from quiet, the words underline),
// and the card opens on a press of the control, a real labelled button whose label never changes; ▸ or ▾ beside it
// says whether it is open. One card is open at a time: opening another shuts the last, unless the person kept it
// open. Each card's state is its own value, by its call's id, so a press redraws two rows, not the whole chat.
import type { EngineInterface, RenderElement } from 'claude-code'

export type Open = '' | 'open' | 'kept'
type Ui = Record<string, any>

const WORDS = { en: { detail: 'Details' }, tr: { detail: 'Ayrıntı' } }

/** Whether the card of the call `id` is open; read while a row draws, so the row draws again when it changes. The
 *  engine follows the state's address by its literal spelling, so each read and write spells it out. */
export async function openOf($: EngineInterface, id: string): Promise<Open> {
  const { value } = await $.state.get({ plugin: 'modz', key: 'peek', id })

  return value === 'open' || value === 'kept' ? value : ''
}
const setOpen = ($: EngineInterface, id: string, value: Open) => $.state.set({ plugin: 'modz', key: 'peek', id }, value)

// The card open and not kept, if any: the one the next opening shuts. Lost on a reload, when at worst an old card
// stays open until its own control shuts it.
let lastOpen: string | undefined


/** The control's press: opens the card (shutting the last one open, unless kept) or shuts it. */
export async function togglePeek($: EngineInterface, id: string): Promise<void> {
  if ((await openOf($, id)) !== '') {
    await setOpen($, id, '')
    if (lastOpen === id) lastOpen = undefined

    return
  }
  const last = lastOpen
  if (last !== undefined && last !== id && (await openOf($, last)) === 'open') await setOpen($, last, '')
  await setOpen($, id, 'open')
  lastOpen = id
}

/** The card's "keep open" press: a kept card stays open while another opens; pressed again, it is as any other. */
export async function keepPeek($: EngineInterface, id: string): Promise<void> {
  const isKept = (await openOf($, id)) === 'kept'
  await setOpen($, id, isKept ? 'open' : 'kept')
  if (isKept) {
    if (lastOpen !== undefined && lastOpen !== id && (await openOf($, lastOpen)) === 'open') await setOpen($, lastOpen, '')
    lastOpen = id
  } else if (lastOpen === id) lastOpen = undefined
}

/** The row's control: "Ayrıntı" quiet at rest, full under the pointer anywhere on its row; ▸ shut, ▾ open. Both sit
 *  straight in the row's keyed line, with no keyed Box of their own between: a Button's hover follows its nearest keyed
 *  Box, so one around it would light it only under the pointer itself. */
export function detailControl(ui: Ui, at: { id: string; open: Open; lang: 'en' | 'tr'; onPress: () => void }): RenderElement[] {
  const { Button, Text } = ui

  return [
    <Button key={`peek-${at.id}`} label={WORDS[at.lang].detail} plain dimColor hover={{ dimColor: false }} onPress={at.onPress} />,
    <Text key={`${at.id}-mark`} dimColor>{at.open === '' ? '▸' : '▾'}</Text>,
  ]
}
