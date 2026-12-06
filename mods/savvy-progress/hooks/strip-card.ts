import { fitText, textWidth, xml } from './format'
import { FONT } from './theme'

// The scene's hover cards: what a stone or a crab means, said in words big enough to read, inside the scene's own box.
// A card is drawn in the scene's top layer right after the hit area it belongs to and shown by CSS `:hover` on that
// area alone; it takes no pointer, so it never steals the hover that shows it and never flickers. It stands beside
// its target on the side with more room, its top clamped inside the frame.

const SIZE = 12.5
const LINE = 16
const PAD = { x: 10, y: 8 }
const RADIUS = 8
const GAP = 8
const EDGE = 4
const MAX_W = 300
// Bold runs a little wider than the body text the widths are measured for.
const BOLD = 1.08

/** One line of a card: `label` dim before the words, `tone` a role colour (theme.ts), `max` lines it may wrap to. */
export type CardLine = { text: string; label?: string; isBold?: boolean; tone?: string; max?: number }
/** The thing a card explains: its centre and its half width and height, in scene px. */
export type Target = { x: number; y: number; halfW: number; halfH: number }
export type Box = { width: number; height: number }

// Greedy wrap by measured width; the last allowed line ends in "…" when words are left over.
export function wrap(text: string, maxW: number, max: number): string[] {
  const lines: string[] = []
  let line = ''
  // A word wider than the card alone (a file path) is cut, or it would run out of the card.
  for (const word of text.split(/\s+/).filter(Boolean).map(one => fitText(one, SIZE, maxW))) {
    const next = line === '' ? word : `${line} ${word}`
    if (textWidth(next, SIZE) <= maxW || line === '') line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line !== '') lines.push(line)
  if (lines.length <= max) return lines
  const kept = lines.slice(0, max)
  kept[max - 1] = fitText(`${kept[max - 1]}…`, SIZE, maxW)

  return kept
}

const widthOf = (line: CardLine): number => textWidth(line.label === undefined ? line.text : `${line.label}  ${line.text}`, SIZE) * (line.isBold ? BOLD : 1)

type Laid = { label?: string; text: string; isBold: boolean; tone?: string }

function lay(lines: readonly CardLine[], innerW: number): Laid[] {
  return lines.flatMap(line => {
    const labelW = line.label === undefined ? 0 : textWidth(`${line.label}  `, SIZE)
    const parts = wrap(line.text, innerW - labelW, line.max ?? 1)

    return parts.map((text, i) => ({ text, isBold: line.isBold === true, ...(i === 0 && line.label !== undefined ? { label: line.label } : {}), ...(line.tone === undefined ? {} : { tone: line.tone }) }))
  })
}

const tspan = (l: Laid): string => {
  const label = l.label === undefined ? '' : `<tspan class="cl">${xml(l.label)}</tspan><tspan>  </tspan>`
  const cls = l.tone ?? 'ct'

  return `${label}<tspan class="${cls}"${l.isBold ? ' font-weight="600"' : ''}>${xml(l.text)}</tspan>`
}

// Beside the target on the roomier side; the room on that side at the narrowest scene still holds the card.
function placed(target: Target, size: { w: number; h: number }, box: Box): { x: number; y: number } {
  const right = box.width - (target.x + target.halfW + GAP) - EDGE
  const left = target.x - target.halfW - GAP - EDGE
  const x = right >= size.w || right >= left ? target.x + target.halfW + GAP : target.x - target.halfW - GAP - size.w
  const clampX = Math.min(Math.max(EDGE, x), box.width - EDGE - size.w)
  const y = Math.min(Math.max(EDGE, target.y - size.h / 2), box.height - EDGE - size.h)

  return { x: clampX, y }
}

/** The card for `target`: `id` names it (a preview opens it with `.cd-<id>`). */
export function cardSvg(id: string, lines: readonly CardLine[], target: Target, box: Box): string {
  // As wide as the roomier side of the target lets it be, where `placed` puts it: a card by a crab near one end reads whole.
  const room = Math.max(Math.max(target.x, box.width - target.x) - target.halfW - GAP - EDGE * 2, 140)
  const natural = Math.max(...lines.map(widthOf)) + PAD.x * 2
  const w = Math.ceil(Math.min(MAX_W, room, natural))
  const laid = lay(lines, w - PAD.x * 2)
  const h = laid.length * LINE + PAD.y * 2 - 2
  const at = placed(target, { w, h }, box)
  const text = laid.map((l, i) => `<text x="${PAD.x}" y="${PAD.y + 11.5 + i * LINE}">${tspan(l)}</text>`).join('')

  return `<g class="cd cd-${id}" transform="translate(${at.x.toFixed(1)},${at.y.toFixed(1)})"><rect class="cbg" width="${w}" height="${h}" rx="${RADIUS}" filter="url(#csh)"/><g font-family="${FONT}" font-size="${SIZE}">${text}</g></g>`
}

/** A hit area over a target, followed by its card: hovering the area shows the card and lights the area softly. */
export const hoverPair = (target: Target, card: string): string =>
  `<rect class="hk" x="${(target.x - target.halfW).toFixed(1)}" y="${(target.y - target.halfH).toFixed(1)}" width="${(target.halfW * 2).toFixed(1)}" height="${(target.halfH * 2).toFixed(1)}" rx="6"/>${card}`

export const CARD_DEFS = '<filter id="csh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity=".22"/></filter>'

// Light card on a light panel, dark on a dark one, in alpha inks so they take the hue of the ground behind (rule B).
// The card floats over the scene's own sky, so it is nearly opaque: its words must read over hills and crabs.
export const CARD_CSS = `<style>
.hk{fill:currentColor;color:#000;fill-opacity:0;cursor:default;transition:fill-opacity .12s ease-out}.hk:hover{fill-opacity:.06}
.cd{opacity:0;translate:0 6px;pointer-events:none;transition:opacity .14s ease-out,translate .22s cubic-bezier(.2,.8,.2,1)}.hk:hover+.cd{opacity:1;translate:0 0;transition-delay:.06s}
.lift{transition:translate .2s cubic-bezier(.2,.8,.2,1)}
.cbg{fill:rgba(255,255,255,.96);stroke:rgba(0,0,0,.14);stroke-width:1}.ct{fill:rgba(0,0,0,.9)}.cl{fill:rgba(0,0,0,.52)}
@media (prefers-color-scheme: dark){.hk{color:#fff}.cbg{fill:rgba(12,14,20,.9);stroke:rgba(255,255,255,.14)}.ct{fill:rgba(255,255,255,.92)}.cl{fill:rgba(255,255,255,.52)}}
</style>`

/** The crab whose card is `key` hops while the pointer is on its hit area: the hit areas lie over the crabs, so the area answers for them. */
export const hopCss = (keys: readonly string[]): string => `<style>${keys.map(key => `g:has(>.hk:hover+.cd-${key}) .lift-${key}{translate:0 -5px}`).join('')}</style>`
