// Text measuring for the tree's rows (rowspec.ts): how wide a name draws, and its middle cut out when it does not fit.
const BOLD_WIDTH = 1.07

export type Font = { size: number; isBold?: boolean }

// Width of a string in pixels, close enough to lay out a row without a renderer.
export function measure(text: string, size: number, isBold = false): number {
  const plain = [...text].reduce((sum, ch) => {
    if ('iljtfıI.,:;|!\'` '.includes(ch)) return sum + size * 0.3
    if ('mwMW@%'.includes(ch)) return sum + size * 0.84
    return sum + (ch >= 'A' && ch <= 'Z' ? size * 0.65 : size * 0.55)
  }, 0)
  return isBold ? plain * BOLD_WIDTH : plain
}

// Cuts the middle out of a name that does not fit, so its extension stays readable.
export function fitMiddle(text: string, width: number, font: Font): string {
  const { size, isBold = false } = font
  if (measure(text, size, isBold) <= width) return text
  const chars = [...text]
  let keep = chars.length - 1
  while (keep > 2) {
    const head = Math.ceil(keep / 2)
    const cut = `${chars.slice(0, head).join('')}…${chars.slice(chars.length - (keep - head)).join('')}`
    if (measure(cut, size, isBold) <= width) return cut
    keep -= 1
  }
  return `${chars[0] ?? ''}…`
}
