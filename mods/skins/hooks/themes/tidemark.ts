import type { Skin } from '../skin'
import { pick } from '../lang'

// The MODZ design language's role colours (DESIGN.md §2), on dark and on light.
const skin: Skin = {
  name: 'tidemark',
  label: 'Tidemark',
  palette: {
    read: '#7fb6e8',
    write: '#e58a5f',
    run: '#b19cf3',
    search: '#7fb6e8',
    web: '#e07bc0',
    mcp: '#6fc593',
    other: '#c2beb4',
    user: '#e58a5f',
    fg: '#f0eee8',
    muted: '#8e8a80',
    surface: '#1f1f1c',
    zebra: '#1a1a18',
    ok: '#6fc593',
    err: '#f2727f',
    warn: '#e9b949',
  },
  light: {
    read: '#2464a0',
    write: '#a94a26',
    run: '#6243c4',
    search: '#2464a0',
    web: '#a8337f',
    mcp: '#1f6e43',
    other: '#4f4b44',
    user: '#a94a26',
    fg: '#1c1b19',
    muted: '#77726a',
    surface: '#f6f4ef',
    zebra: '#faf8f3',
    ok: '#1f6e43',
    err: '#c0263a',
    warn: '#8a6000',
  },
  // Ink for the dark window: a near-black with a breath of plum, the colour of the strip's dusk sky, so the scene and
  // the page read as one world; the side list sits a step under the conversation and cards a clear step over it.
  // Words are a soft warm white, not paper white, to rest the eye on a dark page. Paper for the light window.
  app: {
    dark: { 'surface-0': '#0e0d12', 'surface-1': '#14131a', 'surface-2': '#1c1a24', 'surface-3': '#23212d', 'text-primary': '#ece8e1', 'text-secondary': '#bfb9c4', 'text-muted': '#958fa2' },
    light: { 'surface-0': '#f4f2ec', 'surface-1': '#f9f7f2', 'surface-2': '#fdfcf9', 'text-primary': '#1c1b19', 'text-secondary': '#4f4b44', 'text-muted': '#6b665e' },
  },
  // The MODZ house skin speaks the person's language, so its words are read when drawn (getters), after
  // session.start has set it. The character skins keep the words they define.
  get spinner() {
    return pick({ en: ['Working', 'Weighing', 'Weaving', 'Writing', 'Trying'], tr: ['Düşünüyor', 'Tartıyor', 'Örüyor', 'Yazıyor', 'Deniyor'] })
  },
  get done() {
    return pick({ en: ['Done', 'Finished', 'Settled'], tr: ['Bitti', 'Tamamlandı', 'Yerleşti'] })
  },
}

export default skin
