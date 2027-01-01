import { expect, mock, test } from 'claude-code/testing'

import { cardText, fileLabel, projectLabels, rowsOf, standalone } from '../hooks/card'
import { projectKindOf, projectKinds } from '../hooks/kinds'
import { setLang } from '../hooks/kit/lang'
import { modelSlide } from '../hooks/story-b'
import { compact, dayText, words } from '../hooks/words'
import { concatList, FPS, frameAt, frameCount, holdsOf } from '../hooks/film'
import { scoreFor } from '../hooks/score'
import { postUrl } from '../hooks/share'
import { windowsImage } from '../hooks/share-windows'
import { bus, kick, play, RATE, together } from '../hooks/synth'
import type { Note } from '../hooks/synth'
import { pagePic, pageWidth, slidesFor, summaryPic } from '../hooks/story'
import { parseOutput, rootOf, transcriptPaths } from '../hooks/scan'
import { isWrapped, longestStreak, modelLabel, monthsOf, personaOf, weekdaysOf, wrappedOf } from '../hooks/stats'
import type { Raw } from '../hooks/scan'
import { OUTPUT, opened, READS, world } from './stubs'

// A film test draws every frame or plays the music, seconds of work that a busy machine stretches past the default limit.
const FILM_TEST = { timeoutMs: 30_000 }
// The button makes a whole film through the engine, 2,160 frames and their music: 3 to 4 s on the check's Linux, and a
// busy Mac has taken six times that. There is no smaller film, so these two have twice the time.
const WHOLE_FILM_TEST = { timeoutMs: 60_000 }


const SPEC = { year: 2026, readAt: 1 }
const rawOf = (): Raw => parseOutput(OUTPUT)

test('awk output reads into totals, and a line that does not read is dropped', () => {
  const raw = rawOf()
  expect(raw.stops).toBe(3)
  expect(raw.rightCount).toBe(7)
  expect(raw.outputTokens).toBe(260000)
  expect(raw.tools.Bash).toBe(50)
  expect(raw.chats).toEqual([30, 5])
  expect(parseOutput('X\tnot-a-number').stops).toBe(0)
})

test('the year comes to days, a streak, the top names and no scratch file', () => {
  const w = wrappedOf(rawOf(), SPEC)
  if (w === null) throw new Error('expected a reading')
  expect(w.prompts).toBe(35)
  expect(w.sessions).toBe(2)
  expect(w.activeDays).toBe(3)
  expect(w.streak).toBe(2)
  expect(w.busiestDay?.count).toBe(20)
  expect(w.topFile).toEqual({ name: 'pricing.ts', count: 9 })
  expect(w.topProject?.name).toBe('secret-client')
  expect(w.longestChat).toBe(30)
  expect(isWrapped(w)).toBe(true)
})

test('agents are ranked by work done, the hardest run named, and each month told apart', () => {
  const w = wrappedOf(rawOf(), SPEC)
  if (w === null) throw new Error('expected a reading')
  expect(w.agentRuns).toBe(10)
  expect(w.agentTools).toBe(80)
  expect(w.agents[0]?.type).toBe('backend')
  expect(w.hardest?.description).toBe('Fix the secret-client invoice')
  expect(monthsOf(rawOf())).toEqual([{ month: '2026-03', prompts: 35, runs: 10, project: 'secret-client', agent: 'general-purpose' }])
})

const allHolds = (spec: Parameters<typeof holdsOf>[0]) => [...holdsOf(spec)]

test('the film runs at 60 frames, hides names on every frame when masked, and shows them when on', FILM_TEST, () => {
  setLang('en')
  const w = wrappedOf(rawOf(), SPEC)
  if (w === null) throw new Error('expected a reading')
  expect(FPS).toBe(60)
  const hidden = { wrapped: w, isNamed: false }
  const slides = slidesFor(w)
  const holds = allHolds(hidden)
  expect(holds.reduce((sum, hold) => sum + hold.frames, 0)).toBe(frameCount(slides))
  // The moves really run at that rate: most frames are pictures of their own, not one held.
  expect(holds.length).toBeGreaterThan(frameCount(slides) / 2)
  for (const hold of holds) {
    expect(hold.source).not.toContain('secret-client')
    expect(hold.source).not.toContain('pricing.ts')
    expect(hold.source).not.toContain('<style>')
  }
  expect(holds.some(hold => hold.source.includes('Project'))).toBe(true)
  expect(frameAt({ wrapped: w, isNamed: true }, slides, Math.round(slides.slice(0, 5).reduce((sum, slide) => sum + slide.dur, 0) * FPS) + 180)).toContain('secret-client')
})

// A year of one chat and no agents: the shortest film there is, for the tests of the button and not of the pages.
const LONE = 'X\t0\t0\t0\t0\t0\nP\t2026-03-01T12\t10\nS\t10\nM\t2026-03\t/w\t10'
const LONE_READS = { ...READS, stdout: LONE }

test('a year with no agents drops their pages and still has a film', FILM_TEST, () => {
  const lone = parseOutput(LONE)
  const w = wrappedOf(lone, SPEC)
  if (w === null) throw new Error('expected a reading')
  const keys = slidesFor(w).map(slide => slide.key)
  expect(keys).not.toContain('crew')
  expect(keys).not.toContain('hardest')
  expect(allHolds({ wrapped: w, isNamed: false }).length).toBeGreaterThan(1)
})

test('the year adds its busiest weekday, hours, top lists and models', () => {
  const w = wrappedOf(rawOf(), SPEC)
  if (w === null) throw new Error('expected a reading')
  expect(w.busiestDay?.name).toBe('2026-03-02')
  expect(w.weekdays.reduce((sum, count) => sum + count, 0)).toBe(35)
  expect(weekdaysOf({ '2026-03-02': 20 })[0]).toBe(20)
  expect(w.hours.reduce((sum, count) => sum + count, 0)).toBe(35)
  expect(w.projects[0]).toEqual({ name: 'secret-client', count: 35 })
  expect(w.tools[0]).toEqual({ name: 'Bash', count: 50 })
  expect(w.files.map(file => file.name)).toEqual(['pricing.ts'])
  expect(w.models).toEqual([{ name: 'Opus 5.5', count: 90 }, { name: 'Sonnet 5', count: 10 }])
  expect(modelLabel('something-else')).toBe('something-else')
  expect(modelLabel('claude-sonnet-4-20250514')).toBe('Sonnet 4')
  expect(modelLabel('claude-opus-4-1-20250805')).toBe('Opus 4.1')
})

test('a model\u2019s share is of every reply, not only of the models listed, and English writes 40%', () => {
  setLang('en')
  const w = { models: [{ name: 'Opus 5.5', count: 40 }, { name: 'Sonnet 5', count: 10 }], modelReplies: 100 } as any
  const page = modelSlide({ w, t: 5 } as any)
  expect(page).toContain('40% of all replies')
  expect(page).toContain('Opus 5.5 · 40%')
  expect(modelSlide({ w: { ...w, modelReplies: undefined }, t: 5 } as any)).toContain('80% of all replies')
})

test('a count takes its unit after rounding, with the decimal mark of the language', () => {
  setLang('en')
  expect(compact(999_600)).toBe('1M')
  expect(compact(1_500)).toBe('1.5k')
  setLang('tr')
  expect(compact(1_500)).toBe('1,5k')
  setLang('en')
})

test('a saved reading from before the new figures is refused, so it is read again', () => {
  const w = wrappedOf(rawOf(), SPEC)
  if (w === null) throw new Error('expected a reading')
  const { projects: _gone, ...older } = w
  expect(isWrapped(older)).toBe(false)
})

test('the score is a WAV as long as its pages, the same every time, and each page sounds its own way', FILM_TEST, () => {
  const pages = [{ key: 'prompts', dur: 4 }, { key: 'hour', dur: 4 }]
  const bytes = Uint8Array.from(atob(scoreFor(pages)), char => char.charCodeAt(0))
  const samples = new Int16Array(bytes.buffer, 44)
  const loudness = (from: number) => samples.subarray(from * RATE * 2, (from + 4) * RATE * 2).reduce((sum, sample) => sum + Math.abs(sample), 0)
  expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RIFF')
  expect(samples.length).toBe(8 * RATE * 2)
  expect(scoreFor([{ key: 'crew', dur: 0.5 }])).toBe(scoreFor([{ key: 'crew', dur: 0.5 }]))
  expect(loudness(0)).toBeGreaterThan(0)
  expect(loudness(4)).toBeGreaterThan(0)
  // The second page's key alone changes what is heard there.
  const same = Uint8Array.from(atob(scoreFor([{ key: 'prompts', dur: 4 }, { key: 'prompts', dur: 4 }])), char => char.charCodeAt(0))
  const tail = (all: Uint8Array) => all.subarray(44 + 5 * RATE * 4, 44 + 7 * RATE * 4)
  expect(tail(bytes).some((byte, index) => byte !== tail(same)[index])).toBe(true)
  expect(samples.every(sample => Math.abs(sample) < 32_767)).toBe(true)
})

// The music is worked out a few pages a test: the time limit is one test's own.
const YEAR_PAGES = 14
const PAGES_AT_ONCE = 5
const scores = new Map<string, string>()
// Just past one bar, so a page whose band comes in late is heard with it too. One worked out before is not made again.
function musicOf(key: string): string {
  const made = scores.get(key) ?? scoreFor([{ key, dur: 2.1 }])
  scores.set(key, made)

  return made
}
for (let from = 0; from < YEAR_PAGES; from += PAGES_AT_ONCE) {
  const until = Math.min(YEAR_PAGES, from + PAGES_AT_ONCE)
  test(`every page of a full year has its own music (pages ${from + 1} to ${until} of ${YEAR_PAGES})`, FILM_TEST, () => {
    const w = wrappedOf(rawOf(), SPEC)
    if (w === null) throw new Error('expected a reading')
    const keys = slidesFor(w).map(slide => slide.key)
    expect(keys.length).toBe(YEAR_PAGES)
    expect(new Set(keys.slice(0, until).map(musicOf)).size).toBe(until)
  })
}

test('a note heard before sounds as it does played for the first time', () => {
  const notes: Note[] = [
    { at: 0, len: 0.1, midi: 57, wave: 'saw', gain: 0.3, cutoff: 900, sweep: 2, detune: 9 },
    { at: 0.05, len: 0.1, midi: 57, wave: 'saw', gain: 0.1, pan: 0.4, cutoff: 900, sweep: 2, detune: 9 },
    { at: 0.1, len: 0.1, midi: 57, wave: 'saw', gain: 0.3, cutoff: 900, sweep: 2 },
    { at: 0.15, len: 0.1, midi: 57, wave: 'square', gain: 0.3, cutoff: 900, sweep: 2 },
    { at: 0.2, len: 0.1, midi: 57, wave: 'square', gain: 0.3, cutoff: 900, sweep: 2, decay: 9 },
    { at: 0.25, len: 0.1, midi: 57, wave: 'square', gain: 0.3, attack: 0.05, release: 0.01, cutoff: 900, sweep: 2, decay: 9 },
    // The end of the song cuts this one short.
    { at: 0.95, len: 0.1, midi: 57, wave: 'saw', gain: 0.3, cutoff: 900, sweep: 2, detune: 9 },
  ]
  const kicks = [0, 0.4, 0.9]
  const kept = bus(1)
  const fresh = bus(1)
  for (const note of notes) {
    play(kept, note)
    play(fresh, note)
    fresh.heard.clear()
  }
  for (const at of kicks) {
    kick(kept, at, 0.7)
    kick(fresh, at, 0.7)
    fresh.heard.clear()
  }
  // Seven notes and three kicks, of which five and two differ.
  expect(kept.heard.size).toBe(7)
  expect(kept.l.some(sample => sample !== 0)).toBe(true)
  expect(kept.l.every((sample, index) => sample === fresh.l[index])).toBe(true)
  expect(kept.r.every((sample, index) => sample === fresh.r[index])).toBe(true)
})

test('notes laid in together sound as they do one by one, at the gain asked', () => {
  const chord = (gain: number): Note[] => [57, 60, 64].map((midi, index) => ({ at: 0, len: 0.1, midi, wave: 'tri', gain, pan: index * 0.4 - 0.4, decay: 4, cutoff: 3000 }))
  const one = bus(0.5)
  const all = bus(0.5)
  // The third is cut short by the end.
  for (const at of [0, 0.1, 0.45]) {
    for (const note of chord(0.2)) play(one, { ...note, at })
    together(all, { at, len: 0.16, gain: 0.2, key: 'chord' }, alone => chord(1).forEach(note => play(alone, note)))
  }
  expect(one.r.some(sample => Math.abs(sample) > 0.1)).toBe(true)
  // A 16-bit file's step is 1/32767.
  const isSame = (side: 'l' | 'r') => one[side].every((sample, index) => Math.abs(sample - (all[side][index] as number)) < 1 / 65_534)
  expect(isSame('l') && isSame('r')).toBe(true)
})

test('the concat list holds each picture and repeats the last', () => {
  const list = concatList('/d', [{ frames: 60 }, { frames: 30 }])
  expect(list.split('\n')).toEqual(["file '/d/f00000.png'", 'duration 1.00000', "file '/d/f00001.png'", 'duration 0.50000', "file '/d/f00001.png'", ''])
})

test('a year with no prompt has no card, and a damaged saved reading is refused', () => {
  expect(wrappedOf(parseOutput('X\t0\t0\t0\t0\t0'), SPEC)).toBeNull()
  expect(isWrapped({ year: 2026 })).toBe(false)
  expect(isWrapped(null)).toBe(false)
})

test('the streak counts days in a row and skips gaps', () => {
  expect(longestStreak(['2026-01-01', '2026-01-02', '2026-01-03', '2026-02-10'])).toBe(3)
  expect(longestStreak(['2026-12-31'])).toBe(1)
  expect(longestStreak([])).toBe(0)
})

test('each persona follows its own measure', () => {
  const base = { prompts: 100, agentCalls: 0, nightShare: 0, average: 10, stops: 0 }
  expect(personaOf(base)).toBe('builder')
  expect(personaOf({ ...base, nightShare: 0.4 })).toBe('owl')
  expect(personaOf({ ...base, agentCalls: 30 })).toBe('commander')
  expect(personaOf({ ...base, stops: 15 })).toBe('director')
  expect(personaOf({ ...base, average: 40 })).toBe('marathoner')
  expect(personaOf({ ...base, average: 2 })).toBe('sprinter')
})

test('a mask takes names off every page, the shared image, the text and the post', () => {
  setLang('en')
  const wrapped = wrappedOf(rawOf(), SPEC)
  if (wrapped === null) throw new Error('expected a reading')
  const hidden = { wrapped, isNamed: false }
  const pages = slidesFor(wrapped).map((_, index) => pagePic(hidden, index, 360).source)
  for (const text of [...pages, summaryPic(hidden).source, cardText(hidden)]) {
    expect(text).not.toContain('pricing.ts')
    expect(text).not.toContain('secret-client')
  }
  expect(rowsOf(hidden).some(row => /^TypeScript file, 9 edits$/.test(row.value))).toBe(true)
  const named = { wrapped, isNamed: true }
  expect(cardText(named)).toContain('pricing.ts')
  expect(summaryPic(named).source).toContain('secret-client')
  expect(decodeURIComponent(postUrl(named))).not.toContain('secret-client')
})

test('a page takes the width it is given, at 9:16', () => {
  setLang('en')
  const wrapped = wrappedOf(rawOf(), SPEC)
  if (wrapped === null) throw new Error('expected a reading')
  const pic = pagePic({ wrapped, isNamed: true }, 99, 360)
  expect([pic.width, pic.height]).toEqual([360, 640])
  expect(pic.source).toContain('viewBox="0 0 540 960"')
  // A frame clips markup bigger than itself, so the markup says the size it is drawn at.
  expect(pic.source).toContain('width="360" height="640"')
})

test('a page fits the pane both ways and leaves the buttons on screen', () => {
  const heightOf = (width: number) => (width * 16) / 9
  // A small window that says no rows: the height decides, and the page and its buttons stay within it.
  expect(heightOf(pageWidth(32, 0)) + 190).toBeLessThanOrEqual(591)
  // A tall pane: the width decides, never past the pane.
  expect(pageWidth(32, 80)).toBe(288)
  expect(pageWidth(80, 200)).toBe(400)
  // A very short pane keeps the page readable, a very narrow one keeps it inside.
  expect(pageWidth(32, 5)).toBe(180)
  expect(pageWidth(15, 0)).toBe(135)
})

test('the shared file stands alone: no style, no theme class, its colours on it', () => {
  setLang('en')
  const wrapped = wrappedOf(rawOf(), SPEC)
  if (wrapped === null) throw new Error('expected a reading')
  const saved = standalone(summaryPic({ wrapped, isNamed: false }))
  expect(saved).not.toContain('<style>')
  expect(saved).not.toContain('class="f-')
  expect(saved).toContain('fill="#')
})

test('a Turkish card speaks Turkish', () => {
  setLang('tr')
  const wrapped = wrappedOf(rawOf(), SPEC)
  if (wrapped === null) throw new Error('expected a reading')
  expect(cardText({ wrapped, isNamed: false })).toContain('Claude Code ile 2026 yılım')
  setLang('en')
})

test('the paths take sessions from the year and subagents beside them', async () => {
  const dirs: Record<string, Array<{ name: string; kind: string; size: number; mtimeMs: number }>> = {
    '/r': [{ name: 'p', kind: 'dir', size: 0, mtimeMs: 0 }],
    '/r/p': [
      { name: 'old.jsonl', kind: 'file', size: 1, mtimeMs: 5 },
      { name: 'new.jsonl', kind: 'file', size: 1, mtimeMs: 50 },
      { name: 'new', kind: 'dir', size: 0, mtimeMs: 0 },
      { name: 'memory', kind: 'dir', size: 0, mtimeMs: 0 },
    ],
    '/r/p/new/subagents': [
      { name: 'agent-1.jsonl', kind: 'file', size: 1, mtimeMs: 50 },
      { name: 'agent-1.meta.json', kind: 'file', size: 1, mtimeMs: 50 },
    ],
  }
  const list = async (dir: string) => {
    const found = dirs[dir]
    if (found === undefined) throw new Error('ENOENT')

    return found
  }
  expect(await transcriptPaths(list, '/r', 10)).toEqual(['/r/p/new/subagents/agent-1.meta.json', '/r/p/new.jsonl', '/r/p/new/subagents/agent-1.jsonl'])
  expect(rootOf('/home/me/.claude/projects/-work/abc.jsonl')).toBe('/home/me/.claude/projects')
  expect(rootOf('')).toBe('')
})


test('/wrapped refuses a year that is not one, and reads nothing', async ($: any, on: any) => {
  const edges = world(on, { awk: READS })
  mock.clock(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.command.run({ command: 'wrapped', args: 'rm -rf' })
  expect(ran.text).toContain('Give a year')
  expect(edges.runs).toEqual([])
})

test('desktop: the read shows progress, then pages that name only kinds; next moves; a press shows real names; copying saves a PNG', async ($: any, on: any) => {
  const { ui, clock, runs, store, written } = await opened($, on, { awk: READS })
  expect(await ui.find({ type: 'Text', text: /Reading your 2026/ })).toBeDefined()
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  expect(runs[0]?.[0]).toBe('awk')
  expect(runs[0]).toContain('YEAR=2026')
  // The local month edges go with it, so awk cuts the year where the person's calendar does.
  expect(runs[0]?.some(arg => arg.startsWith('BOUNDS=') && arg.split(',').length === 13)).toBe(true)
  expect(isWrapped(store.get('wrapped.2026'))).toBe(true)
  const first = (await ui.find({ type: 'Svg' }))?.props
  // A frame's own margin would push the page out past its edge.
  expect(first?.source).toContain('body{margin:0}')
  expect(first?.isInteractive).toBe(true)
  await ui.press({ key: 'next' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).not.toBe(first?.source)
  await ui.press({ key: 'back' })
  await ui.press({ key: 'back' })
  expect((await ui.find({ type: 'Svg' }))?.props.source).toBe(first?.source)

  await ui.press({ key: 'copy-image' })
  expect(String(written.get('/home/me/Downloads/wrapped-2026.svg'))).not.toContain('secret-client')
  expect(runs.map(run => run[0])).toEqual(['awk', 'sips', 'osascript'])
  expect(await ui.find({ type: 'Text', text: /Copied: .*wrapped-2026\.png/ })).toBeDefined()

  await ui.press({ key: 'names' })
  await ui.press({ key: 'copy-image' })
  expect(String(written.get('/home/me/Downloads/wrapped-2026.svg'))).toContain('secret-client')
})

test('sharing on X copies the image and opens a post with the words filled in, sending nothing itself', async ($: any, on: any) => {
  const { ui, clock, runs } = await opened($, on, { awk: READS })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'share-x' })
  expect(runs.map(run => run[0]).slice(-3)).toEqual(['sips', 'osascript', 'open'])
  expect(String(runs.at(-1)?.at(-1))).toContain('https://x.com/intent/post?text=')
  expect(await ui.find({ type: 'Text', text: /Cmd\+V/ })).toBeDefined()
})

test('the film button draws, encodes, opens the video and removes its frames', WHOLE_FILM_TEST, async ($: any, on: any) => {
  const { ui, clock, runs, written } = await opened($, on, { awk: LONE_READS })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'film' })
  expect(await ui.find({ type: 'Text', text: /Making the video/ })).toBeDefined()
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  const commands = runs.map(run => run[0])
  expect(commands).toContain('sips')
  expect(commands.slice(-4)).toEqual(['base64', 'ffmpeg', 'open', 'rm'])
  // By the kit's rule: a video goes to QuickTime Player, never Xcode or an editor.
  expect(runs.at(-2)?.slice(0, 4)).toEqual(['open', '-a', 'QuickTime Player', '--'])
  expect(runs.at(-3)).toContain('/tmp/wrapped-film-2026/score.wav')
  expect(written.has('/tmp/wrapped-film-2026/score.wav.b64')).toBe(true)
  expect(runs.at(-3)).toContain('/home/me/Downloads/wrapped-2026.mp4')
  expect(runs.at(-1)?.at(-1)).toBe('/tmp/wrapped-film-2026')
  expect([...written.keys()].some(path => path.startsWith('/tmp/wrapped-film-2026/f'))).toBe(true)
  expect(await ui.find({ type: 'Text', text: /Video saved/ })).toBeDefined()
})

test('a failed encode says why and still removes the frames', WHOLE_FILM_TEST, async ($: any, on: any) => {
  const { ui, clock, runs } = await opened($, on, { awk: LONE_READS, ffmpeg: 1 })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'film' })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  expect(await ui.find({ type: 'Text', text: /No video: ffmpeg/ })).toBeDefined()
  expect(runs.at(-1)?.[0]).toBe('rm')
  expect(runs.map(run => run[0])).not.toContain('open')
})

test('with no HOME set the picture is saved in the person\'s own Downloads', async ($: any, on: any) => {
  const { ui, clock, written } = await opened($, on, { awk: READS, sips: 1, home: { USERPROFILE: '/profiles/me' } })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'copy-image' })

  expect([...written.keys()]).toEqual(['/profiles/me/Downloads/wrapped-2026.svg'])
})

test('sharing on X with no converter opens the post but never says the image is ready to paste', async ($: any, on: any) => {
  const { ui, clock, runs } = await opened($, on, { awk: READS, sips: 1 })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'share-x' })
  expect(runs.map(run => run[0])).toContain('open')
  expect(await ui.find({ type: 'Text', text: /Cmd\+V/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Could not copy/ })).toBeDefined()
})

test('with no converter the image is not copied and its SVG is named', async ($: any, on: any) => {
  const { ui, clock, runs } = await opened($, on, { awk: READS, sips: 1 })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'copy-image' })
  expect(runs.map(run => run[0])).not.toContain('osascript')
  expect(await ui.find({ type: 'Text', text: /Could not copy.*wrapped-2026\.svg/ })).toBeDefined()
})

test('terminal: the same figures as text', async ($: any, on: any) => {
  const { ui, clock } = await opened($, on, { awk: READS, surface: 'terminal' })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  expect(await ui.find({ type: 'Text', text: /My 2026 with Claude Code/ })).toBeDefined()
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})

test('a failed awk says so', async ($: any, on: any) => {
  const { ui, clock } = await opened($, on, { awk: { exitCode: 2, stdout: '', stderr: 'awk: boom' } })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  expect(await ui.find({ type: 'Text', text: /could not be read/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /awk: boom/ })).toBeDefined()
})

test('an empty year explains where transcripts go', async ($: any, on: any) => {
  const { ui, clock } = await opened($, on, { awk: { exitCode: 0, stdout: 'X\t0\t0\t0\t0\t0', stderr: '' } })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  expect(await ui.find({ type: 'Text', text: /cleanupPeriodDays/ })).toBeDefined()
})

test('a project is told by what it holds, never by its name', () => {
  expect(projectKindOf(['.claude-plugin', 'package.json'])).toBe('claude')
  expect(projectKindOf(['Assets', 'ProjectSettings', 'Packages'])).toBe('game')
  expect(projectKindOf(['game', 'assets', 'docs'])).toBe('game')
  expect(projectKindOf(['pubspec.yaml', 'lib'])).toBe('mobile')
  expect(projectKindOf(['package.json', 'src'], { packageText: '{"dependencies":{"next":"16"}}' })).toBe('web')
  expect(projectKindOf(['package.json', 'src'], { packageText: '{"dependencies":{"zod":"4"}}' })).toBe('tool')
  expect(projectKindOf(['NOTES.md', 'report.pdf'])).toBe('writing')
  expect(projectKindOf(['src', 'README.md'], { readmeText: 'A chess game. The game runs offline. Every game is saved.' })).toBe('game')
  expect(projectKindOf(['src', 'README.md'], { readmeText: 'A game changer for logs.' })).toBe('tool')
  expect(projectKindOf(['index.html', 'a.pdf', 'b.pdf'])).toBe('writing')
  expect(projectKindOf(['index.html', 'styles', 'scripts'])).toBe('web')
  expect(projectKindOf(['src', 'README.md'], { readmeText: `It is an app, not a game. The game is gone. No game here. ${'x'.repeat(14000)}` })).toBe('tool')
  expect(projectKindOf([])).toBe('other')
})

test('a moved folder is other, and a package.json is read only when it is there', async () => {
  const io = { list: async (dir: string) => { if (dir === '/w/gone') throw new Error('no such folder'); return [{ name: 'package.json' }] }, read: async () => '{"dependencies":{"react":"19"}}' }
  expect(await projectKinds(['/w/gone', '/w/site', '/w/hidden'], new Set(['gone', 'site']), io)).toEqual({ gone: 'other', site: 'web' })
})

test('a file says its kind and the language of its code, not its name', () => {
  setLang('en')
  expect(fileLabel('pricing.ts', false)).toBe('TypeScript file')
  expect(fileLabel('pricing.ts', true)).toBe('pricing.ts')
  expect(fileLabel('pricing.test.ts', false)).toBe('Test file')
  expect(fileLabel('CLAUDE.md', false)).toBe('Agent instructions')
  expect(fileLabel('WORK_ORDER.md', false)).toBe('Document')
  expect(fileLabel('settings.json', false)).toBe('Settings file')
  expect(fileLabel('mystery', false)).toBe('Code file')
})

test('two projects of one kind stay apart, and a kind is what the card says', () => {
  setLang('en')
  const wrapped = wrappedOf(rawOf(), SPEC)
  if (wrapped === null) throw new Error('expected a reading')
  const names = wrapped.projects.map(row => row.name)
  const kinds = Object.fromEntries(names.map(name => [name, 'game' as const]))
  const labels = projectLabels({ ...wrapped, projectKinds: kinds }, false)
  expect(labels.get(names[0] as string)).toBe('Game')
  if (names[1] !== undefined) expect(labels.get(names[1])).toBe('Game 2')
  expect(cardText({ wrapped: { ...wrapped, projectKinds: kinds }, isNamed: false })).toContain('Game')
})

test('a reading from before kinds is read again', () => {
  const wrapped = wrappedOf(rawOf(), SPEC)
  const { projectKinds: dropped, ...older } = wrapped as NonNullable<typeof wrapped>
  expect(dropped).toEqual({})
  expect(isWrapped(older)).toBe(false)
})

test('one project under two spellings is one row, under the name it had most', () => {
  const w = wrappedOf(parseOutput('X\t0\t0\t0\t0\t0\nP\t2026-03-01T12\t10\nC\t/w/Satranç 2\t7\nC\t/w/Satranc2\t5\nC\t/w/other\t9\nM\t2026-03\t/w/Satranc2\t5'), SPEC)
  expect(w?.projects).toEqual([{ name: 'Satranç 2', count: 12 }, { name: 'other', count: 9 }])
  expect(w?.topProject).toEqual({ name: 'Satranç 2', count: 12 })
  expect(w?.months[0]?.project).toBe('Satranç 2')
})

test('the page says the day it was read as a person writes it, never an ISO date', () => {
  setLang('tr')
  expect(words().readAt(dayText('2026-11-14'))).toBe('14 Kasım 2026 günü okundu.')
  expect(words().readAt(dayText('2026-03-04'))).toBe('4 Mart 2026 günü okundu.')
  setLang('en')
  expect(words().readAt(dayText('2026-11-14'))).toBe('Read on 14 Nov 2026.')
})

const ON_WINDOWS = { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\me' }

test('on Windows copying draws the page with Edge, and no button offers what only a Mac can make', async ($: any, on: any) => {
  const { ui, clock, runs, envs, written } = await opened($, on, { awk: READS, home: ON_WINDOWS })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'copy-image' })
  // Each system's engine spells this path its own way on the way to the disk; what Edge is handed is held below.
  expect([...written.keys()].filter(path => /me[\\/]Downloads[\\/]wrapped-2026\.svg$/.test(path))).toHaveLength(1)
  expect(runs.map(run => run[0])).toEqual(['awk', 'powershell'])
  expect(envs.at(-1)).toEqual({ WRAPPED_SVG: 'C:\\Users\\me\\Downloads\\wrapped-2026.svg', WRAPPED_PNG: 'C:\\Users\\me\\Downloads\\wrapped-2026.png' })
  // A double quote or the folder's name inside the command would be read by the command line, not by the script.
  expect(runs.at(-1)!.join(' ')).not.toMatch(/"|Users/)
  expect(await ui.find({ type: 'Text', text: /^Copied.*Downloads.wrapped-2026\.png/ })).toBeDefined()
  expect(await ui.find({ key: 'film' })).toBeUndefined()
})

test('on Windows sharing opens the post through the system and names its own paste key', async ($: any, on: any) => {
  const { ui, clock, runs, envs } = await opened($, on, { awk: READS, home: ON_WINDOWS })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'share-x' })
  expect(runs.map(run => run[0])).toEqual(['awk', 'powershell', 'powershell'])
  expect(envs.at(-1)!.PANE_OPEN_TARGET).toMatch(/^https:\/\/x\.com\/intent\/post\?text=/)
  expect(await ui.find({ type: 'Text', text: /press Ctrl\+V/ })).toBeDefined()
})

test('on Windows an image the clipboard refused is named where it is', async ($: any, on: any) => {
  const { ui, clock } = await opened($, on, { awk: READS, home: ON_WINDOWS, powershell: 4 })
  for (let tick = 0; tick < 5; tick += 1) await clock.advance(1)
  await ui.press({ key: 'copy-image' })
  expect(await ui.find({ type: 'Text', text: /Could not copy.*wrapped-2026\.png/ })).toBeDefined()
})

test('the image Windows cannot draw stays an SVG', async () => {
  const io = { svg: 'a.svg', png: 'a.png', width: 540, height: 960, scale: 2 }
  expect(await windowsImage(async () => ({ exitCode: 3 }), io)).toBe('none')
  expect(await windowsImage(async () => Promise.reject(new Error('ENOENT')), io)).toBe('none')
})

test('the command says a video only where one can be made', () => {
  for (const lang of ['en', 'tr'] as const) {
    setLang(lang)
    expect(words().commandHelp(true)).toContain('video')
    expect(words().commandHelp(false)).not.toContain('video')
  }
  setLang('en')
})
