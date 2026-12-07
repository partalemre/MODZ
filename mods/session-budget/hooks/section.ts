import { BRAKE_DEFAULT } from './brake'
import { WARN_RATIO, describe, etaMinutes, etaText, ratioOf } from './budget'
import { rowWords } from './row-words'
import { words } from './words'
import type { Budget, UsageRow, UsageSection } from '../types'

// This mod's section of hud-pro's Usage pane: what the budget has spent with its pace, and the spawn brake. Pure.
// Two rows (hud-pro draws them, fold.tsx), and the same in plain lines for a host that does not know rows yet. The
// brake's value stays short; which allowance it watches is its hint's to say.

export type SectionSpec = { budget: Budget | null; brakeAt: number | null; isWeeklyBrake?: boolean; isEnabled: boolean; nowMs: number }

// "Ask later" offers the brake this many points higher, never past the top a brake can sit at.
const BRAKE_STEP = 5
const BRAKE_TOP = 95

function toneOf(budget: Budget | null): UsageSection['tone'] {
  if (budget === null) return 'neutral'
  const ratio = ratioOf(budget)
  if (ratio >= 1) return 'danger'

  return ratio >= WARN_RATIO ? 'warn' : 'neutral'
}

function budgetRow(spec: SectionSpec): UsageRow {
  const say = rowWords()
  const base = { id: 'budget', name: say.budget, hint: say.budgetHint }
  if (spec.budget === null) return { ...base, value: say.none, commands: say.setCommands }
  const eta = etaText(etaMinutes(spec.budget, spec.nowMs))

  return { ...base, value: describe(spec.budget), tone: toneOf(spec.budget), ...(eta === '' ? {} : { note: eta }), commands: say.changeCommands }
}

function brakeRow(spec: SectionSpec): UsageRow {
  const say = rowWords()
  const isWeekly = spec.isWeeklyBrake === true
  const base = { id: 'brake', name: say.brake, hint: say.brakeHint(isWeekly) }
  if (spec.brakeAt === null) return { ...base, value: say.off, commands: say.brakeOffCommands(BRAKE_DEFAULT) }

  const later = Math.min(spec.brakeAt + BRAKE_STEP, BRAKE_TOP)
  // At the top already, "ask later" would offer the same line: only turning it off is left.
  const [askLater, turnOff] = say.brakeOnCommands(later)
  const commands = [...(later > spec.brakeAt && askLater !== undefined ? [askLater] : []), ...(turnOff === undefined ? [] : [turnOff])]

  return { ...base, value: say.brakeOn(spec.brakeAt), commands }
}

export function budgetSection(spec: SectionSpec): UsageSection {
  const says = words()
  const base = { id: 'budget', title: says.eyebrow, at: 0 }
  if (!spec.isEnabled) {
    const off: UsageRow = { id: 'budget', name: rowWords().budget, value: rowWords().off, hint: rowWords().modOffHint, commands: rowWords().turnOn }

    return { ...base, lines: [says.sectionOff], tone: 'neutral', isEmpty: true, rows: [off] }
  }
  const rows = [budgetRow(spec), brakeRow(spec)]
  const brake = says.brakeState(spec.brakeAt, spec.isWeeklyBrake === true)
  if (spec.budget === null) return { ...base, lines: [says.sectionEmpty, brake], tone: 'neutral', isEmpty: true, rows }
  const eta = etaText(etaMinutes(spec.budget, spec.nowMs))
  const head = says.status(describe(spec.budget))

  return { ...base, lines: [eta === '' ? head : `${head} · ${eta}`, brake], tone: toneOf(spec.budget), rows }
}
