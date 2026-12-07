import type { ClientModule, ClientSurface, JsonValue } from 'claude-code'

// The modz panel's inspector, drawn beside the page (hooks/plain-inspect.tsx): the chat rows' detail cards, each
// hidden until the pointer rests on its row, which shares its hover group. It asks the mod for news every second and
// a half while it is on screen; only new cards redraw it, and never the page around it. Its props' type is written
// again here as plain JSON: the hook's own (InspectProps) holds each card's tree as `unknown`.

type Props = { version: number; width: number; rows: number; cards: { scope: string; tree: JsonValue }[] }
type Local = { isSeated: true; ref: { version: number } }
type Ui = Record<string, any>

const ASK_MS = 1_500

function seat(props: Props, surface: ClientSurface<Local>): Local {
  const state: Local = { isSeated: true, ref: { version: props.version } }
  surface.setState(state)
  surface.every(ASK_MS, () => surface.post({ version: surface.state?.ref.version ?? -1, columns: surface.columns }))

  return state
}

const Inspect: ClientModule<Props, Local> = (props, surface) => {
  const ui = surface.elements as Ui
  const { Box } = ui
  const state = surface.state ?? seat(props, surface)
  state.ref.version = props.version

  // Each card on the window's ground, floating at the region's top: showing one moves nothing.
  return (
    <Box width={props.width} height={props.rows} flexDirection="column">
      {props.cards.map(card => (
        <Box key={card.scope} position="absolute" top={0} left={0} width={props.width} flexDirection="column">
          <Box display="none" hover={{ scope: card.scope, display: 'flex' }} flexDirection="column" backgroundColor="inverseText">
            {card.tree as never}
          </Box>
        </Box>
      ))}
    </Box>
  )
}

export default Inspect
