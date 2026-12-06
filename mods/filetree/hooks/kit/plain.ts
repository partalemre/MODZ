// MODZ kit — the plain-language layer: any tool call said in one sentence that someone who has never coded
// follows ("Dosyaların içinde “login” arıyor"), worked out from the call's own name and input by rules. No model
// is asked and nothing is run, so it costs no tokens and can be drawn on every row. The language is passed in.
import type { Lang } from './lang'
import { commandKind, kindOf, leadsOf } from './plain-kind'
import type { Kind } from './plain-kind'
import { callSay, plainShell } from './plain-shell'
import { SHELL } from './plain-special'
import { COMMANDS, FAMILIES, VERSION, fill, own, textOf } from './plain-words'
import type { Entry } from './plain-words'

const NAME_MAX = 48

type Fields = Readonly<Record<string, unknown>>
// Which input field `{x}` names, and whether it is a path (its file name is kept), an address (its host) or a
// search for tools (the tools' own names).
type Tool = readonly [entry: Entry, field?: string, as?: 'file' | 'host' | 'tools']

const EDIT: Tool = [['Changing the file {x}', '{x} dosyasını değiştiriyor'], 'file_path', 'file']
const TASKS: Tool = [['Updating its to-do list', 'Yapılacaklar listesini güncelliyor']]
const HELPER: Tool = [['Handing a job to a helper agent[: {x}]', 'Bir yardımcı ajana iş veriyor[: {x}]'], 'description']
const BACKGROUND: Tool = [['Checking on a command running in the background', 'Arka planda çalışan komutun durumuna bakıyor']]
const STOP: Tool = [['Stopping a command running in the background', 'Arka planda çalışan komutu durduruyor']]
const TIMER: Tool = [['Setting up work to run later', 'Daha sonra çalışacak bir iş ayarlıyor']]

const TOOLS: Readonly<Record<string, Tool>> = {
  Read: [['Reading the file {x}', '{x} dosyasını okuyor'], 'file_path', 'file'],
  Write: [['Writing the file {x}', '{x} dosyasını yazıyor'], 'file_path', 'file'],
  Edit: EDIT, MultiEdit: EDIT,
  NotebookEdit: [['Changing the notebook {x}', '{x} not defterini değiştiriyor'], 'notebook_path', 'file'],
  Glob: [['Looking for files named like “{x}”', 'Adı “{x}” kalıbına uyan dosyaları arıyor'], 'pattern'],
  Grep: [['Searching inside files for “{x}”', 'Dosyaların içinde “{x}” arıyor'], 'pattern'],
  LS: [['Listing the files in a folder', 'Bir klasördeki dosyaları listeliyor']],
  WebSearch: [['Searching the web for “{x}”', 'İnternette “{x}” arıyor'], 'query'],
  WebFetch: [['Reading a web page[: {x}]', 'Bir internet sayfasını okuyor[: {x}]'], 'url', 'host'],
  Agent: HELPER, Task: HELPER,
  SubagentHandback: [['Handing its finished report back to the chat that started it', 'Bitirdiği işin raporunu kendisini başlatan sohbete teslim ediyor']],
  SendMessage: [['Sending a message to another agent', 'Başka bir ajana mesaj gönderiyor']],
  TodoWrite: TASKS, TaskCreate: TASKS, TaskUpdate: TASKS, TaskList: TASKS, TaskGet: TASKS, update_plan: TASKS,
  Skill: [['Loading a ready-made set of instructions[: {x}]', 'Hazır bir talimat paketini (skill) yüklüyor[: {x}]'], 'skill'],
  ToolSearch: [['Looking for a tool it needs[: {x}]', 'İhtiyaç duyduğu aracı arıyor[: {x}]'], 'query', 'tools'],
  AskUserQuestion: [['Asking you a question', 'Sana bir soru soruyor']],
  EnterPlanMode: [['Starting to write a plan before it acts', 'İşe başlamadan önce plan yazmaya geçiyor']],
  ExitPlanMode: [['Showing you its plan for approval', 'Hazırladığı planı onayına sunuyor']],
  BashOutput: BACKGROUND, TaskOutput: BACKGROUND, Monitor: BACKGROUND,
  KillShell: STOP, TaskStop: STOP,
  Artifact: [['Publishing a page you can open', 'Açabileceğin bir sayfa yayımlıyor']],
  SendUserFile: [['Sending you a file', 'Sana bir dosya gönderiyor']],
  ScheduleWakeup: TIMER, CronCreate: TIMER,
  EnterWorktree: [['Making a separate copy of the project to work in', 'Çalışmak için projenin ayrı bir kopyasını açıyor']],
}

const BROWSER: Entry = ['Using the browser', 'Tarayıcıyı kullanıyor']
// Connected services (MCP servers) by a word in their name; the first that fits wins.
const SERVERS: ReadonlyArray<readonly [RegExp, Entry]> = [
  [/brows|chrome|playwright/i, BROWSER],
  [/computer/i, ['Using the mouse and keyboard on this computer', 'Bu bilgisayarda fareyi ve klavyeyi kullanıyor']],
  [/github/i, ['Working on GitHub', 'GitHub üzerinde çalışıyor']],
  [/context7/i, ['Reading a library’s up-to-date manual', 'Bir kütüphanenin güncel kılavuzunu okuyor']],
  [/\brea\b/i, ['Taking an app apart to see how it works', 'Bir uygulamanın içini açıp nasıl çalıştığına bakıyor']],
  [/simulator/i, ['Using the iPhone simulator', 'iPhone simülatörünü kullanıyor']],
  [/terminal/i, ['Looking at your terminal', 'Terminaline bakıyor']],
  [/ccd_(session|sidebar|window)/i, ['Working with your chats', 'Sohbetlerinle çalışıyor']],
  [/ccd_|savvy|modz|skins|transceiver/i, ['Updating what the app shows you', 'Uygulamanın sana gösterdiklerini güncelliyor']],
]

// What a browser call does, by a word in the tool's name.
const BROWSER_ACTS: ReadonlyArray<readonly [RegExp, Entry]> = [
  [/navigate|open_url|preview_start/, ['Opening a page in the browser', 'Tarayıcıda bir sayfa açıyor']],
  [/screenshot/, ['Taking a picture of the page', 'Sayfanın görüntüsünü alıyor']],
  [/read_page|get_page|page_text|snapshot|find/, ['Reading the page in the browser', 'Tarayıcıdaki sayfayı okuyor']],
  [/click|press|hover|drag/, ['Clicking on the page', 'Sayfada bir yere tıklıyor']],
  [/type|fill|form_input|select/, ['Typing into the page', 'Sayfaya yazı yazıyor']],
  [/console|network|javascript|evaluate/, ['Checking how the page runs', 'Sayfanın nasıl çalıştığını denetliyor']],
]

// What a call to a connected service is about, when its input says: the page it opens, the words it looks for.
const AIMED = {
  browserOpen: ['Opening {x} in the browser', 'Tarayıcıda {x} sayfasını açıyor'],
  browserAsk: ['Searching for “{x}” in the browser', 'Tarayıcıda “{x}” arıyor'],
  serviceOpen: ['Opening {x} through the connected “{s}” service', 'Bağlı “{s}” servisiyle {x} adresini açıyor'],
  serviceAsk: ['Searching for “{x}” through the connected “{s}” service', 'Bağlı “{s}” servisiyle “{x}” arıyor'],
} as const satisfies Record<string, Entry>

const OTHER = {
  service: ['Using the connected “{x}” service', 'Bağlı “{x}” servisini kullanıyor'],
  tool: ['Using the “{x}” tool', '“{x}” aracını kullanıyor'],
  command: ['Running a terminal command', 'Bir terminal komutu çalıştırıyor'],
} as const satisfies Record<string, Entry>

const fieldsOf = (input: unknown): Fields => (typeof input === 'object' && input !== null ? (input as Fields) : {})
const clip = (text: string): string => (text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text)
const firstLine = (text: string): string => text.split('\n')[0]?.trim() ?? ''

function namedOf(value: unknown, as: Tool[2]): string {
  const text = typeof value === 'string' ? firstLine(value) : ''
  if (as === 'file') return text.split('/').filter(Boolean).at(-1) ?? ''
  if (as === 'host') return /^[a-z]+:\/\/([^/?#]+)/i.exec(text)?.[1] ?? ''
  // `select:mcp__ccd_session__start_session,Monitor` asks for those tools by name: "start session, Monitor".
  if (as === 'tools') return clip(text.replace(/^select:/, '').split(',').map(name => (name.split('__').at(-1) ?? name).replace(/_+/g, ' ').trim()).join(', '))

  return clip(text)
}

const URL_FIELDS = ['url', 'uri', 'href', 'page_url'] as const
const ASK_FIELDS = ['query', 'q', 'search', 'search_query'] as const
// A browser script names the page it opens: `await page.goto('https://x.com/a')`.
const GOTO = /\bgoto\(\s*['"`]([^'"`]+)/

// A database's `query` is a command to it, not words looked for.
const SQL = /^\s*(select|insert|update|delete|with|create|alter|drop)\b/i

type Aim = { open: string } | { ask: string } | undefined

// The page a call opens (its host, without "www.") or the words it searches for, read from its input.
function aimOf(fields: Fields): Aim {
  const texts = Object.values(fields).filter((value): value is string => typeof value === 'string')
  const url = URL_FIELDS.map(key => fields[key]).find(value => typeof value === 'string') ?? texts.map(text => GOTO.exec(text)?.[1]).find(Boolean)
  const host = namedOf(url, 'host').replace(/^www\./, '')
  if (host !== '') return { open: host }
  const ask = ASK_FIELDS.map(key => fields[key]).find(value => typeof value === 'string' && value.trim() !== '' && !SQL.test(value))

  return typeof ask === 'string' ? { ask: namedOf(ask, undefined) } : undefined
}

function aimedSay(aim: NonNullable<Aim>, server: string, lang: Lang): string {
  const isBrowser = server === ''
  const entry = 'open' in aim ? (isBrowser ? AIMED.browserOpen : AIMED.serviceOpen) : isBrowser ? AIMED.browserAsk : AIMED.serviceAsk

  return fill(textOf(entry, lang).replace('{s}', server), 'open' in aim ? aim.open : aim.ask)
}

// `mcp__github__search_code` is the server `github` and the tool `search_code`.
function serviceSay(tool: string, fields: Fields, lang: Lang): string {
  const [, server = '', ...rest] = tool.split('__')
  const name = rest.join(' ')
  // A service's tool that is one of Claude's own under another name (`update_plan`) is said as that one.
  if (own(TOOLS, rest.join('__')) !== undefined) return plainCall(rest.join('__'), fields, lang)
  const known = SERVERS.find(([pattern]) => pattern.test(server))?.[1]
  const aim = aimOf(fields)
  const act = BROWSER_ACTS.find(([pattern]) => pattern.test(name))?.[1]
  // A browser step that clicks or types says so; one that opens a page or runs a script names the page.
  if (known === BROWSER) return aim !== undefined && (act === undefined || act === BROWSER_ACTS[0]?.[1]) ? aimedSay(aim, '', lang) : textOf(act ?? BROWSER, lang)
  if (known !== undefined) return textOf(known, lang)
  // A server named by an id says nothing; its tool's own name says more.
  const isId = /^[0-9a-f-]{20,}$/i.test(server)
  if (aim !== undefined) return aimedSay(aim, (isId ? name : server).replace(/[_-]+/g, ' '), lang)

  return fill(textOf(isId ? OTHER.tool : OTHER.service, lang), clip((isId ? name : server).replace(/[_-]+/g, ' ')))
}

/**
 * A tool call in one plain sentence, in `lang`.
 *
 * @example plainCall('Bash', { command: 'git checkout -b fix/x' }, 'tr') // "Yeni bir çalışma dalı (branch) açıyor: fix/x"
 */
export function plainCall(tool: string, input: unknown, lang: Lang): string {
  const fields = fieldsOf(input)
  if (tool === 'Bash' || tool === 'PowerShell') {
    const command = typeof fields.command === 'string' ? fields.command : ''

    return command.trim() === '' ? textOf(OTHER.command, lang) : plainShell(command, lang)
  }
  if (tool.startsWith('mcp__')) return serviceSay(tool, fields, lang)
  const known = own(TOOLS, tool)
  if (known === undefined) return fill(textOf(OTHER.tool, lang), clip(tool))
  const [entry, field, as] = known
  const named = field === undefined ? '' : namedOf(fields[field], as)
  // A sentence built around a name it does not have would read broken: the tool's own name stands in.
  const template = textOf(entry, lang)

  return named === '' && /(^|[^[])\{x\}/.test(template.replace(/\[[^\]]*\]/g, '')) ? fill(textOf(OTHER.tool, lang), tool) : fill(template, named)
}

export type Part = { kind: Kind; text: string }

/**
 * Each piece of work a call does, in order, one sentence and kind apiece: a command line of three jobs is three
 * parts, so a row can tell all of them instead of "+2 more". Any other call is one part.
 *
 * @example partsOf('Bash', { command: 'du -sh . && df -h' }, 'tr').length // 2
 */
export function partsOf(tool: string, input: unknown, lang: Lang): Part[] {
  const command = tool === 'Bash' || tool === 'PowerShell' ? fieldsOf(input).command : undefined
  const parts = typeof command === 'string' ? leadsOf(command).map(call => ({ kind: commandKind(call), text: callSay(call, lang) ?? '' })) : []
  const unique = parts.filter((part, i) => part.text !== '' && parts.findIndex(other => other.text === part.text) === i)

  return unique.length > 1 ? unique : [{ kind: kindOf(tool, input), text: plainCall(tool, input, lang) }]
}

/** Every sentence the layer can say, for the test that checks each has a done form (plain-done.ts). */
export const SENTENCES: readonly Entry[] = [
  ...Object.values(TOOLS).map(([entry]) => entry), ...SERVERS.map(([, entry]) => entry), ...BROWSER_ACTS.map(([, entry]) => entry),
  ...Object.values(AIMED), ...Object.values(OTHER), VERSION, ...Object.values(COMMANDS), ...Object.values(FAMILIES).flatMap(family => [family.rest, ...Object.values(family.sub)]),
  ...Object.entries(SHELL).filter(([name]) => name !== 'then' && name !== 'more').map(([, entry]) => entry),
]

export { doneOf } from './plain-done'
export { plainShell } from './plain-shell'
export { KIND_ICON, kindOf, kindWord, purposeOf, reasonOf } from './plain-kind'
export type { Kind } from './plain-kind'
