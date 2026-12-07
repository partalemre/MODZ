// What a restore point's row says, in words a person who never coded reads (DESIGN.md §10): no tool letters, no
// kind that only repeats the page's name.
import { expect, test } from 'claude-code/testing'

import { setLang } from '../hooks/lang'
import { factsOf, rowWords } from '../hooks/pane'

const entry = { ref: 'refs/checkpoints/k/s/1', commit: 'c1', at: 0, label: 'fix login' }

test('a turn says the files it changed and what else it did, never its tools as letters', () => {
  setLang('en')
  expect(factsOf({ files: 3, tools: ['E', 'W', '$', 'R', 'G'] })).toBe('worked on 3 files · ran commands · used the web')
  expect(factsOf({ files: 1, tools: ['E'] })).toBe('worked on 1 file')
  expect(factsOf({ tools: ['R', 'S'] })).toBe('')
  setLang('tr')
  expect(factsOf({ files: 2, tools: ['$', 'A'] })).toBe('2 dosyada çalıştı · komut çalıştırdı · yardımcı ajan kullandı')
})

test('a row with no turn number has no kind beneath it; a numbered one keeps its turn', () => {
  setLang('tr')
  expect(rowWords(entry, {})).toEqual({ lead: 'fix login', kind: null })
  expect(rowWords(entry, { [entry.ref]: { turn: 4 } })).toEqual({ lead: 'fix login', kind: 'Tur 4' })
})
