// The crew's client module run by hand, for the scene's tests: a surface that keeps its state, its clock's function
// and its pointer's, and a clock of the test's own that the module goes by while it draws, ticks or hears. `writes`
// counts the module's setState calls: each is a drawing of its tree the surface sends again.
import Foot, { FOOT_ROWS, footClock } from '../hooks/foot-client'
import type { FootProps } from '../hooks/foot-client'

export function seated(props: FootProps) {
  const kept: { tick?: () => void; point?: (event: any) => void; writes: number; posted: unknown[] } = { writes: 0, posted: [] }
  const surface: any = {
    elements: { Box: 'Box', Text: 'Text' },
    state: undefined,
    columns: props.cols,
    rows: FOOT_ROWS.rest,
    beneath: [],
    isWindowFocused: true,
    isMotionReduced: false,
    setState: (next: unknown) => {
      kept.writes += 1
      surface.state = next
    },
    every: (_: number, fn: () => void) => ((kept.tick = fn), () => undefined),
    onPointer: (fn: (event: any) => void) => ((kept.point = fn), () => undefined),
    post: (data: unknown) => void kept.posted.push(data),
  }
  const clock = { now: 1_000_000 }
  const timed = <T,>(act: () => T): T => {
    const real = footClock.now
    footClock.now = () => clock.now
    try {
      return act()
    } finally {
      footClock.now = real
    }
  }
  const draw = (now: FootProps = props) => timed(() => JSON.stringify(Foot(now as never, surface)))
  const tick = () => timed(() => kept.tick?.())
  const point = (event: unknown) => timed(() => kept.point?.(event))

  return { surface, kept, draw, clock, tick, point }
}
