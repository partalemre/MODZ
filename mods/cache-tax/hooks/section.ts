// This mod's section of hud-pro's Usage pane: one row (hud-pro draws it, fold.tsx) saying whether the chat is still
// kept ready and what a break would cost, the /cache-tax card's facts folded under it with the commands that change
// it; and the card's rows as plain lines for a host that does not know rows yet. Pure.

import { breakEvenPings, coldUsd, isCold, MAX_PINGS, MAX_PING_OUTPUT, priceOf, untilCold, warmUsd, SOON_MS } from './core'
import type { State } from './core'
import { fmtCount, fmtDuration, fmtUsd } from './fmt'
import { modelName } from './model-switch'
import { rowWords } from './row-words'
import { bandWords } from './ui-words'
import { cardText, heldText, rereadPaidText, say, stateRow } from './words'
import type { UsageRow, UsageSection } from '../types'

function toneOf(s: State, now: number): UsageSection['tone'] {
  const left = untilCold(s, now)

  return isCold(s, now) || (left !== null && left <= SOON_MS) ? 'warn' : 'neutral'
}

function stateOf(s: State, now: number): Pick<UsageRow, 'value' | 'note'> {
  const say = rowWords()
  const usd = coldUsd(s)
  const cost = usd === null ? null : fmtUsd(usd)
  if (s.compacted) return { value: say.restarted }
  // Kept ready before any answer came: nothing is held yet, so there is no time left nor a price to say.
  if (!s.lastRequestAt) return { value: say.waiting }
  if (isCold(s, now)) return { value: say.notReady(fmtDuration(now - s.lastRequestAt)), ...(cost === null ? {} : { note: say.nextReads(cost) }) }

  return { value: say.ready(fmtDuration(untilCold(s, now) ?? 0)), ...(cost === null ? {} : { note: say.ifPaused(cost) }) }
}

function keepText(s: State, now: number): string {
  const always = s.always ? rowWords().always : ''
  if (s.deadline) return `${say().on(heldText(s, now))}${always}${say().cap(MAX_PINGS, MAX_PING_OUTPUT)}`
  if (s.stopped) return `${say().stoppedRow(s.stopped)}${always}`

  return s.always ? say().offUntilNext(fmtDuration(s.alwaysMs)) : rowWords().keepOff
}

function guardText(s: State): string {
  const guard = rowWords().guard
  if (s.guard === 'warn') return guard.warn

  return s.guardFloor ? guard.floor(fmtUsd(s.guardFloor)) : guard.refuse
}

// The break-even can pass what one stretch sends; the line must not promise a break keeping it ready stops short of.
const evenText = (s: State, pings: number): string =>
  say().even(pings, { every: fmtDuration(s.every), span: fmtDuration(pings * s.every) }) + (pings > MAX_PINGS ? rowWords().evenCap(MAX_PINGS) : '')

// The card's facts, each "label · value", none of them telling a command (those are the row's own lines).
function detailsOf(s: State, now: number): string[] {
  const { labels } = say()
  const hasPrice = s.lastModel === null || priceOf(s.lastModel, s.ctx) !== null
  const pings = breakEvenPings(s)

  return [
    `${rowWords().model} · ${s.lastModel === null ? say().noModel : modelName(s.lastModel)}`,
    `${labels.state} · ${stateRow(s, now)}`,
    `${labels.context} · ${say().context(fmtCount(s.ctx))}`,
    `${labels.cost} · ${hasPrice ? say().cost(fmtUsd(coldUsd(s)), fmtUsd(warmUsd(s))) : say().noPrice}`,
    `${rowWords().keepReady} · ${keepText(s, now)}`,
    ...(pings === null ? [] : [`${labels.even} · ${evenText(s, pings)}`]),
    `${labels.guard} · ${guardText(s)}`,
    `${rowWords().rereadLabel} · ${rowWords().rereads(s.misses.length, rereadPaidText(s))}`,
    bandWords().listPrice,
  ]
}

function cacheRow(s: State, now: number): UsageRow {
  const say = rowWords()
  const base = { id: 'cache', name: say.name, hint: say.hint }
  if (!s.lastRequestAt && !s.deadline) return { ...base, value: say.noAnswer, commands: say.keepOn }
  const commands = [...(s.deadline ? say.keepStop : say.keepOn), ...(s.guard === 'warn' ? say.toRefuse : say.toWarn)]

  return { ...base, ...stateOf(s, now), tone: toneOf(s, now), details: detailsOf(s, now), commands }
}

export function cacheSection(s: State, now: number): UsageSection {
  const base = { id: 'cache', title: bandWords().section, at: 0 }
  if (!s.lastRequestAt && !s.deadline) return { ...base, lines: [bandWords().sectionEmpty], tone: 'neutral', isEmpty: true, rows: [cacheRow(s, now)] }
  // The card's rows are padded for a fixed-width terminal; in a pane each row stands on its own line.
  const rows = cardText(s, now).split('\n').map(row => row.replace(/ {2,}/, ' · '))

  return { ...base, lines: [...rows, bandWords().listPrice], tone: toneOf(s, now), rows: [cacheRow(s, now)] }
}
