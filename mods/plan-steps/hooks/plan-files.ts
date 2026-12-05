import { baseName } from './parse'
import { words } from './words'

// The files a step touched, said in one line: "3 dosya: c.test.ts, b.ts +1", the newest first.

const FILES_SHOWN = 2

export function filesText(files: string[]): string {
  if (files.length === 0) return ''
  const names = files.slice(-FILES_SHOWN).reverse().map(baseName).join(', ')
  const more = files.length > FILES_SHOWN ? ` +${files.length - FILES_SHOWN}` : ''

  return `${words().files(files.length)}: ${names}${more}`
}
