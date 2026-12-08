// The film's edit as data: what is on screen and heard, second by second. build.mjs turns it into index.html.
// Times are film seconds; the beats come from ../timeline.json, which the village's own direction reads too.
import { readFileSync } from 'node:fs'

const TL = JSON.parse(readFileSync(new URL('../timeline.json', import.meta.url), 'utf8'))
export const T = TL.beats
export const DURATION = TL.duration
export const PLATE = { src: 'assets/plates/plate-v2.mp4', start: TL.plate_start, width: 1920, height: 1350 }

// Two frames cut from the same taller plate: `wide` for the site, `tall` for a feed. Screens and words sit in the
// middle column both share, so one edit serves both.
export const FORMATS = {
  wide: { W: 1920, H: 1080, plateTop: -80, screenTop: 36, capBottom: 64, capSize: 62, chipSize: 28, endLift: -160, endShift: 0, hookTop: 30, hookCap: 806 },
  tall: { W: 1080, H: 1350, plateTop: 0, screenTop: 104, capBottom: 150, capSize: 60, chipSize: 30, endLift: 0, endShift: -200, hookTop: 236, hookCap: 112 },
}

// The real recordings of the app (tools/film/capture), measured in the window's points; the files hold two pixels a point.
const take = (name, w) => ({ src: `assets/footage/take-${name}.mp4`, w, h: 880 })
export const SOURCES = { a: take('a', 1040), a2: take('a2', 1300), b: take('b', 1040), b2: take('b2', 1040), c: take('c', 1040), d: take('d', 1040) }

// The boxes a recording is shown in, [width, height] in film pixels.
export const SHAPES = {
  wide: { base: [1200, 640], big: [1440, 700], column: [800, 720], strip: [1200, 560], hook: [1500, 720] },
  tall: { base: [1000, 700], big: [1040, 760], column: [1000, 800], strip: [1000, 480], hook: [1000, 880] },
}

// The hook: the lower part of the real window at work, then a push into the little scene on the message box's edge.
export const HOOK = { source: 'a', in: 16, start: 0, end: 3.1, at: [520, 630], w: 1040, tall: { at: [300, 616], w: 600 }, strip: [300, 745], push: [2.05, 2.95], zoom: 3.3 }

// Screens: a piece of a recording shown large enough to read. `at` is the middle of the piece and `w` its width in the
// window's points (the height follows the box); `tall` replaces them in the feed cut. `moves` re-aim the piece while it
// is up (`at` seconds after it appears). `chips` name the mods at work and `note` says what they do for you.
export const SCREENS = [
  { id: 'agents', source: 'a2', in: 25.5, start: 7.3, end: 10.3, at: [959, 425], w: 662, moves: [{ at: 0.5, dur: 2.3, to: [959, 520] }],
    tall: { at: [925, 470], w: 580, moves: [{ at: 0.5, dur: 2.3, to: [925, 560] }] }, chips: ['savvy-progress', 'effort-router'], note: "each helper's job, model and cost" },
  { id: 'steps', source: 'a', in: 29.6, start: 10.6, end: 14.1, at: [345, 545], w: 650, tall: { at: [300, 560], w: 560 }, chips: ['plan-steps'], note: 'the plan ticks as the work lands' },
  { id: 'gate', source: 'b2', in: 21.05 - (T.slam - 15.3), start: 15.3, end: 20.85, shape: 'big', at: [320, 700], w: 600, moves: [{ at: T.slam - 15.3 - 0.05, dur: 0.35, to: [440, 640], w: 840, ease: 'power3.out' }],
    tall: { at: [260, 704], w: 480, moves: [{ at: T.slam - 15.3 - 0.05, dur: 0.35, to: [370, 620], w: 700, ease: 'power3.out' }] }, chips: ['blast-radius'], note: 'asks before anything you cannot undo' },
  { id: 'undo', source: 'c', in: 160.8, start: 20.95, end: 22.2, at: [775, 522], w: 480, shape: 'strip', chips: ['checkpoint'], note: 'a restore point every turn' },
  { id: 'keys', source: 'b', in: 24.8, start: 22.3, end: 24.2, at: [400, 250], w: 740, tall: { at: [300, 250], w: 560 }, chips: ['secret-guard'], note: 'keys never reach the chat' },
  { id: 'square', source: 'c', in: 42.0, start: 24.6, end: 28.5, at: [770, 540], w: 520, shape: 'column', chips: ['modz', 'test-badge', 'session-budget'], note: 'one panel for all of it' },
  { id: 'done', source: 'a2', in: 77.3, start: 28.9, end: 31.0, at: [310, 470], w: 600, shape: 'strip', tall: { at: [290, 470], w: 560 }, chips: ['test-badge', 'done-ping'], note: 'tests in sight, a sound at the end' },
  { id: 'looks', source: 'd', in: 7.5, rate: 4, start: 31.9, end: 37.6, at: [770, 300], w: 540, shape: 'column', chips: ['skins'], note: 'nine looks and a live sky' },
]

// Words: `*word*` takes the accent. One line each, short enough to read with the sound off.
export const CAPTIONS = [
  { start: 0.3, end: 2.7, text: 'Meet the *village* inside your Claude Code.', hook: true },
  { start: 7.5, end: 10.3, text: 'Every agent has a *job*.' },
  { start: 10.6, end: 14.1, text: 'Watch each one work, *step by step*.' },
  { start: 15.2, end: 18.7, text: 'A *risky* command?' },
  { start: 19.3, end: 20.8, text: '*Stopped* at the gate.' },
  { start: 20.95, end: 21.9, text: '*Undo* anything.' },
  { start: 22.3, end: 24.0, text: 'Secrets *stay home*.' },
  { start: 24.5, end: 28.5, text: 'Tests, budget, limits: *all on the square*.' },
  { start: 28.9, end: 31.0, text: 'A *ping* when the work is done.' },
  { start: 31.8, end: 35.0, text: 'Your sky. *Your colors.*' },
  { start: 35.3, end: 38.1, text: 'Keep the mods you like. *Skip the rest.*' },
  { start: 38.9, end: 42.5, text: 'Claude Code, *with the lights on*.' },
]

export const TITLE = { start: T.hit, end: 7.3, sub: '24 mods for Claude Code' }
export const END = {
  start: T.end + 1.4,
  line: '24 free, open-source mods for Claude Code',
  command: '/plugin marketplace add partalemre/MODZ',
  url: 'github.com/partalemre/MODZ',
  typeAt: T.end + 2.4,
}

export const MODS = ['savvy-progress', 'plan-steps', 'savvy-flow', 'filetree', 'blast-radius', 'secret-guard', 'checkpoint', 'test-badge', 'pr-card',
  'hud-pro', 'session-budget', 'cache-tax', 'effort-router', 'done-ping', 'skins', 'projects', 'handoff', 'replay-theater', 'wrapped', 'reflect-mod',
  'refusal-card', 'terminal-browser', 'transceiver', 'modz']

// The colour of each mod's dot, by what it looks after: work, safety, cost, look.
const GROUP = { work: '#b19cf3', safe: '#f2727f', cost: '#e9b949', look: '#5cc8c2' }
export const DOT = {
  'savvy-progress': GROUP.work, 'plan-steps': GROUP.work, 'savvy-flow': GROUP.work, filetree: GROUP.work, 'effort-router': GROUP.cost,
  'blast-radius': GROUP.safe, 'secret-guard': GROUP.safe, checkpoint: GROUP.safe, 'refusal-card': GROUP.safe, 'test-badge': GROUP.safe, 'pr-card': GROUP.work,
  'hud-pro': GROUP.cost, 'session-budget': GROUP.cost, 'cache-tax': GROUP.cost, 'done-ping': GROUP.look, skins: GROUP.look, projects: GROUP.work,
  handoff: GROUP.work, 'replay-theater': GROUP.look, wrapped: GROUP.look, 'reflect-mod': GROUP.work, 'terminal-browser': GROUP.work, transceiver: GROUP.work, modz: GROUP.look,
}

// Sound: the score from its first bar, then effects on the picture's own moments.
// The three ticks sit on the plan's own ticks in the recordings (take a at 30.4 and 32.7 s, take a2 at 78.5 s).
const fx = (file, at, volume = 0.6) => ({ file: `assets/audio/sfx/${file}.wav`, at, volume })
export const SCORE = { src: 'assets/audio/score.wav', volume: 0.92 }
export const SFX = [
  fx('ui_pop', 0.2, 0.5), fx('whoosh_long', 2.0, 0.7), fx('riser_soft', 2.8, 0.45), fx('sparkle_chime', T.hit, 0.5),
  fx('ui_pop', 2.9, 0.35), fx('ui_pop', 3.25, 0.35), fx('ui_pop', 3.6, 0.35),
  ...SCREENS.map(screen => fx('whoosh_short', screen.start - 0.05, 0.5)), ...SCREENS.map(screen => fx('card_flick', screen.start + 0.05, 0.6)),
  fx('ui_tick', 10.6 + 30.4 - 29.6, 0.5), fx('ui_tick', 10.6 + 32.7 - 29.6, 0.5), fx('ui_tick', 28.9 + 78.5 - 77.3, 0.55), fx('whoosh_medium', T.rush, 0.6), fx('gate_thunk', T.slam - 0.02, 1.0), fx('impact_low', T.slam, 0.55),
  fx('whoosh_medium', T.undo, 0.5), fx('sparkle_chime', T.vault + 1.3, 0.45), fx('ui_pop', T.vault + 1.75, 0.6),
  fx('ui_pop', T.flags, 0.6), fx('ui_pop', T.flags + 0.4, 0.6), fx('ui_pop', T.flags + 0.8, 0.6),
  fx('bell_small', T.bell, 0.7), fx('ping_done_chime', T.bell + 0.25, 0.8), fx('whoosh_long', T.sweep, 0.5), fx('sparkle_chime', T.sweep + 0.4, 0.4),
  fx('whoosh_medium', T.finale - 0.3, 0.45), fx('sparkle_chime', T.sign, 0.55), fx('whoosh_long', T.dive + 0.3, 0.5), fx('ping_done_soft', END.typeAt + 1.9, 0.7),
]
export const BED = { src: 'assets/audio/sfx/bed_nature_loop.wav', from: 3.2, to: 43.2, every: 7.6, volume: 0.22 }
