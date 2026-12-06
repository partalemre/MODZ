import { biggestFirst, factsOf, metaOf, noteOf, shortName, stateOf } from './card-facts'
import type { Tone } from './card-facts'
import type { IconName } from './kit/icons'
import { fileBadgePart } from './kit/svg-shapes'
import { baseline, iconEl, mono, outlineEl, place, rectEl, sans, textEl, toPic, TYPE } from './kit/svg-core'
import type { Role } from './kit/tokens'
import type { SvgPic } from './kit/svg-core'
import { fitText } from './kit/svg-metrics'
import { words } from './words'
import type { PrEntry, PrView } from '../types'

const PAD = 14
const RADIUS = 10
const META = 12
const LINE_H = 18
const HEAD_H = 22
const TITLE_H = 20
const FILE_H = 20
const GAP = 8
const BADGE_W = 26
const CHIP_GAP = 14
const COUNT_SIZE = 11.5
const PILL = { height: 22, pad: 9, icon: 12, iconGap: 5, size: 11.5, weight: 600 }
const FACT_GAP = 18
const BAR = { width: 56, height: 6 }
const ALT_FILES = 5

type Row = { height: number; draw: (y: number) => string }
type Paint = Role | 'lo'

const STATE_ICON: Record<string, IconName> = { open: 'branch', merged: 'branch', closed: 'x', draft: 'pencil' }

const fit = (text: string, max: number, size: number, weight?: number): string => fitText(text, max, sans(size, weight))
const roleOf = (tone: Tone): Paint => (tone === 'mid' ? 'lo' : tone)
const stateKey = (view: PrView): string => (view.state === 'open' && view.isDraft ? 'draft' : view.state)

// The state as GitHub colours it, tinted, then the PR's address beside it.
function headRow(entry: PrEntry, view: PrView, width: number): Row {
  const state = stateOf(view)
  const paint = roleOf(state.tone)
  const pillW = PILL.pad * 2 + PILL.icon + PILL.iconGap + sans(PILL.size, PILL.weight)(state.text)
  const tint = paint === 'lo' ? 'track' : `${paint}-tint`

  return {
    height: HEAD_H,
    draw: y => [
      rectEl({ x: PAD, y, width: pillW, height: PILL.height, radius: PILL.height / 2, paint: tint }),
      iconEl({ name: STATE_ICON[stateKey(view)] ?? 'branch', x: PAD + PILL.pad, y: y + (PILL.height - PILL.icon) / 2, size: PILL.icon, paint }),
      textEl({ x: PAD + PILL.pad + PILL.icon + PILL.iconGap, y: baseline(y, PILL.height, PILL.size), text: state.text, size: PILL.size, weight: PILL.weight, paint }),
      textEl({ x: PAD + pillW + 10, y: baseline(y, HEAD_H, META), text: fit(`${entry.repo} #${entry.number}`, width - PAD * 2 - pillW - 10, META, TYPE.eyebrow.weight), size: META, weight: TYPE.eyebrow.weight, paint: 'mid' }),
    ].join(''),
  }
}

function titleRow(view: PrView, width: number): Row {
  const { size, weight } = TYPE.title

  return { height: TITLE_H, draw: y => textEl({ x: PAD, y: baseline(y, TITLE_H, size), text: fit(view.title, width - PAD * 2, size, weight), size, weight, paint: 'hi' }) }
}

function lineRow(text: string, width: number): Row {
  return {
    height: LINE_H,
    draw: y => textEl({ x: PAD, y: baseline(y, LINE_H, META), text: fit(text, width - PAD * 2, META), size: META, paint: 'lo' }),
  }
}

// Checks, review and mergeability, each value in its own tone; only an open PR has them left to tell.
function factsRow(view: PrView, width: number): Row {
  const measure = sans(META)

  return {
    height: LINE_H,
    draw: y => {
      const line = baseline(y, LINE_H, META)
      let x = PAD
      const parts: string[] = []
      for (const fact of factsOf(view)) {
        const used = measure(fact.label) + 5 + measure(fact.value)
        if (x + used > width - PAD) break
        parts.push(textEl({ x, y: line, text: fact.label, size: META, paint: 'lo' }))
        parts.push(textEl({ x: x + measure(fact.label) + 5, y: line, text: fact.value, size: META, weight: 600, paint: roleOf(fact.tone) }))
        x += used + FACT_GAP
      }

      return parts.join('')
    },
  }
}

// How many files and lines, with a bar that splits added from removed.
function statsRow(view: PrView, width: number): Row {
  const files = words().files(view.changedFiles)
  const plus = `+${view.additions}`
  const minus = `−${view.deletions}`
  const stats = mono(COUNT_SIZE)
  const total = view.additions + view.deletions
  const added = total === 0 ? 0 : Math.round((BAR.width * view.additions) / total)
  const barX = width - PAD - BAR.width

  return {
    height: LINE_H,
    draw: y => {
      const line = baseline(y, LINE_H, META)
      const plusX = PAD + sans(META)(files) + 10
      const barY = y + (LINE_H - BAR.height) / 2
      const bar = { y: barY, height: BAR.height, radius: BAR.height / 2 }

      return [
        textEl({ x: PAD, y: line, text: files, size: META, paint: 'mid' }),
        textEl({ x: plusX, y: line, text: plus, size: COUNT_SIZE, paint: 'ok', isMono: true }),
        textEl({ x: plusX + stats(plus) + 6, y: line, text: minus, size: COUNT_SIZE, paint: 'danger', isMono: true }),
        rectEl({ ...bar, x: barX, width: BAR.width, paint: total === 0 ? 'track' : 'danger' }),
        added === 0 ? '' : rectEl({ ...bar, x: barX, width: added, paint: 'ok' }),
      ].join('')
    },
  }
}

// As many chips as the row holds, largest change first, then how many more.
function filesRow(view: PrView, width: number): Row {
  const measure = sans(META)
  const more = words().moreFiles
  const end = width - PAD

  return {
    height: FILE_H,
    draw: y => {
      const parts: string[] = []
      let x = PAD
      const files = biggestFirst(view)
      for (const [i, file] of files.entries()) {
        const name = shortName(file.path)
        const chip = BADGE_W + 6 + measure(name)
        const left = view.changedFiles - i - 1
        const reserve = left > 0 ? measure(more(left)) + CHIP_GAP : 0
        if (x + chip + reserve > end) {
          parts.push(textEl({ x, y: baseline(y, FILE_H, META), text: more(view.changedFiles - i), size: META, paint: 'lo' }))

          return parts.join('')
        }
        parts.push(place(fileBadgePart({ name: file.path }).body, x, y + 2))
        parts.push(textEl({ x: x + BADGE_W + 6, y: baseline(y, FILE_H, META), text: name, size: META, paint: 'mid' }))
        x += chip + CHIP_GAP
      }

      return parts.join('')
    },
  }
}

function rowsOf(entry: PrEntry, view: PrView, opts: { now: number; width: number }): Row[] {
  const { width, now } = opts
  const note = noteOf(entry, now)
  const meta = metaOf(view, now)
  const rows = [headRow(entry, view, width), titleRow(view, width)]
  if (meta !== '') rows.push(lineRow(meta, width))
  if (view.state === 'open') rows.push(factsRow(view, width))
  rows.push(statsRow(view, width))
  if (view.files.length > 0) rows.push(filesRow(view, width))
  if (note !== null) rows.push(lineRow(note, width))

  return rows
}

function altOf(entry: PrEntry, view: PrView, now: number): string {
  const facts = view.state === 'open' ? factsOf(view).map(fact => `${fact.label}: ${fact.value}`) : []
  const counts = `${words().files(view.changedFiles)} +${view.additions} −${view.deletions}`
  const names = biggestFirst(view).slice(0, ALT_FILES).map(file => shortName(file.path))
  const head = `${stateOf(view).text} ${entry.repo} #${entry.number}`

  return [head, view.title, metaOf(view, now), ...facts, counts, ...names, noteOf(entry, now)].filter(Boolean).join(' · ')
}

// Drawn only once gh has answered: a card of blanks would tell less than the link already does.
export function cardSvg(entry: PrEntry & { view: PrView }, opts: { now: number; width: number }): SvgPic {
  const { width, now } = opts
  const rows = rowsOf(entry, entry.view, opts)
  const height = rows.reduce((sum, row) => sum + row.height + GAP, PAD * 2 - GAP)
  const box = { x: 0, y: 0, width, height, radius: RADIUS, paint: 'card' }
  let y = PAD
  const body = rows.map(row => {
    const drawn = row.draw(y)
    y += row.height + GAP

    return drawn
  })

  return toPic({ body: [rectEl(box), outlineEl({ ...box, paint: 'line' }), ...body].join(''), width, height, alt: altOf(entry, entry.view, now) })
}
