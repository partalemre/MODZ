// A step's picture in the chat: the kind of work it is, moving while it runs and drawing its tick once as it ends.
import type { RenderElement } from 'claude-code'

import { GLYPH } from './kit/icons'
import { KIND_ICON } from './kit/plain'
import { kindPic } from './plain-flow'
import type { IconPhase } from './plain-flow'
import type { Step } from './plain-trail'

type Draw = { ui: Record<string, any>; isText: boolean }

// The calls seen running, by id, and when last: a step that ends soon after it was seen running draws its tick once;
// one first seen already ended (scrolled back to, a resumed chat) is a still. Kept small: ids never come back.
const seenLive = new Map<string, number>()
const SEEN_MAX = 256
const FINISH_MS = 4_000

function phaseOf(step: Step, hasFrame: boolean): IconPhase {
  const now = Date.now()
  const ids = step.ids ?? []
  if (step.state === 'live') {
    // Taken out and put back, so the oldest sighting is the first to go.
    for (const id of ids) {
      seenLive.delete(id)
      seenLive.set(id, now)
    }
    while (seenLive.size > SEEN_MAX) seenLive.delete(seenLive.keys().next().value as string)

    return hasFrame ? 'live' : 'still'
  }
  const isJustDone = step.state === 'done' && ids.some(id => now - (seenLive.get(id) ?? Number.NEGATIVE_INFINITY) < FINISH_MS)

  return isJustDone ? 'finished' : 'still'
}

// One moving picture a row at most (`hasFrame`): many frames at once slow the app down (2026-12-06).
export function iconOf(draw: Draw, step: Step, hasFrame: boolean): RenderElement {
  const { Svg, Text } = draw.ui
  if (draw.isText) return <Text dimColor>{GLYPH[KIND_ICON[step.kind]]}</Text>
  const pic = kindPic(step.kind, step.state, phaseOf(step, hasFrame))

  return <Svg source={pic.source} alt={pic.alt} width={pic.width} height={pic.height} isInteractive={pic.isInteractive} />
}

