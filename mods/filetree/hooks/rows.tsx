import type { ClientModule, ClientPointerEvent, ClientSurface, RenderElement } from 'claude-code'

// `href`: the file's absolute path, the name drawn as a Markdown link the app opens in Claude (kit/file-side.ts).
export type Seg = { t: string; c?: string; b?: boolean; s?: boolean; i?: boolean; sh?: string; dim?: boolean; one?: boolean; spin?: boolean; bg?: string; tab?: string; cells?: number; href?: string }
// `bg` tints the whole row while Claude is on that file.
export type RowSpec = { id: string; left: Seg[]; right: Seg[]; bg?: string }
export type RowsProps = {
  rows: RowSpec[]
  active: string
  activeBg: string
  hoverBg: string
  tones: Record<string, { bright: string[]; dim: string[] }>
  spinner?: string[]
  pointer?: boolean
  // `isOverlay`: no track, and the thumb only while the pointer is over the tree, as a system overlay scrollbar.
  bar?: { pos: number; size: number; thumb: string; track: string; isOverlay?: boolean }
  // A file's hover card, as lines (desk-items.ts cardLines), and the ground it is painted on: drawn over the rows
  // under the one the pointer is on, never over that one, so the pointer stays on its row.
  cards?: Record<string, string[]>
  cardBg?: string
  // Tell the mod which row the pointer rests on, so it reads that file's card (any row, not only the first ones).
  postsHover?: boolean
}
// `cards`: every card this instance was handed, kept so a later drawing without one loses none (desk-hover.ts).
// `rest`: the row the pointer rests on and for how many ticks; `resting` stops its timer.
type Rest = { id: string; ticks: number }
type Local = { hover: number; phase: number; drag: boolean; cards: Record<string, string[]>; ref: { stop?: () => void; unpoint?: () => void; rest?: Rest; resting?: () => void } }

const TICK_MS = 90
// The pointer rests this long on a row before its card is asked for: passing over rows asks for none.
const REST_MS = 400
const REST_TICK_MS = 100
// The cards one instance keeps at most: the oldest go first, without a drawing.
const CARDS_KEPT = 60
const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

// The band's distance from a character to its palette step: brightest at the band's center.
const STEPS = [0.8, 1.8, 2.8]
const BAND_SPEED = 1.6
const BAND_PAD = 4

function shimmer({ i, phase, len }: { i: number; phase: number; len: number }, palette: string[]): string {
  const band = ((phase * BAND_SPEED) % (len + 2 * BAND_PAD)) - BAND_PAD
  const d = Math.abs(i - band)
  const k = STEPS.findIndex(step => d < step)
  return palette[k < 0 ? 0 : STEPS.length - k] ?? palette[0] ?? '#f97316'
}

type Surface = ClientSurface<Local>
type Pointer = ClientPointerEvent

function stateOf(surface: Surface): Local {
  if (surface.state !== undefined) return surface.state
  const state: Local = { hover: -1, phase: 0, drag: false, cards: {}, ref: {} }
  surface.setState(state)
  return state
}

function tick(props: RowsProps, state: Local, surface: Surface): void {
  const lit = props.rows.some(r => r.left.some(s => s.sh || s.spin) || r.right.some(s => s.sh || s.spin))
  if (lit && !state.ref.stop) {
    state.ref.stop = surface.every(TICK_MS, () => {
      const cur = surface.state
      if (cur) surface.setState({ ...cur, phase: cur.phase + 1 })
    })
  } else if (!lit && state.ref.stop) {
    state.ref.stop()
    state.ref.stop = undefined
  }
}

// The scrollbar's column: a press there, and every move until the button lifts, scrolls.
function dragBar(props: RowsProps, cur: Local, { surface, e }: { surface: Surface; e: Pointer }): boolean {
  const onBar = Boolean(props.bar) && e.x >= surface.columns - 1
  if (!props.bar || !(cur.drag || (onBar && e.type === 'down' && (e.button ?? 'left') === 'left'))) return false
  if (e.type === 'up' || e.type === 'leave') {
    surface.setState({ ...cur, drag: false })
    return true
  }
  if (e.type !== 'down' && e.type !== 'move') return false
  if (!cur.drag) surface.setState({ ...cur, drag: true, hover: -1 })
  surface.post({ scrollTo: Math.max(0, Math.min(1, e.y / Math.max(1, props.rows.length - 1))) })
  return true
}

// Cards handed in with the props join the instance's own, mutated in place: keeping them draws nothing.
function keepCards(props: RowsProps, state: Local): void {
  Object.assign(state.cards, props.cards ?? {})
  const ids = Object.keys(state.cards)
  for (const id of ids.slice(0, Math.max(0, ids.length - CARDS_KEPT))) delete state.cards[id]
}

const cardOf = (props: RowsProps, state: Local, id: string): string[] | undefined => props.cards?.[id] ?? state.cards[id]

// The pointer came to a row: once it has rested there REST_MS, and the row has no card yet, its card is asked for.
function restOn(props: RowsProps, state: Local, { surface, id }: { surface: Surface; id: string | undefined }): void {
  const { ref } = state
  if (!props.postsHover || id === undefined || id === '' || cardOf(props, state, id) !== undefined) {
    ref.rest = undefined
    return
  }
  ref.rest = { id, ticks: 0 }
  ref.resting ??= surface.every(REST_TICK_MS, () => {
    const rest = ref.rest
    if (rest === undefined) {
      ref.resting?.()
      ref.resting = undefined
      return
    }
    rest.ticks += 1
    if (rest.ticks * REST_TICK_MS < REST_MS) return
    ref.rest = undefined
    surface.post({ hover: rest.id })
  })
}

function pressRow(row: RowSpec, surface: Surface, e: Pointer): void {
  let x = 0
  for (const seg of row.left) {
    const w = [...seg.t].length
    if (seg.tab && e.x >= x && e.x < x + w) {
      surface.post({ tab: seg.tab })
      return
    }
    x += w
  }
  // A row whose name is a link: the app opens the file, the press only selects the row.
  const isLinked = row.left.some(seg => seg.href !== undefined)
  if (row.id) surface.post({ press: row.id, ctrl: Boolean(e.ctrl), shift: Boolean(e.shift), ...(isLinked ? { isLinked: true } : {}) })
}

function pointer(props: RowsProps, state: Local, surface: Surface): (e: Pointer) => void {
  return e => {
    const cur = surface.state ?? state
    if (dragBar(props, cur, { surface, e })) return
    if (e.type === 'leave' || e.y < 0 || e.y >= props.rows.length) {
      cur.ref.rest = undefined
      if (cur.hover !== -1) surface.setState({ ...cur, hover: -1 })
      return
    }
    const row = props.rows[e.y]
    if (e.type === 'move' && !e.button && cur.hover !== e.y) {
      surface.setState({ ...cur, hover: e.y })
      restOn(props, cur, { surface, id: row?.id })
    }
    if (e.type === 'down' && e.button === 'right' && row?.id) {
      surface.post({ copy: row.id, shift: Boolean(e.shift) })
      return
    }
    if (e.type !== 'down' || (e.button ?? 'left') !== 'left' || !row) return
    pressRow(row, surface, e)
  }
}

function paletteOf(props: RowsProps, s: Seg): string[] | undefined {
  if (!s.sh) return undefined
  return s.dim ? props.tones[s.sh]?.dim : props.tones[s.sh]?.bright
}

// The name as a Markdown link, `[name](<file:///abs/path>)`: kit/file-side.ts fileLink, spelled here as a surface
// module loads alone. Every punctuation mark of the label escaped, the path's risky characters as %XX, so no name
// can end the link or make another.
const LABEL_PUNCT = /[!-/:-@[-`{-~]/g
const PATH_SPECIAL = /[%<>#?\u0000-\u001f\u007f]/g
function linkText(label: string, path: string): string {
  const text = label.replace(/[\r\n]+/g, ' ').replace(LABEL_PUNCT, ch => `\\${ch}`)
  return `[${text}](<file://${path.replace(PATH_SPECIAL, encodeURIComponent)}>)`
}

function drawer(props: RowsProps, state: Local, surface: Surface): (s: Seg) => RenderElement {
  const { Box, Markdown, Text } = surface.elements
  const frames = props.spinner?.length ? props.spinner : FRAMES
  return s => {
    if (s.href !== undefined) return <Markdown text={linkText(s.t, s.href)} {...(s.dim ? { dimColor: true } : {})} />
    if (s.spin) {
      return (
        <Text color={s.c} bold={s.b}>
          {s.t + (frames[state.phase % frames.length] ?? '')}
        </Text>
      )
    }
    const palette = paletteOf(props, s)
    // A fixed box of cells: its text lines up whatever face the surface draws it in.
    if (s.cells !== undefined) {
      return (
        <Box width={s.cells} flexShrink={0}>
          <Text color={s.c}>{s.t}</Text>
        </Box>
      )
    }
    if (!palette) {
      return (
        <Text color={s.c} backgroundColor={s.bg} bold={s.b} strikethrough={s.s} italic={s.i}>
          {s.t}
        </Text>
      )
    }
    if (s.one) return <Text color={shimmer({ i: -1, phase: state.phase, len: s.t.length }, palette)}>{s.t}</Text>
    const chars = [...s.t]
    return (
      <Text bold={s.b}>
        {chars.map((ch, i) => (
          <Text color={shimmer({ i, phase: state.phase, len: chars.length }, palette)}>{ch}</Text>
        ))}
      </Text>
    )
  }
}

function rowBg(props: RowsProps, r: RowSpec, { i, hover }: { i: number; hover: number }): string | undefined {
  if (r.bg !== undefined) return r.bg
  if (r.id && r.id === props.active) return props.activeBg
  return r.id && i === hover ? props.hoverBg : undefined
}

// Rows of border around a card's lines.
const CARD_FRAME = 2

// The hovered file's card, floating on its own ground under its row, or above it near the tree's end.
function hoverCard(props: RowsProps, state: Local, surface: Surface): RenderElement | null {
  const { hover } = state
  const lines = hover >= 0 ? cardOf(props, state, props.rows[hover]?.id ?? '') : undefined
  if (!lines?.length) return null
  const { Box, Text } = surface.elements
  const height = lines.length + CARD_FRAME
  const isBelow = hover + 1 + height <= props.rows.length || hover < height
  return (
    <Box position="absolute" top={isBelow ? hover + 1 : hover - height} left={2} right={1} flexDirection="column" borderStyle="round" borderDimColor backgroundColor={props.cardBg} paddingX={1}>
      {lines.map((line, i) => <Text key={`card-${i}`} dimColor={i === 0 || i === lines.length - 1} wrap="truncate-end">{line}</Text>)}
    </Box>
  )
}

const Rows: ClientModule<RowsProps, Local> = (props, surface) => {
  const { Box, Text } = surface.elements
  const state = stateOf(surface)
  keepCards(props, state)
  tick(props, state, surface)
  if (props.pointer === false) {
    state.ref.unpoint?.()
    state.ref.unpoint = undefined
  } else state.ref.unpoint = surface.onPointer(pointer(props, state, surface))
  surface.onKey(e => surface.post({ key: e.key, ctrl: Boolean(e.ctrl), shift: Boolean(e.shift) }))
  const draw = drawer(props, state, surface)
  const isThumb = (i: number) => Boolean(props.bar) && i >= (props.bar?.pos ?? 0) && i < (props.bar?.pos ?? 0) + (props.bar?.size ?? 0)
  const barCell = (i: number) => {
    if (!props.bar?.isOverlay) return isThumb(i) ? '┃' : '│'
    return isThumb(i) && (state.hover !== -1 || state.drag) ? '┃' : ' '
  }
  return (
    <Box flexDirection="column">
      {props.rows.map((r, i) => (
        <Box flexDirection="row" height={1} overflow="hidden" backgroundColor={rowBg(props, r, { i, hover: state.hover })}>
          <Box flexShrink={1} overflow="hidden">
            {r.left.map(draw)}
          </Box>
          <Box flexGrow={1} />
          {r.right.map(draw)}
          {props.bar && <Text color={isThumb(i) ? props.bar.thumb : props.bar.track}>{barCell(i)}</Text>}
        </Box>
      ))}
      {hoverCard(props, state, surface)}
    </Box>
  )
}

export default Rows
