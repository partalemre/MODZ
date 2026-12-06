// Rule A (v4 "Canlı"): words and frames take the app's own inks. A Text or Button colour, or a Box frame or
// fill, given as a fixed value (hex or rgba) clashes with the theme the app paints; theme keys, bold and
// dimColor follow it. Returns every fixed ink found in a drawn tree, as `Type.prop=value`.
const FIXED = /^(#|rgb)/i
const INKED: Record<string, string[]> = { Text: ['color', 'backgroundColor'], Button: ['color'], Box: ['borderColor', 'backgroundColor'] }

export function fixedInks(tree: unknown): string[] {
  if (Array.isArray(tree)) return tree.flatMap(fixedInks)
  if (tree === null || typeof tree !== 'object') return []
  const node = tree as { type?: string; props?: Record<string, unknown>; children?: unknown }
  const props = node.props ?? {}
  const own = (INKED[node.type ?? ''] ?? [])
    .filter(name => typeof props[name] === 'string' && FIXED.test(props[name] as string))
    .map(name => `${node.type}.${name}=${props[name]}`)

  return [...own, ...fixedInks(node.children)]
}
