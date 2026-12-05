// When plan-steps last saw the plan move is its own process' fact; its card's tone says enough: live counts as
// just moved, any other card as quiet since an unknown time (no "since" note), no card as unknown.
export function touchedOf(card: unknown, now: number): number | null {
  if (typeof card !== 'object' || card === null) return null

  return (card as { tone?: unknown }).tone === 'live' ? now : -1
}
