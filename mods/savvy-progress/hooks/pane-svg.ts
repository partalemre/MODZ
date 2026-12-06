import type { AgentRun } from '../types'
import { crab } from './crabs'
import type { CrabOptions } from './crabs'
import type { Planned } from './flow'
import { modelName } from './format'
import { t } from './i18n'
import { homeCrab } from './mood-svg'
import type { HomeMark } from './mood-svg'
import { countTasks } from './tasks'
import type { Kind } from './kit/plain'
import { pixelGlyph } from './kit/pixels'
import type { Role } from './kit/tokens'
import { paneSvg } from './theme'
import { TIER_MODEL, effortWord, plannedTierOf } from './tiers'
import { isWorking } from './crew-state'

// The agents panel's small drawings: the crab and the open call's dot. The words around them are native text; each drawing keeps one source while its state holds, so its
// motion runs on without restarting at the panel's once-a-second redraw.
export const CRAB = { w: 36, h: 32 } as const
export const PULSE = 12
const PULSE_CORE = 3

/** The worker's own count of its steps or its task list, when it keeps one: "3/5 · Hero copy". */
export const stepsOf = (a: AgentRun): string => {
  if (a.stepTotal) return `${a.stepDone ?? 0}/${a.stepTotal}${a.stepNote ? ' · ' + a.stepNote : ''}`
  const own = countTasks(a.todos ?? [])
  if (!own.total) return ''
  const active = (a.todos ?? []).find(task => task.status === 'in_progress')
  return `${own.done}/${own.total}${active && isWorking(a) ? ' · ' + active.title : ''}`
}

// A spawn may not name its model yet (none, or `inherit`): the line waits for the first model
// request rather than show "—" or the alias.
const UNNAMED = ['', 'inherit']

export const hasModelName = (a: AgentRun): boolean => !UNNAMED.includes(a.model ?? '')

export const modelLine = (a: AgentRun): string => {
  const round = a.round > 1 ? `${t().round} ${a.round}` : ''
  const model = hasModelName(a) ? modelName(a.model) : ''
  return [model, effortWord(a.effort), round].filter(Boolean).join(' · ')
}

export const crabSvg = (opts: CrabOptions): string => paneSvg(CRAB.w, CRAB.h, crab(1, 0, opts))

// The card's crab: the same sprite drawn larger, so each agent's shell, eyes and costume read at a glance.
export const CARD_CRAB = { w: 30, h: 28, scale: 0.92 } as const

export const cardCrabSvg = (opts: Omit<CrabOptions, 'scale'>): string =>
  paneSvg(CARD_CRAB.w, CARD_CRAB.h, crab(1, 0, { ...opts, scale: CARD_CRAB.scale }))

// The empty panel's host: the home crab, larger, in its mood, standing still.
export const HERO_CRAB = { w: 70, h: 66, scale: 2.3 } as const

export const heroCrabSvg = (home: HomeMark): string => paneSvg(HERO_CRAB.w, HERO_CRAB.h, homeCrab(0, 2, { home, scale: HERO_CRAB.scale }))

// The call still open, as a dot in Claude's accent that breathes while the call runs.
export const pulseSvg = (): string => {
  const c = PULSE / 2
  return paneSvg(PULSE, PULSE, `<circle class="f-edit live" cx="${c}" cy="${c}" r="${PULSE_CORE}"/>`)
}

export const OUTCOME = 12

// How an agent ended, beside its result line: a quiet tick that draws itself once (kit/motion `m-draw`), or a red
// cross (colour is for what needs a look, DESIGN.md §0). It
// is drawn the first time the agent has ended, so it arrives with the result; under reduced motion it rests whole.
export const outcomeSvg = (isOk: boolean): string => {
  const path = isOk ? 'M2.5 6.4 5 8.8 9.6 3.4' : 'M3 3 9 9M9 3 3 9'
  return paneSvg(OUTCOME, OUTCOME, `<path class="${isOk ? 'i-m' : 'i-danger'} m-draw" d="${path}" pathLength="1" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`)
}

// A planned task's model and thinking level in words ("Opus · çok derin düşünme"), never the tier's own codes.
export const plannedLine = (p: Planned): string => {
  const [model = '', effort] = (TIER_MODEL[plannedTierOf(p.tier)] ?? '').split(' · ')
  const parts = [model, effort === undefined ? '' : effortWord(effort)]
  if (p.after.length) parts.push(t().after(p.after.join(', ')))
  return parts.filter(Boolean).join(' · ')
}

export const STEP_ICON = 16
const STEP_CELL = 1.8
const STEP_PITCH = 2.2

// Each kind of step as the kit's pixel glyph in its kind's colour (rule C): read Tide, search Lagoon, edit Kiln, run
// Iris, test Moss, plan Orchid, wait Amber, delete Flare. A still image: the row's pulse is its one live thing.
const STEP_LOOK: Record<Kind, [glyph: string, role: Role]> = {
  read: ['eye', 'read'], search: ['search', 'search'], web: ['globe', 'search'], service: ['plug', 'search'],
  edit: ['pencil', 'edit'], save: ['bookmark', 'edit'], run: ['terminal', 'run'], install: ['cube', 'run'],
  github: ['branch', 'run'], test: ['check', 'ok'], agent: ['sparkle', 'plan'], plan: ['list', 'plan'],
  wait: ['clock', 'warn'], ask: ['bell', 'warn'], delete: ['trash', 'danger'],
}

/** A step's kind as a small coloured pixel icon; one source per kind, so a redraw replays nothing. */
export const stepIconSvg = (kind: Kind): string => {
  const [glyph, role] = STEP_LOOK[kind]
  return paneSvg(STEP_ICON, STEP_ICON, pixelGlyph(glyph, { x: 0, y: 0, box: STEP_ICON, cell: STEP_CELL, pitch: STEP_PITCH, className: `f-${role}` }))
}
