import type { CustomSkin, Prefs } from '../types'
import { DEFAULT_PREFS } from './command'
import { buildCustom, resolveSkin, SLOT_HELP, skinNames } from './custom'
import { SKINS } from './themes'

// The tool the person's own agent calls to design a skin with them.
export const DESIGN_TOOL = {
  name: 'design',
  description: [
    'Design, change and apply skins: the skins mod restyles this transcript, and changes show at once.',
    'Call {"action":"show"} first: the current skin, every slot with what it paints, the names in use.',
    '"save": name (lowercase, hyphens), base (built-in skin to start from), palette ({slot: "#rrggbb"}, changed slots',
    'only), spinner (gerunds, like "Brewing"), done (past tense, like "Brewed"), apply (default true).',
    '"apply" switches skin by name; "delete" removes a made one.',
    '"settings" (booleans): rail, tables, links, shimmer, band, clip, app (colours the whole desktop app), sky (moving',
    'sky behind the chat), world (sky and land there); icons "unicode" or "ascii".',
    'Keep fg and muted readable on a dark background; surface and zebra one small step off it.',
  ].join(' '),
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['show', 'save', 'apply', 'delete', 'settings'] },
      name: { type: 'string' },
      label: { type: 'string' },
      base: { type: 'string', enum: SKINS.map(skin => skin.name) },
      palette: { type: 'object', additionalProperties: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' } },
      spinner: { type: 'array', items: { type: 'string' }, maxItems: 12 },
      done: { type: 'array', items: { type: 'string' }, maxItems: 12 },
      apply: { type: 'boolean' },
      settings: {
        type: 'object',
        properties: {
          rail: { type: 'boolean' },
          tables: { type: 'boolean' },
          links: { type: 'boolean' },
          shimmer: { type: 'boolean' },
          band: { type: 'boolean' },
          clip: { type: 'boolean' },
          app: { type: 'boolean' },
          sky: { type: 'boolean' },
          world: { type: 'boolean' },
          icons: { type: 'string', enum: ['unicode', 'ascii'] },
        },
      },
    },
    required: ['action'],
  },
  // Only the skin-designer skill calls it, and it loads the tool first: kept behind ToolSearch, a chat that never
  // designs a skin does not carry its schema in every request.
  isDeferred: true,
  searchHint: 'skin theme colours palette spinner restyle transcript',
} as const

// The tool's name as the engine calls it, for telling its calls from the turn's own work.
export const DESIGN = `mcp__skins__${DESIGN_TOOL.name}`

export type DesignState = { prefs: Prefs; custom: Record<string, CustomSkin> }

export type DesignOutcome = { text: string; state: DesignState; isError: boolean }

type Input = Record<string, unknown>

const fail = (state: DesignState, text: string): DesignOutcome => ({ text, state, isError: true })

const ok = (state: DesignState, text: string): DesignOutcome => ({ text, state, isError: false })

function show(state: DesignState): DesignOutcome {
  const skin = resolveSkin(state.prefs.skin, state.custom)

  return ok(
    state,
    JSON.stringify({
      current: state.prefs.skin,
      palette: skin?.palette ?? null,
      spinner: skin?.spinner ?? [],
      done: skin?.done ?? [],
      builtIn: SKINS.map(one => one.name),
      made: Object.keys(state.custom),
      slots: SLOT_HELP,
      settings: state.prefs,
    }),
  )
}

function save(input: Input, state: DesignState): DesignOutcome {
  const name = typeof input.name === 'string' ? input.name.trim().toLowerCase() : ''
  const skin = buildCustom(input, state.custom[name])

  if (typeof skin === 'string') {
    return fail(state, skin)
  }

  const custom = { ...state.custom, [skin.name]: skin }
  const prefs = input.apply === false ? state.prefs : { ...state.prefs, skin: skin.name }

  return ok({ prefs, custom }, `saved ${skin.name}${input.apply === false ? '' : ' and applied it'}`)
}

function settings(input: Input, state: DesignState): DesignOutcome {
  const asked = (typeof input.settings === 'object' && input.settings !== null ? input.settings : {}) as Input
  const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)
  const icons = asked.icons === 'ascii' || asked.icons === 'unicode' ? asked.icons : state.prefs.icons
  const prefs: Prefs = {
    ...state.prefs,
    rail: flag(asked.rail, state.prefs.rail),
    tables: flag(asked.tables, state.prefs.tables),
    links: flag(asked.links, state.prefs.links),
    shimmer: flag(asked.shimmer, state.prefs.shimmer),
    band: flag(asked.band, state.prefs.band),
    clipOutput: flag(asked.clip, state.prefs.clipOutput),
    app: flag(asked.app, state.prefs.app),
    sky: flag(asked.sky, state.prefs.sky),
    world: flag(asked.world, state.prefs.world),
    icons,
  }

  return ok({ ...state, prefs }, `settings: ${JSON.stringify(prefs)}`)
}

export function runDesign(raw: unknown, state: DesignState): DesignOutcome {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Input
  const name = typeof input.name === 'string' ? input.name.trim().toLowerCase() : ''

  switch (input.action) {
    case 'show':
      return show(state)
    case 'save':
      return save(input, state)
    case 'apply':
      return skinNames(state.custom).includes(name)
        ? ok({ ...state, prefs: { ...state.prefs, skin: name } }, `applied ${name}`)
        : fail(state, `no skin named "${name}"; show lists them`)
    case 'delete': {
      if (state.custom[name] === undefined) {
        return fail(state, `"${name}" is not a made skin; built-in skins cannot be deleted`)
      }

      const custom = Object.fromEntries(Object.entries(state.custom).filter(([key]) => key !== name))
      const prefs = state.prefs.skin === name ? { ...state.prefs, skin: DEFAULT_PREFS.skin } : state.prefs

      return ok({ prefs, custom }, `deleted ${name}`)
    }
    case 'settings':
      return settings(input, state)
    default:
      return fail(state, 'action must be show, save, apply, delete or settings')
  }
}
