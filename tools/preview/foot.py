"""Render the message box scene's layers (tests/preview-foot.test.tsx in savvy-progress) to PNG, in the desktop's cells.

Usage: python3 -I foot.py <dump.txt> <out-dir> [--theme dark|light] [--zoom 2]
<dump.txt> holds lines `@@FOOT@@<label>@@<json>` (a scene: its columns and its layers in paint order, each a tree in
cells, all standing on the message box's top edge) and `@@SHEET@@<label>@@<json>` (every creature in every outfit as
boxes on its 30x28 grid, drawn at the three sizes the scene uses). render.py lays a cell out square; the scene's cells
are 8.4 x 17 points, so it has a renderer of its own.
"""
import html
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from render import CHROME, THEME_KEYS, THEMES  # noqa: E402

import subprocess  # noqa: E402
import tempfile  # noqa: E402

CELL_W, CELL_H = 8.4, 17
# The window's ground over the message box, and the box itself, as the desktop shows them under the world look.
GROUND = {"dark": "#24223a", "light": "#efe9dd"}
INVERSE = {"dark": "#141413", "light": "#ffffff"}
STAGE_ROWS = 15
SIZES = (2, 1.5, 1)


def color(value, theme):
    if not value:
        return None
    if value == "inverseText":
        return INVERSE[theme]
    return THEME_KEYS.get(value, THEMES[theme].get(value, value))


def box_css(props, theme):
    css = [f"display:flex;flex-direction:{props.get('flexDirection', 'row')};position:{props.get('position', 'relative')}"]
    for key, unit in (("left", CELL_W), ("right", CELL_W), ("top", CELL_H), ("bottom", CELL_H), ("width", CELL_W), ("height", CELL_H)):
        if isinstance(props.get(key), (int, float)):
            css.append(f"{key}:{props[key] * unit}px")
    if props.get("flexShrink") is not None:
        css.append(f"flex-shrink:{props['flexShrink']}")
    if props.get("paddingX"):
        css.append(f"padding:0 {props['paddingX'] * CELL_W}px")
    if props.get("backgroundColor"):
        css.append(f"background:{color(props['backgroundColor'], theme)}")
    if props.get("borderStyle"):
        css.append(f"border:1px solid {color(props.get('borderColor'), theme) or '#777'};border-radius:8px")
    return ";".join(css)


def text_css(props, theme):
    css = []
    if props.get("color"):
        css.append(f"color:{color(props['color'], theme)}")
    if props.get("dimColor"):
        css.append(f"color:{THEMES[theme]['dim']}")
    if props.get("bold"):
        css.append("font-weight:700")
    return ";".join(css)


def node(element, theme):
    if element is None or element is False:
        return ""
    if isinstance(element, (str, int, float)):
        return html.escape(str(element))
    if isinstance(element, list):
        return "".join(node(one, theme) for one in element)
    props = element.get("props", {})
    inner = node(element.get("children", props.get("children")), theme)
    if element.get("type") == "Text":
        return f'<span style="{text_css(props, theme)}">{inner}</span>'
    return f'<div style="{box_css(props, theme)}">{inner}</div>'


def scene_page(spec, theme):
    wide = spec["cols"] * CELL_W
    # A long card makes its layer taller than the usual stage.
    rows = max(STAGE_ROWS, *(layer["props"].get("height") or 0 for layer in spec["layers"]))
    layers = "".join(f'<div style="position:absolute;left:0;bottom:0;width:{wide}px">{node(layer, theme)}</div>' for layer in spec["layers"])
    size = (int(wide + 40), rows * CELL_H + 70)
    # FOOT_CROP="<from>,<width>,<top>" in points shows only that part of the scene, for a closer look.
    crop = [float(n) for n in os.environ.get("FOOT_CROP", "").split(",") if n]
    shift = ""
    if len(crop) == 3:
        size, shift = (int(crop[1]), int(size[1] - crop[2])), f"margin:-{crop[2]}px 0 0 -{crop[0]}px;"
    return size, (f'<div style="position:relative;{shift}width:{wide + 40}px;height:{rows * CELL_H + 70}px;background:{GROUND[theme]}">'
            f'<div style="position:absolute;left:20px;top:{rows * CELL_H}px;width:{wide}px;height:{rows * CELL_H}px">'
            f'<div style="position:absolute;left:0;bottom:{rows * CELL_H}px;width:{wide}px;height:0">{layers}</div>'
            f'<div style="position:absolute;left:0;top:0;width:{wide - 2}px;height:56px;border:1px solid {THEMES[theme]["line"]};border-radius:12px;background:{THEMES[theme]["surface"]}"></div>'
            '</div></div>')


def crab_html(rects, dot, x, y):
    return "".join(f'<div style="position:absolute;left:{x + rx * dot}px;top:{y + ry * dot}px;width:{w * dot}px;height:{h * dot}px;background:{c}"></div>'
                   for rx, ry, w, h, c, _ in rects)


def sheet_page(spec, theme):
    """Rows of creatures, columns of outfits; each crab at 2, 1.5 and 1 points a pixel, stacked in its cell."""
    pitch_x, pitch_y = 66, 64 + 46 + 34
    out = []
    for k, kind in enumerate(spec["kinds"]):
        for c, costume in enumerate(spec["costumes"]):
            rects = spec["sheet"][k][c]
            x0, y0 = 70 + c * pitch_x, 30 + k * pitch_y
            y = y0
            for dot in SIZES:
                out.append(crab_html(rects, dot, x0, y))
                y += 28 * dot + 4
        out.append(f'<div style="position:absolute;left:4px;top:{40 + k * pitch_y}px;color:{THEMES[theme]["dim"]};font:11px sans-serif">{kind}</div>')
    for c, costume in enumerate(spec["costumes"]):
        out.append(f'<div style="position:absolute;left:{70 + c * pitch_x}px;top:8px;color:{THEMES[theme]["dim"]};font:10px sans-serif">{costume}</div>')
    wide = 80 + len(spec["costumes"]) * pitch_x
    tall = 40 + len(spec["kinds"]) * pitch_y
    return (wide, tall), f'<div style="position:relative;width:{wide}px;height:{tall}px;background:{GROUND[theme]}">{"".join(out)}</div>'


def shoot(drawn, out, theme, zoom):
    (wide, tall), markup = drawn
    page = ("<!doctype html><meta charset=utf-8><style>body{margin:0;background:" + GROUND[theme] + ";color:" + THEMES[theme]["text"]
            + ";font:13px/17px ui-monospace,Menlo,monospace;-webkit-font-smoothing:antialiased}</style>" + markup)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as handle:
        handle.write(page)
    subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", f"--window-size={wide},{tall}",
                    f"--force-device-scale-factor={zoom}", f"--screenshot={out}", f"file://{handle.name}"], capture_output=True, timeout=60, check=False)
    os.unlink(handle.name)


def main():
    args = sys.argv[1:]
    theme = args[args.index("--theme") + 1] if "--theme" in args else "dark"
    zoom = args[args.index("--zoom") + 1] if "--zoom" in args else "2"
    dump, out_dir = Path(args[0]), Path(args[1])
    out_dir.mkdir(parents=True, exist_ok=True)
    for line in dump.read_text().splitlines():
        line = line.strip()
        for tag, draw in (("@@FOOT@@", scene_page), ("@@SHEET@@", sheet_page)):
            if line.startswith(tag):
                label, _, body = line[len(tag):].partition("@@")
                target = out_dir / f"{label}-{theme}.png"
                # "@1.25" at a label's end: the scene laid out for a screen of that scale, shot on one.
                shoot(draw(json.loads(body), theme), str(target), theme, label.partition("@")[2] or zoom)
                print(target)


if __name__ == "__main__":
    main()
