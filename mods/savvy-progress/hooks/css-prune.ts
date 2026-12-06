// A drawing's styles cut to what its own markup uses. The helper card carried every crab costume's, every kind of
// work's and the strip's whole motion set (46 keyframe sets) whatever it showed; each card is a document of its own
// in the desktop, so all of it was parsed and kept per card. Kept: a rule whose classes the markup holds (one of an
// `:is(…)` list is enough), an at-rule block with any rule kept, and a keyframe set a kept rule names.

type Block = { prelude: string; body: string }

// Top-level blocks of a style sheet: `prelude{body}`, braces matched; text outside any block is dropped.
function blocksOf(css: string): Block[] {
  const blocks: Block[] = []
  let at = 0
  while (at < css.length) {
    const open = css.indexOf('{', at)
    if (open === -1) break
    let depth = 1
    let close = open + 1
    for (; close < css.length && depth > 0; close++) depth += css[close] === '{' ? 1 : css[close] === '}' ? -1 : 0
    blocks.push({ prelude: css.slice(at, open).trim(), body: css.slice(open + 1, close - 1) })
    at = close
  }

  return blocks
}

// Splits on commas outside parentheses: `a, :is(.b,.c)` is two selectors, not three.
function selectorsOf(prelude: string): string[] {
  const parts: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < prelude.length; i++) {
    const ch = prelude[i]
    if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === ',' && depth === 0) {
      parts.push(prelude.slice(from, i))
      from = i + 1
    }
  }

  return [...parts, prelude.slice(from)]
}

const classesIn = (text: string): string[] => [...text.matchAll(/\.([\w-]+)/g)].map(match => match[1] ?? '')

const isUsed = (selector: string, used: ReadonlySet<string>): boolean => {
  const anyOf = [...selector.matchAll(/:is\(([^)]*)\)/g)].map(match => classesIn(match[1] ?? ''))
  const plain = classesIn(selector.replace(/:is\([^)]*\)/g, ''))
  return plain.every(name => used.has(name)) && anyOf.every(group => group.some(name => used.has(name)))
}

/** The class names a piece of markup uses. */
export const usedClasses = (markup: string): Set<string> =>
  new Set([...markup.matchAll(/class="([^"]*)"/g)].flatMap(match => (match[1] ?? '').split(/\s+/).filter(Boolean)))

function keptRules(css: string, used: ReadonlySet<string>): Block[] {
  return blocksOf(css).flatMap((block): Block[] => {
    if (block.prelude.startsWith('@keyframes')) return [block]
    if (!block.prelude.startsWith('@')) return selectorsOf(block.prelude).some(one => isUsed(one, used)) ? [block] : []
    const inner = keptRules(block.body, used)
    return inner.length > 0 ? [{ prelude: block.prelude, body: inner.map(b => `${b.prelude}{${b.body}}`).join('') }] : []
  })
}

const namedIn = (rules: readonly Block[]): Set<string> =>
  new Set(rules.flatMap(rule => [...rule.body.matchAll(/animation(?:-name)?\s*:\s*([\w-]+)/g)].map(match => match[1] ?? '')))

/** `css` (the text inside one or more `<style>` tags) cut to what `markup` uses. */
export function prunedCss(css: string, markup: string): string {
  const rules = keptRules(css, usedClasses(markup))
  const plain = rules.filter(rule => !rule.prelude.startsWith('@keyframes'))
  const named = namedIn(plain.flatMap(rule => (rule.prelude.startsWith('@') ? blocksOf(rule.body) : [rule])))
  const kept = rules.filter(rule => !rule.prelude.startsWith('@keyframes') || named.has(rule.prelude.replace('@keyframes', '').trim()))

  return kept.map(rule => `${rule.prelude}{${rule.body}}`).join('\n')
}

/** The text inside every `<style>` tag of `source`, joined. */
export const stylesOf = (source: string): string => [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(match => match[1] ?? '').join('\n')
