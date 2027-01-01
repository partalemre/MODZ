// The ground each built-in look tells the sky (skins' groundOfSkin, hooks/sky-ground.ts), printed from skins' own
// code: a test may import only its own mod. skins' tests/sky-ground.test.ts pins the same values on its side.
import type { SkyGround } from '../types'

export const GROUNDS: Readonly<Record<string, SkyGround>> = {
  "tidemark": {"dark":{"page":"#14131a","text":"#ece8e1","dim":"#aba5b2"},"light":{"page":"#f9f7f2","text":"#1c1b19","dim":"#57534d"},"muted":"#8e8a80","glass":0.5},
  "noir": {"dark":{"page":"#0b0b0b","text":"#ededed","dim":"#b8b8b8"},"light":{"page":"#f4f4f4","text":"#151515","dim":"#464646"},"muted":"#8c8c8c","glass":0.5},
  "tokyo-night": {"dark":{"page":"#10121c","text":"#c0caf5","dim":"#959cbe"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#737aa2","glass":0.5},
  "dracula": {"dark":{"page":"#17181e","text":"#f8f8f2","dim":"#c1c1bb"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#6272a4","glass":0.5},
  "nord": {"dark":{"page":"#1f222b","text":"#e5e9f0","dim":"#b1b5ba"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#7b88a1","glass":0.5},
  "gruvbox": {"dark":{"page":"#1a1919","text":"#ebdbb2","dim":"#b7aa8a"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#928374","glass":0.5},
  "catppuccin": {"dark":{"page":"#13131c","text":"#cdd6f4","dim":"#9fa6bd"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#7f849c","glass":0.5},
  "mono": {"dark":{"page":"#141414","text":"#e0e0e0","dim":"#aeaeae"},"light":{"page":"#f4f4f4","text":"#1f1f1f","dim":"#484848"},"muted":"#7a7a7a","glass":0.5},
}
