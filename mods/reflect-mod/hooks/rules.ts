// Pure rule logic: the cheap prefilter (trivial, secret, trigger words), the model's policy and
// verdict, rule similarity, and the marked CLAUDE.md section a rule is written into.

/** Longer prompts are task briefs and pastes: only "remember:" or a standing rule's excerpt of them is checked. */
export const MAX_PROMPT = 500
const MAX_RULE = 200
/** What the card quotes back of the person's own words. */
export const MAX_SAID = 200
export const START = '<!-- claude-reflect: learned rules (saved from the band; edit freely) -->'
export const END = '<!-- end claude-reflect -->'
/** Two rules this alike (ordered word pairs) are the same rule. */
export const SAME = 0.6
const SAME_BULLET = 0.8

/** Acknowledgements and go-aheads: nothing to learn, so no model call. English, Turkish, Russian. */
const TRIVIAL = new RegExp('^(y|yes|yep|ok|okay|k|go|go on|go ahead|continue|proceed|next|done|thanks|thank you|ty|great|nice|' +
  'cool|lgtm|tamam|tamamdır|tmm|evet|olur|peki|devam|devam et|sağol|sağ ol|teşekkürler|teşekkür ederim|eyvallah|harika|' +
  'süper|güzel|anladım|aynen|okey|да|ок|окей|ага|го|давай|дальше|продолжай|спасибо|отлично|\\d{1,3})[\\s.!)]*$', 'i')

// The shape of a correction aimed at Claude, not a lone word: a "no," that opens the prompt, a negated order
// ("don't add", "kullanma"), or a standing preference ("always", "from now on", "instead"). Every word stands
// whole (Unicode letters, so "hep" never matches "hepsini"); plain words like "use", "not" or "lütfen" never fire.
const W = (body: string) => `(?<![\\p{L}\\p{N}])(${body})(?![\\p{L}\\p{N}])`
// Words that make a sentence a standing rule wherever it sits: the only ones looked for inside a long message,
// where "no," or "don't" are mostly parts of the task itself.
const STANDING_EN = 'always|from (now|here) on|from today( on)?|going forward|next time|in (the )?future|make (it|this|that) a rule'
const STANDING_TR = 'asla|hiçbir zaman|her zaman|hep|daima|bundan (sonra(ki|kiler|kilerde)?|böyle)|(bir )?(dahaki|sonraki) (sefer|defa)(e|ye|lere)?|kural (yap|olsun)|kural olarak (kaydet|ekle|yaz)'
const STANDING_RU = 'никогда|всегда|впредь|отныне|с этого момента'
const STANDING = new RegExp(W(`${STANDING_EN}|${STANDING_TR}|${STANDING_RU}`), 'u')
const SHAPES = [
  // An opening refusal followed by its correction: "no, use pnpm", "hayır pnpm", "нет, используй".
  /^(no|nope|nah|hayır|нет)\s*[,.!:;—–-]/u,
  /^(hayır|нет)\s/u,
  new RegExp(`^${W('actually|wrong|yanlış|öyle değil')}`, 'u'),
  // A negated order to Claude; "I don't know" is the person talking about themselves.
  new RegExp(`(?<!(^|\\s)(i|we|it|they|that|this)\\s)${W("don'?t|do not|never|stop|quit|avoid|no more")}\\s+\\p{L}`, 'u'),
  new RegExp(W(`${STANDING_EN}|instead( of)?|rather than|prefer`), 'u'),
  new RegExp(W("i (told you|said|asked you|want you to|'d rather|would rather)|you (keep|always|never|forgot|should|shouldn'?t|must)"), 'u'),
  new RegExp(W('remember (that|this|to)|keep in mind|keep doing (it|this|that)|(every|each) time you|(after|before) (every|each)'), 'u'),
  new RegExp(`^${W('(every|each) time|by default|no longer')}`, 'u'),
  // Turkish negative imperatives keep their plural suffix: yapma, yapmayın, dokunmayınız.
  new RegExp(W('(yapma|etme|kullanma|ekleme|yazma|silme|değiştirme|dokunma|koyma|bırakma|çalıştırma|gönderme)(y[ıi]n([ıi]z)?)?'), 'u'),
  new RegExp(W(`${STANDING_TR}|sakın|yerine|tercih|istemiyorum|kaç kere|söylemiştim|demiştim|unutma|hatırla|aklında (tut|olsun|kalsın)|not al|sormadan|kalıcı (yap|olsun)`), 'u'),
  // What must not be done, said of Claude in the third person, or "never again": "eklemesin", "bir daha yapma".
  new RegExp(W('\\p{L}+m[ae]s[ıi]n(l[ae]r)?|bir daha (\\p{L}+ ){0,4}\\p{L}+m[ae](y[ıi]n([ıi]z)?)?'), 'u'),
  // "Her işten sonra özet ver", "her PR'da iki resim koy".
  new RegExp(W("her (\\p{L}+ ){1,2}(sonra|önce|sonunda|başında|bitince|bittiğinde)|her (iş|cevap|mesaj|pr|commit)['’ ]?[dt][ae]"), 'u'),
  new RegExp(`^${W('(standart|varsayılan) olarak')}`, 'u'),
  new RegExp(W(`${STANDING_RU}|вместо|не (надо|нужно|делай|используй|пиши|трогай)|запомни|больше не \\p{L}+(й|йте|ь|ьте)`), 'u'),
  new RegExp(`^${W('каждый раз')}`, 'u'),
]

// Words that state a habit in an order ("artık kısa yaz") and a fault in a report ("artık açılmıyor"): they fire only
// in a sentence whose verb, the last word of a Turkish sentence, is no report and no question.
const HABIT = new RegExp(W('artık|sürekli|mutlaka|her (seferinde|defasında)|ileride( de)?'), 'gu')
const POLITE = new RegExp(W('lütfen|tamam mı|olur mu'), 'gu')
const REPORTS = /(yor\p{L}*|[dt][ıiuü](m|k|n|n[ıiuü]z|l[ae]r)?|m[ıiuü]ş\p{L}*|(^|\s)(m[ıiuü]\p{L}*|var|yok|değil|neden|niye))$/u

function isHabitOrder(text: string): boolean {
  return (text.match(/[^.!?\n]+/g) ?? []).some(sentence => {
    const rest = sentence.replace(HABIT, ' ')
    const order = rest.replace(POLITE, ' ').replace(/[^\p{L}\p{N}]+$/u, '').trim()

    return rest !== sentence && order !== '' && !REPORTS.test(order)
  })
}

const SECRET = [
  /\b(sk|pk|rk|ghp|gho|ghs|github_pat|xox[abprs]|glpat)[-_][A-Za-z0-9_-]{8,}/i,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bAIza[0-9A-Za-z_-]{20,}/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, // a JWT
  /(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{32,}/, // a long token: letters and digits, no path or dots
  /(password|passwd|passphrase|secret|token|api[ _-]?key|şifre|parola|пароль|токен|ключ)\s*(\bis\b|:|=)\s*\S{4,}/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
]

export const looksSecret = (s: string): boolean => SECRET.some(re => re.test(s))

export const isTrivial = (text: string): boolean => TRIVIAL.test(text.trim())

/** Turkish lower case first (İ → i, I → ı), then the plain one, so both spellings meet the lists. */
export const hasTrigger = (text: string): boolean =>
  [text.toLocaleLowerCase('tr'), text.toLowerCase()].some(t => SHAPES.some(re => re.test(t.trim())) || isHabitOrder(t))

/** How much of a cut excerpt comes before its marker: a quarter, so the rule after the marker keeps the most room. */
const LEAD = MAX_PROMPT / 4
const SPACE = /\s/

type Span = { start: number; end: number }

/**
 * Where the first standing marker starts, -1 when there is none. Both lowerings keep the text's length
 * (İ becomes I before the plain one), so the index points into the original.
 */
function markerAt(text: string): number {
  const found = [text.toLocaleLowerCase('tr'), text.replace(/İ/g, 'I').toLowerCase()].map(t => t.search(STANDING)).filter(i => i >= 0)
  return found.length === 0 ? -1 : Math.min(...found)
}

/** The text's sentences end to end: a stop followed by space, or a line break, closes one. */
// A local is never named `start` here: the engine reads the bundle by name, and one that is assigned to would
// shadow register.tsx's own `start($, deps)` in its eyes and stop the mod from loading.
function sentences(text: string): Span[] {
  const spans: Span[] = []
  let from = 0
  for (const m of text.matchAll(/[.!?…]+\s+|\n+/g)) {
    const end = m.index + m[0].length
    spans.push({ start: from, end })
    from = end
  }
  if (from < text.length) spans.push({ start: from, end: text.length })
  return spans
}

/** One sentence longer than a prompt: MAX_PROMPT characters of it around the marker, never cutting a word. */
function windowAround(text: string, span: Span, at: number): string {
  let from = Math.max(span.start, at - LEAD)
  let end = Math.min(span.end, from + MAX_PROMPT)
  while (from > span.start && from < at && !SPACE.test(text[from - 1] ?? ' ')) from += 1
  const cut = end
  while (end < span.end && end > at && !SPACE.test(text[end] ?? ' ')) end -= 1
  if (end <= at) end = cut // One word longer than the window: a hard cut beats losing the marker.
  return text.slice(from, end).trim()
}

/**
 * The part of a long message that states a standing rule: the sentence with the first marker ("bundan sonra",
 * "always"), widened by the sentences after and before it while it stays within MAX_PROMPT; '' with no marker.
 * Long messages are mostly task briefs, so only this part goes to the check.
 */
export function standingExcerpt(text: string): string {
  const at = markerAt(text)
  const spans = sentences(text)
  const home = spans.findIndex(s => at < s.end)
  const span = spans[home]
  if (at < 0 || span === undefined) return ''
  if (span.end - span.start > MAX_PROMPT) return windowAround(text, span, at)
  let first = home
  let last = home
  const fits = (from: number, to: number) => (spans[to]?.end ?? 0) - (spans[from]?.start ?? 0) <= MAX_PROMPT
  for (let isGrowing = true; isGrowing;) {
    isGrowing = false
    // The sentence after first: a rule's detail usually follows its marker.
    if (last + 1 < spans.length && fits(first, last + 1)) [last, isGrowing] = [last + 1, true]
    if (first > 0 && fits(first - 1, last)) [first, isGrowing] = [first - 1, true]
  }
  return text.slice(spans[first]?.start ?? 0, spans[last]?.end ?? 0).trim()
}

export const remembered = (text: string): string | undefined =>
  /^\s*(remember|hatırla|unutma)\s*:\s*([\s\S]+)$/i.exec(text)?.[2]?.trim()

/** Turkish words differ by their suffixes (projede, projelerde): their first five letters stand for them. */
const STEM = 5

/** Ordered word pairs, short words kept: "pnpm, not npm" and "npm, not pnpm" share none. */
export function pairs(s: string): Set<string> {
  const words = s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}+#.\s]/gu, ' ').split(/\s+/).filter(Boolean).map(w => w.slice(0, STEM))
  const out = new Set<string>()
  if (words.length === 1) out.add(words[0] ?? '')
  for (let i = 0; i + 1 < words.length; i += 1) out.add(`${words[i]} ${words[i + 1]}`)
  return out
}

/** Overlap of two rules' ordered word pairs: 1 the same, 0 nothing in common. */
export function similarity(a: string, b: string): number {
  const x = pairs(a)
  const y = pairs(b)
  if (x.size === 0 || y.size === 0) return 0
  let both = 0
  for (const p of x) if (y.has(p)) both += 1
  return both / (x.size + y.size - both)
}

const bulletsOf = (file: string): string[] =>
  file.split('\n').filter(line => /^\s*[-*] /.test(line)).map(line => line.replace(/^\s*[-*]\s+/, ''))

/** Whether any bullet of `file` already says `rule`. */
export const isKnownIn = (file: string, rule: string, threshold = SAME): boolean =>
  bulletsOf(file).some(line => similarity(line, rule) >= threshold)

/** The one check every rule passes before it is kept or written, whoever wrote it. */
export function cleanRule(raw: string): string | undefined {
  const rule = raw.trim().replace(/^[-*]\s+/, '')
  if (rule === '' || rule.length > MAX_RULE) return undefined
  if (/[\r\n\u0000-\u001f\u007f]/.test(rule) || rule.includes('<!--') || rule.includes('-->')) return undefined
  if (looksSecret(rule)) return undefined
  return rule
}

function separator(file: string): string {
  if (file === '' || file.endsWith('\n\n')) return ''
  return file.endsWith('\n') ? '\n' : '\n\n'
}

/**
 * `file` with `rule` added as a bullet inside the marked section; the file unchanged when a similar bullet is there;
 * undefined when the markers are broken (one without the other, out of order, or repeated) - never guess where to write.
 */
export function withRule(file: string, rule: string): string | undefined {
  if (isKnownIn(file, rule, SAME_BULLET)) return file
  const starts = file.split(START).length - 1
  const ends = file.split(END).length - 1
  if (starts === 0 && ends === 0) {
    return `${file}${separator(file)}${START}\n## Learned rules\n- ${rule}\n${END}\n`
  }
  const start = file.indexOf(START)
  const end = file.indexOf(END)
  if (starts !== 1 || ends !== 1 || end < start) return undefined
  return `${file.slice(0, end)}- ${rule}\n${file.slice(end)}`
}
