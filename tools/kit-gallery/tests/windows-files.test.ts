import { expect, test } from 'claude-code/testing'

import { fileHrefs, pathOfHref } from '../hooks/kit/file-links'
import { isSecretPath } from '../hooks/kit/file-peek'
import { fileLink, fileSide, learnAddedFolder, learnRealFolder } from '../hooks/kit/file-side'

// The file names a mod draws, on a machine whose paths have drives and backslashes.

const CWD = 'C:\\proj\\app'

test('a file that may hold keys is told by its name whichever slash leads to it', () => {
  for (const path of ['C:\\proj\\.env', 'C:/proj/.env', 'sub\\.env.local', 'C:\\Users\\x\\.ssh\\config', 'C:\\Users\\x\\.claude\\settings.json', 'D:\\keys\\site.pem']) {
    expect([path, isSecretPath(path)]).toEqual([path, true])
  }
  for (const path of ['C:\\proj\\.env.example', 'C:\\proj\\src\\env.ts']) expect([path, isSecretPath(path)]).toEqual([path, false])
})

test('a file is inside the session by whole folder names, on the same drive', () => {
  for (const path of ['C:\\proj\\app\\src\\a.ts', 'C:/proj/app/a.ts', 'c:\\Proj\\App\\a.ts', 'src\\a.ts', 'src/a.ts']) {
    expect([path, fileSide(path, { cwd: CWD })]).toEqual([path, 'inside'])
  }
  for (const path of ['C:\\proj\\application\\a.ts', 'D:\\proj\\app\\a.ts', '..\\other\\a.ts', '\\\\srv\\share\\a.ts']) {
    expect([path, fileSide(path, { cwd: CWD })]).toEqual([path, 'outside'])
  }
})

test('a link that leaves the session is outside, and a learned or an added folder counts', () => {
  expect(fileSide('C:\\proj\\app\\link.ts', { cwd: CWD, realPath: 'D:\\else\\a.ts' })).toBe('outside')
  learnRealFolder('C:\\linked', 'E:\\real')
  expect(fileSide('C:\\linked\\a.ts', { cwd: 'C:\\linked', realPath: 'E:\\real\\a.ts' })).toBe('inside')
  learnAddedFolder('F:\\shared')
  expect(fileSide('F:/shared/b.ts', { cwd: CWD })).toBe('inside')
})

test('a link to a drive path is a file address the page reads back to the same file', () => {
  expect(fileLink('a', 'C:\\my proj\\a#1.ts')).toBe('[a](<file:///C:/my proj/a%231.ts>)')
  expect(pathOfHref(fileHrefs(fileLink('a', 'C:\\my proj\\a#1.ts'))[0] ?? '')).toBe('C:/my proj/a#1.ts')
  expect(fileLink('a', '/w/a.ts')).toBe('[a](<file:///w/a.ts>)')
})
