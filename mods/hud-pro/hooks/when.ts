import { usageWords } from './usage-words'

// A moment and a wait in full words, for the one line that says when a window refills: "Friday 04:00 · in 3 days
// 13 hours". The meters' short countdowns ("3g 13sa") are for the line above the prompt, where room is short.

const MINUTE_MS = 60_000
const HOUR_MINUTES = 60
const DAY_MINUTES = 1_440
const TWO_DIGITS = 2

const pad = (value: number): string => String(value).padStart(TWO_DIGITS, '0')

export function whenText(atMs: number, nowMs: number): string {
  const at = new Date(atMs)
  const time = `${pad(at.getHours())}:${pad(at.getMinutes())}`
  const day = at.toDateString() === new Date(nowMs).toDateString() ? usageWords().today : (usageWords().days[at.getDay()] ?? '')

  return `${day} ${time}`
}

export function waitText(ms: number): string {
  const total = Math.max(0, Math.round(ms / MINUTE_MS))

  return usageWords().span({ days: Math.floor(total / DAY_MINUTES), hours: Math.floor((total % DAY_MINUTES) / HOUR_MINUTES), minutes: total % HOUR_MINUTES })
}
