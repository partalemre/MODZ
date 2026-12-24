// The one-file build of a mod (rollup.config.mjs) for a machine that has neither Bun nor rollup: Node and any
// TypeScript library at hand. Usage: node tools/build/without-bun.mjs <typescript.js> <mod> [mod...]
// As rollup does, every file's code is laid at the top of one file, what is imported before what imports it, and a
// name two files both use at their top is told apart: the engine reads a hooks module's calls off its text, so
// nothing may be wrapped. `bin/modz build`'s own result should replace this one wherever Bun is.
import { createRequire } from 'node:module'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const [library, ...mods] = process.argv.slice(2)
const ts = createRequire(import.meta.url)(resolve(library))
const ROOT = resolve(import.meta.dirname, '../..')
const SUFFIXES = ['', '.ts', '.tsx', '/index.ts']
const isFile = path => existsSync(path) && statSync(path).isFile()
const slashed = path => path.replaceAll('\\', '/')

// Every kit file is the repo's own, as in rollup.config.mjs.
const oneKit = path => {
  const at = slashed(path).indexOf('/hooks/kit/')
  const root = at < 0 ? '' : join(ROOT, 'kit', path.slice(at + '/hooks/kit/'.length))

  return isFile(root) ? root : path
}
const found = (from, source) => {
  const path = SUFFIXES.map(suffix => join(dirname(from), source) + suffix).find(isFile)
  if (path === undefined) throw new Error(`${from}: ${source} not found`)

  return slashed(oneKit(path))
}

const JS = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.React, jsxFactory: 'h', jsxFragmentFactory: 'Fragment', removeComments: true, isolatedModules: true }
const isLink = one => (ts.isImportDeclaration(one) || ts.isExportDeclaration(one)) && one.moduleSpecifier !== undefined && one.moduleSpecifier.text.startsWith('.')

// The files a mod is made of, each as plain JS with where its imports lead, in the order they must run.
function filesOf(entry) {
  const files = new Map()
  const order = []
  const add = path => {
    if (files.has(path)) return
    const text = ts.transpileModule(readFileSync(path, 'utf8'), { fileName: path, compilerOptions: JS }).outputText
    const tree = ts.createSourceFile(path, text, ts.ScriptTarget.ES2023, true, ts.ScriptKind.JS)
    const links = new Map(tree.statements.filter(isLink).map(one => [one.moduleSpecifier.text, found(path, one.moduleSpecifier.text)]))
    files.set(path, { text, links })
    for (const next of links.values()) add(next)
    order.push(path)
  }
  add(entry)

  return { files, order }
}

const jsOf = path => `${path}.js`

// The files as one program, so that every name is known by what it stands for and not by its letters.
function programOf(files) {
  const texts = new Map([...files].map(([path, { text }]) => [jsOf(path), text]))
  const options = { allowJs: true, checkJs: false, noLib: true, noEmit: true, target: JS.target, module: JS.module, types: [] }
  const host = {
    ...ts.createCompilerHost(options),
    fileExists: path => texts.has(slashed(path)),
    readFile: path => texts.get(slashed(path)),
    getSourceFile: (path, target) => (texts.has(slashed(path)) ? ts.createSourceFile(path, texts.get(slashed(path)), target, true, ts.ScriptKind.JS) : undefined),
    resolveModuleNameLiterals: (literals, from) =>
      literals.map(({ text }) => {
        const path = files.get(slashed(from).slice(0, -3))?.links.get(text)

        return { resolvedModule: path === undefined ? undefined : { resolvedFileName: jsOf(path), extension: '.js', isExternalLibraryImport: false } }
      }),
  }

  return ts.createProgram([...texts.keys()], options, host)
}

// Whether a declaration stands at its file's top, in no function, block or class.
function isTop(declaration) {
  for (let at = declaration.parent; at !== undefined && !ts.isSourceFile(at); at = at.parent) if (ts.isFunctionLike(at) || ts.isBlock(at) || ts.isClassLike(at) || ts.isForStatement(at) || ts.isForOfStatement(at)) return false

  return true
}
const isNaming = one => ts.isVariableDeclaration(one) || ts.isBindingElement(one) || ts.isFunctionDeclaration(one) || ts.isClassDeclaration(one) || ts.isExportAssignment(one)

// One name for each thing at some file's top, no two alike; a new one is no name any file uses. `kept`: names that
// are the engine's or the language's own wherever they stand.
function namer(taken, kept) {
  const names = new Map()
  const used = new Set(kept)

  return (symbol, text) => {
    if (names.has(symbol)) return names.get(symbol)
    let name = text
    for (let i = 1; used.has(name) || name === 'default'; i++) name = taken.has(`${text}$${i}`) ? name : `${text}$${i}`
    used.add(name)
    names.set(symbol, name)

    return name
  }
}

// A name that is a member's or a property's, which stands for nothing at a file's top.
const isMember = node => {
  const { parent } = node

  return (ts.isPropertyAccessExpression(parent) && parent.name === node) || (ts.isPropertyAssignment(parent) && parent.name === node) || (ts.isBindingElement(parent) && parent.propertyName === node) || (ts.isMethodDeclaration(parent) && parent.name === node)
}
// `{ name }`, where a new name has to be said beside the old one.
const isShort = node => ts.isShorthandPropertyAssignment(node.parent) || (ts.isBindingElement(node.parent) && node.parent.name === node && ts.isObjectBindingPattern(node.parent.parent) && node.parent.propertyName === undefined)

function build(mod) {
  const hooks = join(ROOT, 'mods', mod, 'hooks')
  const { files, order } = filesOf(slashed(['register.tsx', 'register.ts'].map(name => join(hooks, name)).find(isFile)))
  const program = programOf(files)
  const checker = program.getTypeChecker()
  const taken = new Set()
  const kept = new Set(['h', 'Fragment'])
  // Each file's own locals: an imported name put back under its first name must not meet one.
  const locals = new Map(order.map(path => [path, new Set()]))
  for (const path of order) {
    const note = node => {
      if (ts.isIdentifier(node)) {
        taken.add(node.text)
        const isEngines = ts.isImportSpecifier(node.parent) && node.parent.parent.parent.parent.moduleSpecifier.text === 'claude-code'
        if (isEngines || (!isMember(node) && checker.getSymbolAtLocation(node) === undefined)) kept.add(node.text)
      }
      const isLocal = (ts.isVariableDeclaration(node) || ts.isBindingElement(node) || ts.isParameter(node) || ts.isFunctionDeclaration(node)) && !isTop(node)
      if ((isLocal || ts.isParameter(node)) && node.name !== undefined && ts.isIdentifier(node.name)) locals.get(path).add(node.name.text)
      ts.forEachChild(node, note)
    }
    note(program.getSourceFile(jsOf(path)))
  }
  const nameOf = namer(taken, kept)
  const engine = new Set()

  // The name of what an identifier stands for, every import followed; undefined for anything not at a file's top.
  const topOf = node => {
    let symbol = ts.isShorthandPropertyAssignment(node.parent) ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node)
    const first = symbol?.declarations?.[0]
    if (first === undefined) return undefined
    if (ts.isImportSpecifier(first) && first.parent.parent.parent.moduleSpecifier.text === 'claude-code') {
      engine.add(node.text)

      return undefined
    }
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    const declaration = symbol.declarations?.[0]

    return declaration !== undefined && isNaming(declaration) && isTop(declaration) ? nameOf(symbol, declaration.name?.text ?? 'default') : undefined
  }

  const bodies = order.map(path => {
    const tree = program.getSourceFile(jsOf(path))
    const edits = []
    const put = (from, to, text = '') => edits.push({ from, to, text })
    const walk = node => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const names = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause
        const isWhole = ts.isImportDeclaration(node) ? names !== undefined && ts.isNamespaceImport(names) : names === undefined || ts.isNamespaceExport(names)
        if (isWhole) throw new Error(`${path}: a whole file as one name is not built`)
        put(node.getFullStart(), node.end)
        return
      }
      if (ts.isExportAssignment(node)) {
        // `export default Name` names nothing new; anything else gets a name of its own.
        if (ts.isIdentifier(node.expression)) {
          put(node.getFullStart(), node.end)
          return
        }
        put(node.getStart(), node.expression.getStart(), `const ${nameOf(node.symbol, 'default')} = `)
        walk(node.expression)
        return
      }
      if (ts.isIdentifier(node)) {
        const name = isMember(node) ? undefined : topOf(node)
        if (name === undefined || name === node.text) return
        if (locals.get(path).has(name)) throw new Error(`${path}: ${node.text} is ${name}, which is a local there`)
        put(node.getStart(), node.end, isShort(node) ? `${node.text}: ${name}` : name)
        return
      }
      const words = ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : []
      for (const word of words) if (word.kind === ts.SyntaxKind.ExportKeyword || word.kind === ts.SyntaxKind.DefaultKeyword) put(word.getStart(), word.end + 1)
      ts.forEachChild(node, walk)
    }
    ts.forEachChild(tree, walk)
    edits.sort((a, b) => b.from - a.from)

    return edits.reduce((text, edit) => text.slice(0, edit.from) + edit.text + text.slice(edit.to), tree.text).trim()
  })
  const words = [...engine].sort().join(', ')
  const lines = ['// Built by tools/build/without-bun.mjs from the files beside it. Never edited by hand.', `import { ${words} } from 'claude-code';`, '', ...bodies.filter(body => body !== ''), '', 'export { register };', '']
  writeFileSync(join(hooks, 'bundle.js'), lines.join('\n'))
  console.log(`${mod}: ${order.length} files, ${lines.join('\n').length} characters`)
}

mods.forEach(build)
