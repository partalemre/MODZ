// The ground each built-in look tells the sky (skins' groundOfSkin, hooks/sky-ground.ts), printed from skins' own
// code: a test may import only its own mod. skins' tests/sky-ground.test.ts pins the same values on its side.
import type { SkyGround } from '../types'

export const GROUNDS: Readonly<Record<string, SkyGround>> = {
  "tidemark": {"dark":{"page":"#14131a","text":"#ece8e1","dim":"#958fa2"},"light":{"page":"#f9f7f2","text":"#1c1b19","dim":"#6b665e"},"muted":"#8e8a80","glass":0.66},
  "noir": {"dark":{"page":"#0b0b0b","text":"#ededed","dim":"#a6a6a6"},"light":{"page":"#f0f0f0","text":"#151515","dim":"#565656"},"muted":"#8c8c8c","glass":0.66},
  "tokyo-night": {"dark":{"page":"#10121b","text":"#c0caf5","dim":"#868dac"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#737aa2","glass":0.72},
  "dracula": {"dark":{"page":"#16171d","text":"#f8f8f2","dim":"#aeaea9"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#6272a4","glass":0.66},
  "nord": {"dark":{"page":"#1e2129","text":"#e5e9f0","dim":"#a0a3a8"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#7b88a1","glass":0.68},
  "gruvbox": {"dark":{"page":"#191818","text":"#ebdbb2","dim":"#a5997d"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#928374","glass":0.69},
  "catppuccin": {"dark":{"page":"#13131b","text":"#cdd6f4","dim":"#9096ab"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#7f849c","glass":0.69},
  "mono": {"dark":{"page":"#131313","text":"#e0e0e0","dim":"#9d9d9d"},"light":{"page":"#f0f0f0","text":"#1f1f1f","dim":"#565656"},"muted":"#7a7a7a","glass":0.66},
}
