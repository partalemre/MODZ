// Writes index.html, the composition HyperFrames renders, from edit.mjs.
// Run: node build.mjs [wide|tall]   then   npx hyperframes render --output renders/modz-<format>.mp4
import { writeFileSync } from 'node:fs'
import { BED, CAPTIONS, DOT, DURATION, END, FORMATS, HOOK, MODS, PLATE, SCORE, SCREENS, SFX, SHAPES, SOURCES, T, TITLE } from './edit.mjs'

const name = process.argv[2] ?? 'wide'
const F = FORMATS[name]
if (!F) throw new Error(`no such format: ${name}`)
const { W, H } = F
const r = n => Math.round(n * 100) / 100
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const LETTERS = {
  M: ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  Z: ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
}

// Where a piece of a recording sits in its box: `scale` film pixels a point, and the box's own offset of the recording.
function aim(view, box) {
  const scale = box[0] / view.w
  return { scale, left: box[0] / 2 - view.at[0] * scale, top: box[1] / 2 - view.at[1] * scale }
}

// The recording itself, laid out whole inside a `.pan` that the box crops.
function shot(id, item, view, box) {
  const src = SOURCES[item.source]
  const { scale, left, top } = aim(view, box)
  const rate = item.rate ? ` data-playback-rate="${item.rate}"` : ''
  return `<div class="pan" id="pan-${id}" style="left:${r(left)}px;top:${r(top)}px;width:${r(src.w * scale)}px;height:${r(src.h * scale)}px"><video id="v-${id}" class="take" src="${src.src}" data-start="${item.start}" data-duration="${r(item.end - item.start)}" data-media-start="${r(item.in)}" data-track-index="1"${rate} muted playsinline></video></div>`
}

const chip = mod => `<span class="chip"><i style="background:${DOT[mod] ?? '#fff'}"></i>${mod}</span>`
const viewOf = item => ({ at: item.at, w: item.w, moves: item.moves ?? [], ...(name === 'tall' ? item.tall : {}) })
const boxOf = item => SHAPES[name][item.shape ?? 'base']

function screen(item) {
  const box = boxOf(item)
  const top = name === 'wide' && item.shape === 'column' ? 26 : F.screenTop
  return `<div class="screen" id="scr-${item.id}" style="left:${(W - box[0]) / 2}px;top:${top}px;width:${box[0]}px">
        <div class="shot" style="height:${box[1]}px">${shot(item.id, item, viewOf(item), box)}</div>
        <div class="chips">${item.chips.map(chip).join('')}<span class="note">${esc(item.note)}</span></div>
      </div>`
}

// What the timeline needs to move a screen's recording: every re-aim as an offset and a zoom of its `.pan`.
function moved(item) {
  const box = boxOf(item)
  const view = viewOf(item)
  const base = aim(view, box)
  const drift = [{ at: 0, dur: item.end - item.start, to: view.at, w: view.w / 1.035, ease: 'sine.inOut' }]
  return (view.moves.length ? view.moves : drift).map(move => {
    const zoom = view.w / (move.w ?? view.w)
    return { at: move.at, dur: move.dur, ease: move.ease ?? 'sine.inOut', scale: r(zoom),
      x: r(box[0] / 2 - base.left - move.to[0] * base.scale * zoom), y: r(box[1] / 2 - base.top - move.to[1] * base.scale * zoom) }
  })
}

function caption(c, i) {
  let isOpen = false
  const words = c.text.split(' ').map(word => {
    const isAccent = isOpen || word.startsWith('*')
    isOpen = isAccent && !/\*[.,?!:]?$/.test(word)
    return `<span class="w${isAccent ? ' hi' : ''}">${esc(word.replace(/\*/g, ''))}</span>`
  })
  const pos = c.hook ? `top:${F.hookCap}px` : `bottom:${F.capBottom}px`
  return `<div class="cap clip" id="cap-${i}" data-start="${c.start}" data-duration="${r(c.end - c.start)}" data-track-index="3" style="${pos}"><div class="plate" id="plate-${i}">${words.join(' ')}</div></div>`
}

function title() {
  const cell = name === 'wide' ? 26 : 22
  const blocks = []
  'MODZ'.split('').forEach((ch, n) => LETTERS[ch].forEach((row, y) => [...row].forEach((bit, x) => {
    if (bit === 'X') blocks.push(`<i class="tb" style="left:${(n * 7 + x) * cell}px;top:${y * cell}px;width:${cell - 3}px;height:${cell - 3}px"></i>`)
  })))
  const width = 27 * cell - 3
  return `<div class="title clip" id="title" data-start="${r(TITLE.start - 0.1)}" data-duration="${r(TITLE.end - TITLE.start + 0.1)}" data-track-index="4" style="top:${name === 'wide' ? 120 : 190}px">
        <div class="logo" style="width:${width}px;height:${7 * cell}px">${blocks.join('')}</div>
        <div class="sub" id="title-sub">${esc(TITLE.sub)}</div>
      </div>`
}

function endCard() {
  const chars = [...END.command].map(ch => `<span class="k">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('')
  const row = [...MODS, ...MODS].map(chip).join('')
  return `<div class="end clip" id="end" data-start="${END.start}" data-duration="${r(DURATION - END.start)}" data-track-index="4">
        <div class="endline" id="end-line">${esc(END.line)}</div>
        <div class="cmd" id="end-cmd"><span class="chev">›</span>${chars}<span class="caret" id="end-caret"></span></div>
        <div class="url" id="end-url">${esc(END.url)}</div>
        <div class="marquee" id="end-mods"><div class="track" id="end-track">${row}</div></div>
      </div>`
}

const audio = () => {
  const out = [`<audio id="score" src="${SCORE.src}" data-start="0" data-duration="${DURATION}" data-track-index="10" data-volume="${SCORE.volume}"></audio>`]
  SFX.forEach((s, i) => out.push(`<audio id="fx-${i}" src="${s.file}" data-start="${r(Math.max(0, s.at))}" data-track-index="${20 + i}" data-volume="${s.volume}"></audio>`))
  for (let t = BED.from, i = 0; t < BED.to; t += BED.every, i++) {
    out.push(`<audio id="bed-${i}" src="${BED.src}" data-start="${r(t)}" data-duration="${r(Math.min(8, BED.to - t))}" data-track-index="${70 + i}" data-volume="${BED.volume}"></audio>`)
  }
  return out.join('\n      ')
}

const hookBox = SHAPES[name].hook
const hookView = viewOf(HOOK)
const hookAim = aim(hookView, hookBox)
// Screens close together share one dimming of the village instead of flickering it.
const dims = SCREENS.reduce((spans, item) => {
  const last = spans.at(-1)
  if (last && item.start - last[1] < 0.6) last[1] = item.end
  else spans.push([item.start, item.end])
  return spans
}, [])
const DATA = {
  screens: SCREENS.map(item => ({ id: item.id, start: item.start, end: item.end, moves: moved(item) })),
  dims,
  caps: CAPTIONS.map(c => ({ start: c.start, end: c.end })),
  hook: { push: HOOK.push, zoom: HOOK.zoom, end: HOOK.end, lift: name === 'wide' ? -150 : -20,
    origin: [(HOOK.strip[0] * hookAim.scale + hookAim.left) / hookBox[0] * 100, (HOOK.strip[1] * hookAim.scale + hookAim.top) / hookBox[1] * 100] },
  title: TITLE, end: { start: END.start, typeAt: END.typeAt, chars: END.command.length, lift: F.endLift, shift: F.endShift }, T, DURATION,
}

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <title>MODZ: the village inside your Claude Code</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      @font-face { font-family: "Fraunces"; src: url("fonts/Fraunces.ttf"); font-weight: 100 900; }
      @font-face { font-family: "Familjen Grotesk"; src: url("fonts/FamiljenGrotesk.ttf"); font-weight: 400 700; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #0e0d12; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; font-family: "Fraunces", serif; color: #fffaf0; }
      #ground { position: absolute; inset: 0; background: radial-gradient(120% 90% at 50% 40%, #23203a 0%, #14131a 55%, #0e0d12 100%); }
      #stage { position: absolute; left: ${(W - PLATE.width) / 2}px; top: ${F.plateTop}px; width: ${PLATE.width}px; height: ${PLATE.height}px; }
      #plate { position: absolute; inset: 0; width: 100%; height: 100%; }
      #vignette { position: absolute; inset: 0; background: radial-gradient(115% 95% at 50% 48%, rgba(14,13,18,0) 62%, rgba(14,13,18,0.34) 100%); }
      #flash { position: absolute; inset: 0; background: #fff4dc; opacity: 0; }
      #dim { position: absolute; inset: 0; background: rgba(14,13,18,0.36); opacity: 0; }
      #hook { position: absolute; left: ${(W - hookBox[0]) / 2}px; top: ${F.hookTop}px; width: ${hookBox[0]}px; height: ${hookBox[1]}px; border-radius: 22px; overflow: hidden; background: #14131a;
        box-shadow: 0 0 0 1px rgba(255,255,255,0.10), 0 40px 120px rgba(0,0,0,0.55), 0 0 140px rgba(108,92,220,0.25); }
      .take { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
      .screen { position: absolute; }
      .shot { position: relative; width: 100%; overflow: hidden; border-radius: 20px; background: #14131a;
        box-shadow: 0 0 0 1.5px rgba(255,255,255,0.18), 0 30px 80px rgba(12,10,30,0.55); }
      .pan { position: absolute; }
      .chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; justify-content: center; }
      .chip { display: inline-flex; align-items: center; gap: 9px; padding: 8px 16px 9px 13px; border-radius: 999px; background: rgba(18,16,26,0.86);
        font: 600 ${F.chipSize}px/1 "Familjen Grotesk", sans-serif; letter-spacing: 0.01em; color: #f1ece3; white-space: nowrap; box-shadow: 0 6px 18px rgba(12,10,30,0.35); }
      .note { display: inline-flex; align-items: center; padding: 8px 18px 9px; border-radius: 999px; background: #fffaf0; color: #1b1924;
        font: 600 ${F.chipSize}px/1 "Familjen Grotesk", sans-serif; letter-spacing: 0.005em; white-space: nowrap; box-shadow: 0 6px 18px rgba(12,10,30,0.35); }
      .chip i { display: block; width: 13px; height: 13px; border-radius: 3px; }
      .cap { position: absolute; left: 0; right: 0; display: flex; justify-content: center; }
      .plate { display: block; padding: 14px 38px 20px; border-radius: 26px; background: rgba(18,16,26,0.84); font-weight: 560; font-size: ${F.capSize}px; line-height: 1.12;
        letter-spacing: -0.012em; font-variation-settings: "opsz" 96, "SOFT" 60; box-shadow: 0 14px 44px rgba(12,10,30,0.42); white-space: nowrap; }
      .w { display: inline-block; }
      .w.hi { color: #ffd27a; }
      .title { position: absolute; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 26px; }
      .logo { position: relative; filter: drop-shadow(0 10px 30px rgba(20,12,40,0.45)); }
      .tb { position: absolute; display: block; background: #fffaf0; border-radius: 3px; }
      .sub { display: block; padding: 10px 26px 13px; border-radius: 999px; background: rgba(18,16,26,0.84); font: 600 34px/1 "Familjen Grotesk", sans-serif; letter-spacing: 0.01em; }
      .end { position: absolute; left: 0; right: 0; bottom: 0; height: ${name === 'wide' ? 400 : 520}px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
        gap: 20px; padding-bottom: ${name === 'wide' ? 44 : 90}px; background: linear-gradient(180deg, rgba(14,13,18,0) 0%, rgba(14,13,18,0.8) 46%, rgba(14,13,18,0.96) 72%, rgba(14,13,18,0.97) 100%); }
      .endline { display: block; font-weight: 560; font-size: ${name === 'wide' ? 54 : 46}px; letter-spacing: -0.012em; font-variation-settings: "opsz" 96, "SOFT" 60; }
      .cmd { display: flex; align-items: center; height: 74px; padding: 0 30px; border-radius: 16px; background: #1c1a24; box-shadow: 0 0 0 1.5px rgba(255,255,255,0.16);
        font: 500 ${name === 'wide' ? 34 : 29}px/1 ui-monospace, monospace; color: #ece8e1; }
      .chev { display: inline-block; margin-right: 16px; color: #ffd27a; }
      .k { display: inline-block; }
      .caret { display: inline-block; width: 16px; height: 38px; margin-left: 4px; background: #ffd27a; border-radius: 2px; }
      .url { display: block; font: 600 30px/1 "Familjen Grotesk", sans-serif; color: #bfb9c4; letter-spacing: 0.01em; }
      .marquee { position: relative; width: ${Math.min(W, 1500)}px; height: 44px; overflow: hidden; margin-top: 6px;
        -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%); }
      .track { position: absolute; left: 0; top: 0; display: flex; gap: 10px; width: 8000px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DURATION}" data-width="${W}" data-height="${H}">
      <div id="ground"></div>
      <div id="stage"><video id="plate" src="${PLATE.src}" data-start="${PLATE.start}" data-duration="${r(DURATION - PLATE.start)}" data-media-start="0" data-track-index="0" muted playsinline></video></div>
      <div id="vignette"></div>
      <div id="dim"></div>
      <div id="hook">${shot('hook', HOOK, hookView, hookBox)}</div>
      <div id="flash"></div>
      ${SCREENS.map(screen).join('\n      ')}
      ${title()}
      ${CAPTIONS.map(caption).join('\n      ')}
      ${endCard()}
      ${audio()}
    </div>
    <script>
      const D = ${JSON.stringify(DATA)};
      const tl = gsap.timeline({ paused: true });

      // The hook: the real window, then a push into the scene on the message box's edge, through a warm flash, into the village.
      tl.fromTo("#hook", { scale: 0.94 }, { scale: 1, duration: 0.9, ease: "power3.out" }, 0);
      tl.to("#hook", { scale: D.hook.zoom, y: D.hook.lift, duration: D.hook.push[1] - D.hook.push[0], ease: "power2.in", transformOrigin: D.hook.origin[0] + "% " + D.hook.origin[1] + "%" }, D.hook.push[0]);
      tl.to("#hook", { opacity: 0, duration: 0.3, ease: "power1.in" }, D.hook.push[1] - 0.3);
      tl.fromTo("#flash", { opacity: 0 }, { opacity: 0.85, duration: 0.22, ease: "power2.in" }, D.hook.push[1] - 0.28);
      tl.to("#flash", { opacity: 0, duration: 0.6, ease: "power2.out" }, D.hook.push[1] - 0.04);
      tl.fromTo("#stage", { scale: 1.12 }, { scale: 1, duration: 1.3, ease: "power3.out", transformOrigin: "50% 62%" }, D.hook.push[1] - 0.2);
      tl.fromTo("#vignette", { opacity: 0 }, { opacity: 1, duration: 0.4 }, D.hook.push[1] - 0.2);

      // The village's name at the first downbeat: blocks land, then leave.
      tl.fromTo(".tb", { scale: 0, opacity: 0, y: -40 }, { scale: 1, opacity: 1, y: 0, duration: 0.42, ease: "back.out(2.2)", stagger: { each: 0.006, from: "center" } }, D.title.start - 0.1);
      tl.fromTo("#title-sub", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, D.title.start + 0.55);
      tl.to(".tb", { scale: 0, opacity: 0, duration: 0.28, ease: "power2.in", stagger: { each: 0.003, from: "edges" } }, D.title.end - 0.5);
      tl.to("#title-sub", { opacity: 0, y: -12, duration: 0.25, ease: "power2.in" }, D.title.end - 0.45);
      tl.fromTo("#stage", { scale: 1.045 }, { scale: 1, duration: 0.9, ease: "power3.out", transformOrigin: "50% 60%", immediateRender: false }, D.title.start);

      // Screens of the real app over the village: the village dims a little, the recording lands, is re-aimed, and leaves.
      D.dims.forEach(([from, to]) => {
        tl.to("#dim", { opacity: 1, duration: 0.35, ease: "power2.out" }, from - 0.05);
        tl.to("#dim", { opacity: 0, duration: 0.35, ease: "power2.in" }, to - 0.3);
      });
      D.screens.forEach((c) => {
        const el = "#scr-" + c.id;
        tl.fromTo(el, { opacity: 0, scale: 0.86, y: 46 }, { opacity: 1, scale: 1, y: 0, duration: 0.46, ease: "back.out(1.4)" }, c.start);
        c.moves.forEach((m) => tl.to("#pan-" + c.id, { x: m.x, y: m.y, scale: m.scale, duration: m.dur, ease: m.ease, transformOrigin: "0 0" }, c.start + m.at));
        tl.fromTo(el + " .chips > *", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", stagger: 0.07 }, c.start + 0.22);
        tl.to(el, { opacity: 0, scale: 0.96, y: -24, duration: 0.28, ease: "power2.in" }, c.end - 0.28);
      });

      // Words.
      D.caps.forEach((c, i) => {
        const plate = "#plate-" + i;
        tl.fromTo(plate, { opacity: 0, scale: 0.9, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: 0.36, ease: "back.out(1.6)" }, c.start);
        tl.fromTo(plate + " .w", { opacity: 0, yPercent: 55 }, { opacity: 1, yPercent: 0, duration: 0.4, ease: "power3.out", stagger: 0.05 }, c.start + 0.06);
        tl.to(plate, { opacity: 0, y: -14, duration: 0.26, ease: "power2.in" }, c.end - 0.26);
      });

      // The gate drops: the picture takes the hit.
      tl.fromTo("#stage", { y: 0 }, { y: 16, duration: 0.07, ease: "power4.out", immediateRender: false }, D.T.slam);
      tl.to("#stage", { y: 0, duration: 0.5, ease: "elastic.out(1.1, 0.35)" }, D.T.slam + 0.07);

      // The end: one line, the command typed out, where to find it, every mod's name passing by.
      // The last shot slides up so the villagers stand above the closing words instead of behind them.
      // In the feed cut it slides sideways instead: the village's name stands right of the middle and was cut off.
      if (D.end.lift || D.end.shift) tl.to("#stage", { x: D.end.shift, y: D.end.lift, duration: 2.4, ease: "power2.inOut" }, D.T.dive);
      tl.fromTo("#end", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out" }, D.end.start);
      tl.fromTo("#end-line", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, D.end.start + 0.15);
      tl.fromTo("#end-cmd", { opacity: 0, y: 20, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" }, D.end.start + 0.5);
      tl.fromTo("#end-cmd .k", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.042 }, D.end.typeAt);
      tl.fromTo("#end-caret", { opacity: 1 }, { opacity: 0, duration: 0.01, repeat: 9, yoyo: true, repeatDelay: 0.3 }, D.end.typeAt + D.end.chars * 0.042 + 0.2);
      tl.fromTo("#end-url", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, D.end.typeAt + D.end.chars * 0.042 + 0.1);
      tl.fromTo("#end-mods", { opacity: 0 }, { opacity: 1, duration: 0.6 }, D.end.start + 0.9);
      tl.fromTo("#end-track", { x: 0 }, { x: -1500, duration: D.DURATION - D.end.start - 0.9, ease: "none" }, D.end.start + 0.9);

      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`
writeFileSync(new URL('./index.html', import.meta.url), html)
console.log(`index.html written for ${name}: ${W}x${H}, ${DURATION}s, ${SCREENS.length} screens, ${CAPTIONS.length} lines, ${SFX.length} effects`)
