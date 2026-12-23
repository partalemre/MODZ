import { expect, test } from 'claude-code/testing'

import { absoluteOf, baseName, fileUrl, fromBash, homeFrom, isInside, isRootedPath, samePathKey, slashed } from '../hooks/kit/os-path'

const WIN = 'C:\\work'

test('a Windows path is rooted, and its last name is its file', () => {
  for (const path of ['C:\\proj\\a.ts', 'C:/proj/a.ts', '\\\\srv\\share\\a.ts', '/proj/a.ts']) {
    expect(isRootedPath(path)).toBe(true)
    expect(baseName(path)).toBe('a.ts')
  }
  for (const path of ['src/a.ts', 'C:a.ts', './C:/a']) expect(isRootedPath(path)).toBe(false)
})

test('a path is made absolute against the folder it is typed in, whichever way each is written', () => {
  expect(absoluteOf('C:/proj', WIN)).toBe('C:/proj')
  expect(absoluteOf('/c/proj', WIN)).toBe('C:/proj')
  expect(absoluteOf('src\\..\\a.ts', WIN)).toBe('C:/work/a.ts')
  expect(absoluteOf('\\\\srv\\share\\x\\..\\a.ts', WIN)).toBe('//srv/share/a.ts')
  expect(absoluteOf('../a.ts', '/work/app')).toBe('/work/a.ts')
  expect(absoluteOf('a.ts', 'app')).toBeNull()
})

test('off Windows nothing is rewritten: a backslash is a letter of a name, and /c is a folder', () => {
  expect(slashed('/tmp/a\\b')).toBe('/tmp/a\\b')
  expect(fromBash('/c/proj', '/work')).toBe('/c/proj')
  expect(absoluteOf('a\\b', '/work')).toBe('/work/a\\b')
  expect(samePathKey('/Work/A')).not.toBe(samePathKey('/work/a'))
})

test('inside is by whole folder names; Windows ignores case, and another drive is outside', () => {
  expect(isInside('c:/Work/src/a.ts', WIN)).toBe(true)
  expect(isInside('C:\\workshop\\a.ts', WIN)).toBe(false)
  expect(isInside('D:\\work\\a.ts', WIN)).toBe(false)
  expect(isInside('/work', '/work/')).toBe(true)
  expect(isInside('/a', '/')).toBe(true)
})

test('a file address has three slashes before a drive, two before a share', () => {
  expect(fileUrl('C:\\p\\a.ts')).toBe('file:///C:/p/a.ts')
  expect(fileUrl('\\\\srv\\share\\a.ts')).toBe('file://srv/share/a.ts')
  expect(fileUrl('/p/a.ts')).toBe('file:///p/a.ts')
})

test('home is HOME, else USERPROFILE', async () => {
  const home = (vars: Record<string, string>) => homeFrom(async name => vars[name])
  expect(await home({ HOME: '/u/x', USERPROFILE: 'C:\\u' })).toBe('/u/x')
  expect(await home({ USERPROFILE: 'C:\\Users\\x' })).toBe('C:\\Users\\x')
  expect(await home({})).toBe('')
})
