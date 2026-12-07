// A chat row's opener and whether its card is open (2026-12-07). The owner found the hover reveal broken: the row grew
// the instant the pointer touched it, everything under it jumped, and moving the mouse across the chat opened and
// shut rows in a cascade. Now nothing in the chat opens on hover (the hover card floats in the modz panel instead,
// plain-inspect.tsx), and the card under the row opens on a press of a small link at the end of the row's own line,
// so no row grows by a control. One card is open at a time: opening another shuts the last, unless the person kept
// it open. Each card's state is its own value, by its call's id, so a press redraws two rows, not the whole chat.
import type { EngineInterface, RenderElement } from 'claude-code'

import { pick } from './kit/lang'

export type Open = '' | 'open' | 'kept'
type Ui = Record<string, any>

const WORDS = { en: { open: 'details ▸', shut: 'close ▾' }, tr: { open: 'ayrıntı ▸', shut: 'kapat ▾' } }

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

// The opener's link: an address only this mod answers (`onLinkPress`), never opened as a page.
const hrefOf = (id: string): string => `https://modz.invalid/peek/${encodeURIComponent(id)}`

/** The row's opener: a small dim link at the end of the row's own line, "ayrıntı ▸" or "kapat ▾". A Markdown line is
 *  text-high, so the row is as tall with it as without it; a press on it opens or shuts the card. */
export function opener(ui: Ui, at: { id: string; open: Open; lang: 'en' | 'tr'; onPress: () => void }): RenderElement {
  const { Markdown } = ui
  const href = hrefOf(at.id)
  const words = WORDS[at.lang]

  return <Markdown key={`peek-${at.id}`} text={`[${at.open === '' ? words.open : words.shut}](${href})`} dimColor onLinkPress={() => at.onPress()} pressableLinks={[href]} />
}

// The command copied, and the person told whether it was: the desktop's app writes its own clipboard.
export async function copied($: EngineInterface, text: string, press: unknown): Promise<void> {
  const surface = (press as { surface?: never }).surface
  const result = await $.ui.copy(surface === undefined ? { text } : { text, surface })
  $.ui.toast(pick(COPY_WORDS)[result.isCopied ? 'done' : 'failed'])
}

const COPY_WORDS = { en: { done: 'Copied', failed: 'Could not copy' }, tr: { done: 'Kopyalandı', failed: 'Kopyalanamadı' } }
