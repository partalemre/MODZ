import { clockText } from './forecast'
import { CONTEXT, CONTEXT_WARN, FIVE_HOUR, isFull, percentText } from './format'
import { lang } from './lang'
import type { Pace } from './pace'
import { pageWords } from './page-words'
import { usageWords } from './usage-words'
import { longLabels, paceWords, words } from './words'
import type { HubAsk, HubCard, HubMeter, HubTone, HudGauge, HudUsage } from '../types'

// The MODZ main panel's view of this mod (DESIGN.md §9): a one-line card under `hub`, and the
// open request it writes to `modz.open` when its row is pressed.

export const HUB_PANE = 'usage'
const SEVEN_DAY = 'seven_day'
const HUB_GAUGES = [FIVE_HOUR, SEVEN_DAY] as const
const WARN_PERCENT = 80
const BAD_PERCENT = 95

export const EMPTY_HUB: HubCard = { pane: HUB_PANE, detail: '', tone: 'idle', at: 0 }

function hubTone(fivePercent: number): HubTone {
  if (fivePercent >= BAD_PERCENT) return 'bad'

  return fivePercent >= WARN_PERCENT ? 'warn' : 'idle'
}

// The forecast for the window `pace` reads (pace.ts), by the clock rather than a countdown: when it runs out at the
// pace so far, or that the measured pace lasts until it refills; nothing without a measure.
// Said to the quarter hour ("civarı"): the estimate moves a little with each reading, the card only now and then.
const QUARTER_MS = 15 * 60_000

function paceText(gauge: HudGauge, told: { pace: Pace | null; nowMs: number }): string {
  const { pace } = told
  if (pace === null || pace.gauge.id !== gauge.id || isFull(gauge.percent)) return ''
  if (pace.fullAt !== null) return paceWords().ends(clockText(Math.round(pace.fullAt / QUARTER_MS) * QUARTER_MS, told.nowMs))

  return pace.perHour !== null && gauge.resetsAt !== null ? paceWords().lasts : ''
}

// "5 saatlik haktan %56 kaldı, bu hızla 14:30 civarı biter · haftalık haktan %83 kaldı": what is left, in the words of
// the Usage page's own head (usage-words.ts), so the row and the page never say two numbers of one thing; the 5-hour window alone sets the tone, as it is the one
// that stops work.
export function hubOf(usage: HudUsage | null, told: { pace: Pace | null; nowMs: number } = { pace: null, nowMs: 0 }): Pick<HubCard, 'detail' | 'tone'> {
  const gauges = HUB_GAUGES.flatMap(id => usage?.gauges.filter(gauge => gauge.id === id) ?? [])
  const detail = gauges.map(gauge => {
    const label = longLabels()[gauge.id] ?? gauge.id.replace(/_/g, ' ')
    const said = isFull(gauge.percent) ? words().limitFull(label) : usageWords().left(label, percentText(100 - Math.round(gauge.percent)))
    const pace = paceText(gauge, told)

    return pace === '' ? said : `${said}, ${pace}`
  })
  const five = gauges.find(gauge => gauge.id === FIVE_HOUR)?.percent ?? 0
  const memory = memoryWarning(usage)

  // A long chat sits past that point for hours and works on: the memory is said, and offered a summary (askOf), but it
  // does not wait for the person, so it raises no alarm.
  return { detail: [...detail, ...(memory === '' ? [] : [memory])].join(' · '), tone: hubTone(five) }
}

const upperFirst = (text: string): string => text.slice(0, 1).toLocaleUpperCase(lang() === 'tr' ? 'tr' : 'en') + text.slice(1)

// The same allowances and the chat's memory as the hub's bars: what is left of each, in whole percents, so a bar moves
// (and the hub is drawn again) only when its number does.
export function metersOf(usage: HudUsage | null): HubMeter[] {
  return [FIVE_HOUR, SEVEN_DAY, CONTEXT].flatMap(id => {
    const gauge = usage?.gauges.find(one => one.id === id)
    if (gauge === undefined) return []
    const used = Math.min(100, Math.max(0, Math.round(gauge.percent)))
    const memory = used >= CONTEXT_WARN ? 'warn' : 'idle'

    return [{ label: upperFirst(longLabels()[id] ?? id.replace(/_/g, ' ')), left: 100 - used, tone: id === CONTEXT ? memory : (hubTone(used) as HubMeter['tone']) }]
  })
}

// The press that makes room: offered from where summarizing pays, and said as under way while it runs.
export function askOf(usage: HudUsage | null, isCompacting: boolean): HubAsk | undefined {
  if (isCompacting) return { label: words().compacting, act: 'compact', isBusy: true }

  return memoryWarning(usage) === '' ? undefined : { label: words().compactNow, act: 'compact', note: pageWords().memoryFilling }
}

// The chat's memory past the point where summarizing pays: said on the card, since the line above the message box that
// used to say it is not drawn in the world look.
function memoryWarning(usage: HudUsage | null): string {
  const memory = usage?.gauges.find(gauge => gauge.id === CONTEXT)
  if (memory === undefined || memory.percent < CONTEXT_WARN) return ''

  return `${longLabels()[CONTEXT] ?? CONTEXT} ${percentText(memory.percent)}, ${pageWords().worthSummarizing}`
}

// Whether a `modz.open` write asks for this mod's pane.
export const isOwnOpen = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && (value as { pane?: unknown }).pane === HUB_PANE
