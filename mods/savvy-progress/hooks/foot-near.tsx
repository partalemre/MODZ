import type { ClientModule, ClientSurface } from 'claude-code'

import type { GroundProps } from './foot-far'
import { grovesOf } from './foot-grove'
import { FOOT_ROWS } from './foot-lay'

// The near sand of the foot scene (hooks/foot-hook.tsx), still: the row of grass, shells and stones right behind the
// plan's road. What moves (the tall grass in the wind, what flies and falls) is hooks/foot-life.tsx's.

const Near: ClientModule<GroundProps, undefined> = (props, surface: ClientSurface<undefined>) => {
  const ui = surface.elements as Record<string, any>
  const { Box } = ui

  return (
    <Box width={props.cols} height={FOOT_ROWS.rest}>
      {grovesOf(ui, props, 'near')}
    </Box>
  )
}

export default Near
