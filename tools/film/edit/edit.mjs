// The film's edit as data: what is on screen and heard, second by second. build.mjs turns it into index.html.
// Times are film seconds; the beats come from ../timeline.json, which the village's own direction reads too.
import { readFileSync } from 'node:fs'

const TL = JSON.parse(readFileSync(new URL('../timeline.json', import.meta.url), 'utf8'))
export const T = TL.beats
export const DURATION = TL.duration
export const PLATE = { src: 'assets/plates/plate-v1.mp4', start: TL.plate_start, width: 1920, height: 1350 }

// Two frames cut from the same taller plate: `wide` for the site, `tall` for a feed. Cards and words sit in the
// middle column both share, so one edit serves both.
export const FORMATS = {
  wide: { W: 1920, H: 1080, plateTop: -80, cardTop: 54, cardW: 980, capBottom: 64, capSize: 62, chipSize: 28, endLift: -160, hook: { w: 1150, top: 28 }, hookCap: 964 },
  tall: { W: 1080, H: 1350, plateTop: 0, cardTop: 96, cardW: 960, capBottom: 150, capSize: 60, chipSize: 30, endLift: 0, hook: { w: 1010, top: 250 }, hookCap: 120 },
}

// The real recordings of the app (tools/film/capture): a window of 1160 x 900 points at 2x.
const TAKE = { w: 2320, h: 1800 }
export const SOURCES = {
  work: { src: 'assets/footage/work.mp4', ...TAKE },
  gate: { src: 'assets/footage/gate.mp4', ...TAKE },
  keys: { src: 'assets/footage/keys.mp4', ...TAKE },
  night: { src: 'assets/footage/night.mp4', ...TAKE },
}

// The hook: the whole window, then a push into the little scene on the message box's edge.
export const HOOK = { source: 'work', in: 0, start: 0, end: 3.1, strip: { x: 1160, y: 1470 }, push: [2.05, 2.95], zoom: 3.3 }

// Cards: a piece of a recording shown over the village. `crop` is in the recording's own pixels; `zoom` pushes in
// toward `at` (0..1 of the crop) while the card is up. `chips` name the mods at work.
export const CARDS = [
  { id: 'plan', source: 'work', in: 4, start: 7.3, end: 10.3, crop: [100, 760, 2120, 760], chips: ['plan-steps', 'savvy-progress'], tilt: -1.2, zoom: 1.08, at: [0.3, 0.6] },
  { id: 'crew', source: 'work', in: 14, start: 10.6, end: 14.1, crop: [100, 420, 2120, 640], chips: ['savvy-flow', 'effort-router', 'filetree'], tilt: 1.0, zoom: 1.1, at: [0.25, 0.5] },
  { id: 'risk', source: 'gate', in: 1, start: 15.3, end: 18.9, crop: [100, 560, 2120, 300], chips: [], tilt: -0.8, zoom: 1.04, at: [0.3, 0.5] },
  { id: 'hold', source: 'gate', in: 6, start: 19.26, end: 21.7, crop: [100, 520, 2120, 760], chips: ['blast-radius', 'checkpoint'], tilt: 0.8, zoom: 1.06, at: [0.4, 0.4] },
  { id: 'keys', source: 'keys', in: 2, start: 22.3, end: 24.0, crop: [1300, 1580, 1020, 160], chips: ['secret-guard'], tilt: -1.0, zoom: 1.0, at: [0.5, 0.5], width: 0.7 },
  { id: 'tests', source: 'keys', in: 8, start: 24.6, end: 28.5, crop: [100, 560, 2120, 420], chips: ['test-badge', 'session-budget', 'hud-pro', 'cache-tax'], tilt: 0.9, zoom: 1.05, at: [0.2, 0.3] },
  { id: 'sky', source: 'night', in: 0, start: 31.9, end: 37.6, crop: [0, 0, 2320, 1800], chips: ['skins', 'wrapped', 'projects'], tilt: -1.0, zoom: 1.07, at: [0.5, 0.7], width: 0.62 },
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
const fx = (file, at, volume = 0.6) => ({ file: `assets/audio/sfx/${file}.wav`, at, volume })
export const SCORE = { src: 'assets/audio/score.wav', volume: 0.92 }
export const SFX = [
  fx('ui_pop', 0.2, 0.5), fx('whoosh_long', 2.0, 0.7), fx('riser_soft', 2.8, 0.45), fx('sparkle_chime', T.hit, 0.5),
  fx('ui_pop', 2.9, 0.35), fx('ui_pop', 3.25, 0.35), fx('ui_pop', 3.6, 0.35),
  ...CARDS.map(card => fx('whoosh_short', card.start - 0.05, 0.5)), ...CARDS.map(card => fx('card_flick', card.start + 0.05, 0.6)),
  fx('ui_tick', 8.4, 0.5), fx('ui_tick', 9.3, 0.5), fx('whoosh_medium', T.rush, 0.6), fx('gate_thunk', T.slam - 0.02, 1.0), fx('impact_low', T.slam, 0.55),
  fx('whoosh_medium', T.undo, 0.5), fx('sparkle_chime', T.vault + 1.3, 0.45), fx('ui_pop', T.vault + 1.75, 0.6),
  fx('ui_pop', T.flags, 0.6), fx('ui_pop', T.flags + 0.4, 0.6), fx('ui_pop', T.flags + 0.8, 0.6),
  fx('bell_small', T.bell, 0.7), fx('ping_done_chime', T.bell + 0.25, 0.8), fx('whoosh_long', T.sweep, 0.5), fx('sparkle_chime', T.sweep + 0.4, 0.4),
  fx('whoosh_medium', T.finale - 0.3, 0.45), fx('sparkle_chime', T.sign, 0.55), fx('whoosh_long', T.dive + 0.3, 0.5), fx('ping_done_soft', END.typeAt + 1.9, 0.7),
]
export const BED = { src: 'assets/audio/sfx/bed_nature_loop.wav', from: 3.2, to: 43.2, every: 7.6, volume: 0.22 }
