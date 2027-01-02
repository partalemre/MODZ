// Built by `bin/modz build` from the files beside it. Never edited by hand.
import { atom, read as read$1, update, memberOf } from 'claude-code';

let cached;
let writes = 0;
async function cachedActive(load) {
  if (cached !== undefined)
    return cached.active;
  const at = writes;
  const active = await load();
  if (at === writes)
    cached = { active };
  return active;
}
function forgetActive($) {
  writes += 1;
  cached = undefined;
  $.ui.invalidate("ui.render");
}
async function forget($, e, next) {
  const done = await next(e);
  forgetActive($);
  return done;
}
function onActiveCache(on) {
  on("state.set", { plugin: "skins", key: "prefs" }, forget);
  on("state.set", { plugin: "skins", key: "custom" }, forget);
  on("state.set", { plugin: "skins", key: "isLight" }, forget);
}

const channels = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16)
];
const toHex = (rgb) => `#${rgb.map((value) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, "0")).join("")}`;
const deepen = (hex, amount) => toHex(channels(hex).map((value) => value * (1 - amount)));
const between = (hex, other, amount) => {
  const to = channels(other);
  return toHex(channels(hex).map((value, i) => value + ((to[i] ?? value) - value) * amount));
};
function toLight(palette) {
  const deep = (hex) => deepen(hex, 0.45);
  return {
    read: deep(palette.read),
    write: deep(palette.write),
    run: deep(palette.run),
    search: deep(palette.search),
    web: deep(palette.web),
    mcp: deep(palette.mcp),
    other: deep(palette.other),
    user: deep(palette.user),
    fg: "#1f1f1f",
    muted: "#6b6b6b",
    surface: "#ffffff",
    zebra: "#f2f2f2",
    ok: deepen(palette.ok, 0.5),
    err: deepen(palette.err, 0.25),
    warn: deepen(palette.warn, 0.5)
  };
}
const forTheme = (skin, isLight) => isLight ? { ...skin, palette: skin.light ?? toLight(skin.palette) } : skin;
const named = (value) => {
  const name = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (name.includes("light")) {
    return true;
  }
  return name.includes("dark") ? false : undefined;
};
const terminalLight = (colorfgbg) => {
  const bg = Number(colorfgbg?.split(";").at(-1));
  return colorfgbg === undefined || Number.isNaN(bg) ? undefined : bg === 7 || bg === 15;
};
const resolveLight = (hints) => named(hints.override) ?? named(hints.theme) ?? terminalLight(hints.colorfgbg) ?? (hints.systemDark === undefined ? false : !hints.systemDark);
function macDark(probe) {
  if (probe.exitCode === 0) {
    return probe.stdout.trim() === "Dark";
  }
  return /does not exist|Could not find key/.test(probe.stderr) ? false : undefined;
}
const gnomeDark = (probe) => probe.exitCode === 0 ? probe.stdout.includes("dark") : undefined;

var THEME_GRAPH = {
  border: "alpha-2",
  "alpha-2": "@neutral-900/10",
  "neutral-900": ["gray-900", "gray-0"],
  "border-accent": "@role-accent-450/22.2",
  "border-danger": "@role-danger-450/22.2",
  "border-success": ["@role-success-450/25.6", "@role-success-450/22.2"],
  "border-warning": ["@role-warning-200/28.9", "@role-warning-200/15.2"],
  "border-pro": "@role-pro-450/22.2",
  "border-git-added": "color-mix(in srgb, {text-git-added} 40%, transparent)",
  "border-git-removed": "color-mix(in srgb, {text-git-removed} 40%, transparent)",
  "border-git-modified": "color-mix(in srgb, {text-git-modified} 40%, transparent)",
  "border-git-merged": "color-mix(in srgb, {text-git-merged} 40%, transparent)",
  "border-git-closed": "color-mix(in srgb, {text-git-closed} 40%, transparent)",
  "border-git-conflicting": "color-mix(in srgb, {text-git-conflicting} 40%, transparent)",
  "border-git-draft": "color-mix(in srgb, {text-git-draft} 40%, transparent)",
  "border-strong": "alpha-3",
  "alpha-3": "@neutral-900/20",
  "border-stronger": "@neutral-900/40",
  "shadow-sm": "0 1px 2px 0 {@gray-900/6}, 0 2px 8px 0 {shadow-color}",
  "shadow-color": ["@gray-900/8", "'rgba(0, 0, 0, 0.24)"],
  "shadow-md": "0 2px 4px 0 {@gray-900/7}, 0 6px 16px 0 {shadow-color}",
  "shadow-lg": "0 4px 8px 0 {@gray-900/8}, 0 12px 28px -2px {shadow-color}",
  "shadow-drop-ring": "inset 0 0 0 2px {fill-accent}",
  "fill-accent": "role-accent-fill",
  "shadow-drop-ring-danger": "inset 0 0 0 2px {fill-danger}",
  "fill-danger": "role-danger-fill",
  "shadow-drop-glow": "inset 0 0 24px -2px {@fill-accent/20}",
  "shadow-drop-glow-danger": "inset 0 0 24px -2px {@fill-danger/20}",
  "ring-color": "border",
  "focus-shadow": ["inset 0 0 0 1px {page-bg}, 0 0 0 1px {fill-accent}, 0 0 6px 1px {bg-accent}", "inset 0 0 0 1px {page-bg}, 0 0 0 1px {fill-accent}, 0 0 6px 1px {@role-accent-600/60}"],
  "page-bg": "surface-0",
  "surface-0": ["gray-20", "gray-900"],
  "bg-accent": "@role-accent-450/12",
  "focus-shadow-danger": ["inset 0 0 0 1px {page-bg}, 0 0 0 1px {fill-danger}, 0 0 6px 1px {bg-danger}", "inset 0 0 0 1px {page-bg}, 0 0 0 1px {fill-danger}, 0 0 6px 1px {@role-danger-600/60}"],
  "bg-danger": ["@role-danger-450/12", "@role-danger-450/20"],
  "pictogram-highlight-default": ["gray-80", "gray-650"],
  "neutral-0": ["gray-0", "gray-900"],
  "neutral-10": ["gray-10", "gray-890"],
  "neutral-20": ["gray-20", "gray-880"],
  "neutral-30": ["gray-30", "gray-870"],
  "neutral-40": ["gray-40", "gray-860"],
  "neutral-50": ["gray-50", "gray-850"],
  "neutral-60": ["gray-60", "gray-840"],
  "neutral-70": ["gray-70", "gray-830"],
  "neutral-80": ["gray-80", "gray-820"],
  "neutral-90": ["gray-90", "gray-810"],
  "neutral-100": ["gray-100", "gray-800"],
  "neutral-150": ["gray-150", "gray-750"],
  "neutral-200": ["gray-200", "gray-700"],
  "neutral-250": ["gray-250", "gray-650"],
  "neutral-300": ["gray-300", "gray-600"],
  "neutral-350": ["gray-350", "gray-550"],
  "neutral-400": ["gray-400", "gray-500"],
  "neutral-450": "gray-450",
  "neutral-500": ["gray-500", "gray-400"],
  "neutral-550": ["gray-550", "gray-350"],
  "neutral-600": ["gray-600", "gray-300"],
  "neutral-650": ["gray-650", "gray-250"],
  "neutral-700": ["gray-700", "gray-200"],
  "neutral-750": ["gray-750", "gray-150"],
  "neutral-800": ["gray-800", "gray-100"],
  "neutral-810": ["gray-810", "gray-90"],
  "neutral-820": ["gray-820", "gray-80"],
  "neutral-830": ["gray-830", "gray-70"],
  "neutral-840": ["gray-840", "gray-60"],
  "neutral-850": ["gray-850", "gray-50"],
  "neutral-860": ["gray-860", "gray-40"],
  "neutral-870": ["gray-870", "gray-30"],
  "neutral-880": ["gray-880", "gray-20"],
  "neutral-890": ["gray-890", "gray-10"],
  "alpha-0": "@neutral-900/0",
  "alpha-1": "@neutral-900/5",
  "alpha-4": "@neutral-900/35",
  "alpha-5": "@neutral-900/50",
  "alpha-6": "@neutral-900/60",
  "alpha-7": "@neutral-900/70",
  "alpha-8": "@neutral-900/85",
  "alpha-9": "@neutral-900/95",
  "surface-1": ["gray-10", "gray-850"],
  "surface-2": ["gray-0", "gray-830"],
  "surface-3": ["gray-0", "gray-800"],
  "surface-popover": ["gray-0", "gray-800"],
  "surface-panel": "surface-2",
  "fill-accent-hover": "role-accent-fill-hover",
  "fill-danger-hover": "role-danger-fill-hover",
  "fill-success": "role-success-fill",
  "fill-success-hover": "role-success-fill-hover",
  "fill-warning": "role-warning-fill",
  "fill-warning-hover": "role-warning-fill-hover",
  "fill-pro": "role-pro-fill",
  "fill-pro-hover": "role-pro-fill-hover",
  "fill-git-removed": "text-git-removed",
  "fill-primary": "neutral-900",
  "fill-primary-hover": ["neutral-750", "gray-100"],
  "fill-secondary": ["alpha-1", "alpha-2"],
  "fill-secondary-hover": ["@neutral-900/7.4", "@neutral-900/14"],
  "fill-secondary-ring": ["border", "'transparent"],
  "fill-secondary-pressed-ring": "border",
  "fill-field": "alpha-1",
  "fill-field-ring": "alpha-0",
  "fill-ghost-hover": ["alpha-1", "@neutral-900/7.5"],
  "fill-ghost-selected": ["alpha-2", "@neutral-900/15"],
  "fill-disabled": "alpha-1",
  "fill-control": "alpha-2",
  "fill-control-hover": "alpha-3",
  "bg-accent-muted": "@fill-accent/10",
  "bg-success": ["@role-success-450/14", "@role-success-450/12"],
  "bg-warning": ["@role-warning-200/12", "@role-warning-200/8"],
  "bg-pro": "@role-pro-450/12",
  "bg-tint-red-opaque": "^surface-1/220,60,61/12",
  "bg-tint-orange-opaque": ["^surface-1/210,95,37/14", "^surface-1/210,95,37/12"],
  "bg-tint-yellow-opaque": ["^surface-1/251,179,21/12", "^surface-1/251,179,21/8"],
  "bg-tint-green-opaque": ["^surface-1/16,161,34/14", "^surface-1/16,161,34/12"],
  "bg-tint-aqua-opaque": ["^surface-1/1,156,127/14", "^surface-1/1,156,127/12"],
  "bg-tint-blue-opaque": "^surface-1/37,125,224/12",
  "bg-tint-violet-opaque": "^surface-1/120,94,232/12",
  "bg-tint-magenta-opaque": "^surface-1/206,68,125/12",
  "bg-git-added": "color-mix(in srgb, {text-git-added} 20%, transparent)",
  "bg-git-removed": "color-mix(in srgb, {text-git-removed} 20%, transparent)",
  "bg-git-modified": "color-mix(in srgb, {text-git-modified} 20%, transparent)",
  "bg-git-merged": "color-mix(in srgb, {text-git-merged} 20%, transparent)",
  "bg-git-closed": "color-mix(in srgb, {text-git-closed} 20%, transparent)",
  "bg-git-conflicting": "color-mix(in srgb, {text-git-conflicting} 20%, transparent)",
  "bg-git-draft": "color-mix(in srgb, {text-git-draft} 20%, transparent)",
  "bg-highlight": "color-mix(in srgb, {fill-warning} 33%, transparent)",
  "bg-editor-canvas": "neutral-60",
  "bg-editor-highlight-yellow": "bg-highlight",
  "bg-editor-highlight-gray": "color-mix(in srgb, {gray-300} 33%, transparent)",
  "bg-editor-selection": ["@role-accent-450/35", "@role-accent-450/50"],
  "bg-editor-collaborator-6": "color-mix(in srgb, {editor-collaborator-6} 22%, transparent)",
  "editor-collaborator-6": "gray-500",
  "bg-editor-comment": "color-mix(in srgb, {fill-warning} 20%, transparent)",
  "bg-editor-comment-active": "color-mix(in srgb, {fill-warning} 45%, transparent)",
  "bg-neutral": "alpha-1",
  "bg-neutral-hover": "alpha-2",
  "bg-user-message": "bg-neutral",
  "text-accent": ["role-accent-600", "role-accent-300"],
  "text-danger": ["role-danger-600", "role-danger-250"],
  "text-success": ["role-success-600", "role-success-250"],
  "text-warning": ["role-warning-600", "role-warning-300"],
  "text-pro": ["role-pro-600", "role-pro-300"],
  "text-primary": ["neutral-900", "gray-50"],
  "text-secondary": ["neutral-600", "gray-200"],
  "text-muted": ["neutral-400", "gray-400"],
  "text-disabled": "alpha-4",
  "on-primary": "neutral-0",
  "on-accent": "role-accent-on",
  "on-danger": "role-danger-on",
  "on-success": "role-success-on",
  "on-warning": "role-warning-on",
  "on-pro": "role-pro-on",
  "solid-primary": ["gray-900", "gray-50"],
  "solid-secondary": ["gray-600", "gray-200"],
  "solid-muted": "gray-400",
  "chart-diverging-4": ["gray-50", "gray-700"],
  "chart-muted": ["gray-200", "gray-550"],
  "chart-reference": ["gray-400", "gray-350"],
  "chart-reference-tint": ["@gray-400/15", "@gray-350/15"],
  "chart-grid": "alpha-2",
  "chart-axis": ["gray-200", "gray-700"],
  "chart-baseline": ["gray-200", "gray-700"]
};
var THEME_PAIRS = [
  ["border", "surface-0", "UI"],
  ["border", "surface-1", "UI"],
  ["border", "surface-2", "UI"],
  ["border", "surface-3", "UI"],
  ["border-accent", "bg-accent", "UI"],
  ["border-danger", "bg-danger", "UI"],
  ["border-success", "bg-success", "UI"],
  ["border-warning", "bg-warning", "UI"],
  ["border-pro", "bg-pro", "UI"],
  ["border-strong", "surface-0", "UI"],
  ["border-strong", "surface-1", "UI"],
  ["border-strong", "surface-2", "UI"],
  ["border-strong", "surface-3", "UI"],
  ["border-stronger", "surface-0", "UI"],
  ["border-stronger", "surface-1", "UI"],
  ["border-stronger", "surface-2", "UI"],
  ["border-stronger", "surface-3", "UI"],
  ["ring-color", "surface-0", "UI"],
  ["ring-color", "surface-1", "UI"],
  ["ring-color", "surface-2", "UI"],
  ["ring-color", "surface-3", "UI"],
  ["fill-accent", "surface-0", "UI"],
  ["fill-accent", "surface-1", "UI"],
  ["fill-accent", "surface-2", "UI"],
  ["fill-accent", "surface-3", "UI"],
  ["fill-danger", "surface-0", "UI"],
  ["fill-danger", "surface-1", "UI"],
  ["fill-danger", "surface-2", "UI"],
  ["fill-danger", "surface-3", "UI"],
  ["fill-success", "surface-0", "UI"],
  ["fill-success", "surface-1", "UI"],
  ["fill-success", "surface-2", "UI"],
  ["fill-success", "surface-3", "UI"],
  ["fill-warning", "surface-0", "UI"],
  ["fill-warning", "surface-1", "UI"],
  ["fill-warning", "surface-2", "UI"],
  ["fill-warning", "surface-3", "UI"],
  ["fill-pro", "surface-0", "UI"],
  ["fill-pro", "surface-1", "UI"],
  ["fill-pro", "surface-2", "UI"],
  ["fill-pro", "surface-3", "UI"],
  ["fill-primary", "surface-0", "UI"],
  ["fill-primary", "surface-1", "UI"],
  ["fill-primary", "surface-2", "UI"],
  ["fill-primary", "surface-3", "UI"],
  ["fill-secondary-ring", "surface-0", "UI"],
  ["fill-secondary-ring", "surface-1", "UI"],
  ["fill-secondary-ring", "surface-2", "UI"],
  ["fill-secondary-ring", "surface-3", "UI"],
  ["fill-secondary-pressed-ring", "surface-0", "UI"],
  ["fill-secondary-pressed-ring", "surface-1", "UI"],
  ["fill-secondary-pressed-ring", "surface-2", "UI"],
  ["fill-secondary-pressed-ring", "surface-3", "UI"],
  ["fill-field-ring", "surface-0", "UI"],
  ["fill-field-ring", "surface-1", "UI"],
  ["fill-field-ring", "surface-2", "UI"],
  ["fill-field-ring", "surface-3", "UI"],
  ["text-accent", "surface-0", "AA"],
  ["text-accent", "surface-1", "AA"],
  ["text-accent", "surface-2", "AA"],
  ["text-accent", "surface-3", "AA"],
  ["text-accent", "bg-accent", "AA"],
  ["text-accent", "bg-tint-blue=rgba(37, 125, 224, 0.12)", "AA"],
  ["text-accent", "tooltip-bg", "AA", 0, 1],
  ["text-danger", "surface-0", "AA"],
  ["text-danger", "surface-1", "AA"],
  ["text-danger", "surface-2", "AA"],
  ["text-danger", "surface-3", "AA"],
  ["text-danger", "bg-danger", "AA"],
  ["text-danger", "bg-tint-red=rgba(220, 60, 61, 0.12)", "AA"],
  ["text-danger", "bg-tint-blue=rgba(37, 125, 224, 0.12)", "AA"],
  ["text-success", "surface-0", "AA"],
  ["text-success", "surface-1", "AA"],
  ["text-success", "surface-2", "AA"],
  ["text-success", "surface-3", "AA"],
  ["text-success", "bg-success", "AA"],
  ["text-warning", "surface-0", "AA"],
  ["text-warning", "surface-1", "AA"],
  ["text-warning", "surface-2", "AA"],
  ["text-warning", "surface-3", "AA"],
  ["text-warning", "bg-warning", "AA"],
  ["text-warning", "bg-tint-yellow=rgba(251, 179, 21, 0.12)|rgba(251, 179, 21, 0.08)", "AA"],
  ["text-pro", "surface-0", "AA"],
  ["text-pro", "surface-1", "AA"],
  ["text-pro", "surface-2", "AA"],
  ["text-pro", "surface-3", "AA"],
  ["text-pro", "bg-pro", "AA"],
  ["text-pro", "bg-tint-violet=rgba(120, 94, 232, 0.12)", "AA"],
  ["text-tint-red=#a42528|#f17778", "bg-tint-red=rgba(220, 60, 61, 0.12)", "AA"],
  ["text-tint-orange=#90370f|#f18a59", "bg-tint-orange=rgba(210, 95, 37, 0.14)|rgba(210, 95, 37, 0.12)", "AA"],
  ["text-tint-yellow=#895902|#e49c06", "bg-tint-yellow=rgba(251, 179, 21, 0.12)|rgba(251, 179, 21, 0.08)", "AA"],
  ["text-tint-green=#006c10|#53c556", "bg-tint-green=rgba(16, 161, 34, 0.14)|rgba(16, 161, 34, 0.12)", "AA"],
  ["text-tint-aqua=#006458|#2bc6a5", "bg-tint-aqua=rgba(1, 156, 127, 0.14)|rgba(1, 156, 127, 0.12)", "AA"],
  ["text-tint-blue=#1757ac|#6aabf1", "bg-tint-blue=rgba(37, 125, 224, 0.12)", "AA"],
  ["text-tint-violet=#5437b8|#a89af0", "bg-tint-violet=rgba(120, 94, 232, 0.12)", "AA"],
  ["text-tint-magenta=#902552|#ee7fac", "bg-tint-magenta=rgba(206, 68, 125, 0.12)", "AA"],
  ["text-git-added", "surface-1", "AA"],
  ["text-git-added", "bg-git-added", "AA"],
  ["text-git-removed", "surface-1", "AA"],
  ["text-git-removed", "bg-git-removed", "AA"],
  ["text-git-modified", "surface-1", "AA"],
  ["text-git-modified", "bg-git-modified", "AA"],
  ["text-git-merged", "surface-1", "AA"],
  ["text-git-merged", "bg-git-merged", "AA"],
  ["text-git-closed", "surface-1", "AA"],
  ["text-git-closed", "bg-git-closed", "AA"],
  ["text-git-conflicting", "surface-1", "AA"],
  ["text-git-conflicting", "bg-git-conflicting", "AA"],
  ["text-git-draft", "surface-1", "AA"],
  ["text-git-draft", "bg-git-draft", "AA"],
  ["text-primary", "surface-0", "AA"],
  ["text-primary", "surface-1", "AA"],
  ["text-primary", "surface-2", "AA"],
  ["text-primary", "surface-3", "AA"],
  ["text-primary", "fill-secondary", "AA"],
  ["text-primary", "fill-secondary-hover", "AA"],
  ["text-primary", "fill-ghost-hover", "AA"],
  ["text-primary", "fill-ghost-selected", "AA"],
  ["text-primary", "fill-control", "AA"],
  ["text-primary", "fill-field", "AA"],
  ["text-primary", "bg-neutral", "AA"],
  ["text-primary", "bg-neutral-hover", "AA"],
  ["text-primary", "bg-user-message", "AA"],
  ["text-primary", "bg-tint-blue=rgba(37, 125, 224, 0.12)", "AA"],
  ["text-primary", "bg-highlight", "AA"],
  ["text-primary", "bg-editor-comment", "AA"],
  ["text-primary", "bg-editor-comment-active", "AA"],
  ["text-primary", "bg-accent-muted", "AA"],
  ["text-primary", "bg-editor-claude-pending=color-mix(in srgb, #d97757 22%, transparent)", "AA"],
  ["text-primary", "bg-editor-highlight-yellow", "AA"],
  ["text-primary", "bg-editor-highlight-green=color-mix(in srgb, #53c556 33%, transparent)", "AA"],
  ["text-primary", "bg-editor-highlight-blue=color-mix(in srgb, #6aabf1 33%, transparent)", "AA"],
  ["text-primary", "bg-editor-highlight-magenta=color-mix(in srgb, #ee7fac 33%, transparent)", "AA"],
  ["text-primary", "bg-editor-highlight-violet=color-mix(in srgb, #a89af0 33%, transparent)", "AA"],
  ["text-primary", "bg-editor-highlight-gray", "AA"],
  ["text-primary", "segmented-control-track", "AA"],
  ["text-primary", "segmented-control-thumb", "AA"],
  ["text-primary", "radio-group-card-selected", "AA"],
  ["text-primary", "tooltip-bg", "AA", 0, 1],
  ["text-secondary", "surface-0", "AA"],
  ["text-secondary", "surface-1", "AA"],
  ["text-secondary", "surface-2", "AA"],
  ["text-secondary", "surface-3", "AA"],
  ["text-secondary", "fill-secondary", "AA"],
  ["text-secondary", "fill-ghost-hover", "AA"],
  ["text-secondary", "fill-control", "AA"],
  ["text-secondary", "bg-neutral", "AA"],
  ["text-secondary", "bg-danger", "AA"],
  ["text-secondary", "bg-warning", "AA"],
  ["text-secondary", "segmented-control-track", "AA"],
  ["text-secondary", "radio-group-card-selected", "AA"],
  ["text-secondary", "tooltip-bg", "AA", 0, 1],
  ["text-muted", "surface-0", "AA"],
  ["text-muted", "surface-1", "AA"],
  ["text-muted", "surface-2", "AA"],
  ["text-muted", "surface-3", "AA"],
  ["text-muted", "fill-field", "AA"],
  ["text-muted", "fill-ghost-hover", "AA"],
  ["text-muted", "fill-secondary", "AA"],
  ["text-muted", "bg-neutral", "AA"],
  ["text-muted", "segmented-control-track", "AA"],
  ["text-muted", "tooltip-bg", "AA", 0, 1],
  ["on-primary", "fill-primary", "AA"],
  ["on-primary", "fill-primary-hover", "AA"],
  ["on-accent", "fill-accent", "AA"],
  ["on-accent", "fill-accent-hover", "AA"],
  ["on-danger", "fill-danger", "AA"],
  ["on-danger", "fill-danger-hover", "AA"],
  ["on-success", "fill-success", "AA"],
  ["on-success", "fill-success-hover", "AA"],
  ["on-warning", "fill-warning", "AA"],
  ["on-warning", "fill-warning-hover", "AA"],
  ["on-pro", "fill-pro", "AA"],
  ["on-pro", "fill-pro-hover", "AA"],
  ["shortcut-cap-ink", "surface-0", "AA"],
  ["shortcut-cap-ink", "surface-1", "AA"],
  ["shortcut-cap-ink", "surface-2", "AA"],
  ["shortcut-cap-ink", "surface-3", "AA"],
  ["shortcut-cap-ink", "fill-secondary", "AA"],
  ["shortcut-cap-ink", "fill-ghost-hover", "AA"],
  ["slider-track", "surface-0", "UI"],
  ["slider-track", "surface-1", "UI"],
  ["slider-track", "surface-2", "UI"],
  ["slider-track", "surface-3", "UI"],
  ["slider-handle", "slider-fill", "UI"],
  ["switch-knob", "fill-accent", "UI"],
  ["switch-knob", "fill-accent-hover", "UI"],
  ["switch-knob", "switch-track", "UI"],
  ["switch-knob", "switch-track-hover", "UI"],
  ["switch-track", "surface-0", "UI"],
  ["switch-track", "surface-1", "UI"],
  ["switch-track", "surface-2", "UI"],
  ["switch-track", "surface-3", "UI"],
  ["switch-track-hover", "surface-0", "UI"],
  ["switch-track-hover", "surface-1", "UI"],
  ["switch-track-hover", "surface-2", "UI"],
  ["switch-track-hover", "surface-3", "UI"],
  ["tooltip-fg", "tooltip-bg", "AA"]
], THEME_PAIR_FORMS = {
  "tooltip-bg": ["role-tooltip-bg", "surface-popover"],
  "segmented-control-track": "alpha-1",
  "segmented-control-thumb": ["surface-popover", "alpha-2"],
  "radio-group-card-selected": ["role-accent-50", "role-accent-850"],
  "shortcut-cap-ink": ["gray-500", "gray-300"],
  "slider-track": "alpha-2",
  "slider-handle": "gray-0",
  "slider-fill": ["alpha-3", "alpha-4"],
  "switch-knob": "gray-0",
  "switch-track": "alpha-3",
  "switch-track-hover": "alpha-4",
  "tooltip-fg": ["role-tooltip-fg", "text-primary"]
};
var toLinear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, toGamma = (c) => c <= 0.0031308 ? 12.92 * c : 1.055 * c ** 0.4166666666666667 - 0.055;
function hexToRgb(hex) {
  let n = parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
function rgbToHex(rgb) {
  return "#" + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, "0")).join("");
}
function hexToLab(hex) {
  let [r, g, b] = hexToRgb(hex), [R, G, B] = [toLinear(r), toLinear(g), toLinear(b)], l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}
function labToLinear([L, a, b]) {
  let l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}
function hexToLch(hex) {
  let [L, a, b] = hexToLab(hex);
  return [L, Math.hypot(a, b), Math.atan2(b, a)];
}
var inGamut = (rgb) => rgb.every((c) => c >= -0.0001 && c <= 1.0001);
function lchToHex(lightness, chroma, hue) {
  let L = Math.min(1, Math.max(0, lightness)), at = (c) => labToLinear([L, c * Math.cos(hue), c * Math.sin(hue)]), c = chroma;
  if (!inGamut(at(c))) {
    let lo = 0, hi = c;
    for (let i = 0;i < 24; i++) {
      let mid = (lo + hi) / 2;
      if (inGamut(at(mid)))
        lo = mid;
      else
        hi = mid;
    }
    c = lo;
  }
  let [r, g, b] = at(c);
  return rgbToHex([toGamma(r), toGamma(g), toGamma(b)]);
}
function labToHex([L, a, b]) {
  return lchToHex(L, Math.hypot(a, b), Math.atan2(b, a));
}
function mixLab(x, y, t) {
  return [
    x[0] + (y[0] - x[0]) * t,
    x[1] + (y[1] - x[1]) * t,
    x[2] + (y[2] - x[2]) * t
  ];
}
function relativeLuminance(r, g, b) {
  let channel = (s) => s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function contrastRatio(a, b) {
  let la = relativeLuminance(...hexToRgb(a)), lb = relativeLuminance(...hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
var TARGET_RATIO = {
  AA: 4.5,
  UI: 3,
  AAA: 7
}, PLANES = [
  "surface-0",
  "surface-1",
  "surface-2",
  "surface-3"
], alphaOf = (s) => s === undefined ? 1 : s.endsWith("%") ? parseFloat(s) / 100 : Number(s);
function readColor(literal) {
  let v = literal.trim(), m;
  if (m = v.match(/^#([0-9a-f]{6})$/i)) {
    let n = parseInt(m[1] ?? "", 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255, 1];
  }
  if (v === "transparent")
    return [0, 0, 0, 0];
  if (m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/))
    return [Number(m[1]), Number(m[2]), Number(m[3]), alphaOf(m[4])];
  if (m = v.match(/^hsl\(\s*0\s+0%\s+([\d.]+)%\s*\/\s*([\d.]+%?)\s*\)$/)) {
    let c = Math.round(Number(m[1]) * 2.55);
    return [c, c, c, alphaOf(m[2])];
  }
  if (m = v.match(/^color-mix\(in srgb,\s*(#[0-9a-f]{6})\s+([\d.]+)%,\s*transparent\)$/i)) {
    let c = readColor(m[1] ?? "");
    return c && [c[0], c[1], c[2], Number(m[2]) / 100];
  }
  return;
}
var over = (top, under) => [
  top[0] * top[3] + under[0] * (1 - top[3]),
  top[1] * top[3] + under[1] * (1 - top[3]),
  top[2] * top[3] + under[2] * (1 - top[3]),
  1
];
function contrastRatio2(a, b) {
  let la = relativeLuminance(a[0] / 255, a[1] / 255, a[2] / 255), lb = relativeLuminance(b[0] / 255, b[1] / 255, b[2] / 255);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
var hex = (c) => "#" + [c[0], c[1], c[2]].map((x) => Math.round(x).toString(16).padStart(2, "0")).join(""), planesOf = (pairing, againstIsOpaque) => pairing.over !== undefined ? [pairing.over] : againstIsOpaque ? [pairing.against] : PLANES;
function evaluatePairing(colorOf, pairing, mode) {
  let { token, against } = pairing, ink = colorOf(token, pairing.darkScope ? "dark" : mode), ground = colorOf(against, mode), results = planesOf(pairing, ground[3] === 1).map((plane) => {
    let under = colorOf(plane, mode);
    if (under[3] !== 1)
      throw Error(plane === pairing.over ? `${token}, pair against "${against}": "${plane}" is see-through in ${mode} mode, so the check does not know what is under it. Name an opaque token in \`over\`.` : `${plane} is see-through in ${mode} mode, so a see-through color laid over it (${token} on ${against}) cannot be checked. Make ${plane} opaque, or name an opaque token in the pair's \`over\`.`);
    let background = over(ground, under), foreground = over(ink, background);
    return {
      ratio: contrastRatio2(foreground, background),
      over: plane,
      painted: { token: hex(foreground), against: hex(background) }
    };
  });
  if (results.some((r) => !Number.isFinite(r.ratio)))
    throw Error(`${token} on ${against} (${mode} mode): the ratio is not a number. One of the colors involved, or the plane under them, has a number the contrast check could not read; check how each is written.`);
  return results.reduce((low, r) => r.ratio < low.ratio ? r : low);
}
var oneDecimalDown = (x) => Math.floor(x * 10) / 10;
function checkThemeWith(rows, themed, unthemed) {
  let nameOf = (written) => written.split("=")[0] ?? written, reader = (literals) => (written, mode) => {
    let [name = written, fixed] = written.split("="), [light = "", dark] = (fixed ?? "").split("|"), value = fixed === undefined ? literals(name, mode) : mode === "dark" ? dark ?? light : light, color = value === undefined ? undefined : readColor(value);
    if (color === undefined)
      throw Error(value === undefined ? `The contrast table names "${name}", which is neither a token a theme moves nor a fixed color. This is a bug in make-colors.js.` : `${name} resolves to ${JSON.stringify(value)} in ${mode} mode, which the contrast check cannot read as a color.`);
    return color;
  }, issues = [];
  for (let [token, against, target, over, darkScope] of rows) {
    let pairing = {
      token,
      against,
      target,
      ...typeof over === "string" ? { over } : {},
      ...darkScope === 1 ? { darkScope: true } : {}
    };
    for (let mode of ["light", "dark"]) {
      let stock = evaluatePairing(reader(unthemed), pairing, mode).ratio, got = evaluatePairing(reader(themed), pairing, mode), floor = Math.min(TARGET_RATIO[target], oneDecimalDown(stock));
      if (Math.round(got.ratio * 100) / 100 >= floor)
        continue;
      let ground = got.over === against ? nameOf(against) : `${nameOf(against)} over ${nameOf(got.over)}`;
      issues.push({
        level: target === "AAA" ? "warning" : "error",
        mode,
        token: nameOf(token),
        against: nameOf(against),
        darkScope: darkScope === 1,
        target: TARGET_RATIO[target],
        over: nameOf(got.over),
        ratio: got.ratio,
        floor,
        stock,
        message: `${nameOf(token)} on ${ground} is ${got.ratio.toFixed(2)}:1 in ${mode} mode; it needs ${floor}:1` + (floor < TARGET_RATIO[target] ? ` (the design system's own pair is ${stock.toFixed(2)}:1, itself under ${TARGET_RATIO[target]}:1).` : ` (the design system's own pair: ${stock.toFixed(2)}:1).`) + (darkScope === 1 ? " The tooltip uses the dark half's colors in both modes, so change them there." : "")
      });
    }
  }
  return issues;
}
var RGB = [0, 1, 2];
function channelsOf(fn, name, hex) {
  let digits = /^#([0-9a-fA-F]{6})$/.exec(hex)?.[1];
  if (digits === undefined)
    throw Error(`${fn}: ref "${name}" resolved to ${JSON.stringify(hex)} — ` + "expected a 6-digit hex. Chain through a palette stop.");
  let n = parseInt(digits, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function evalExpr(expr, literalOf, nameOf) {
  switch (expr.op) {
    case "ref":
      return literalOf(expr.ref);
    case "alpha":
      return `rgba(${channelsOf("atAlpha", nameOf(expr.ref), literalOf(expr.ref)).join(", ")}, ${+(expr.pct / 100).toFixed(6)})`;
    case "over": {
      let c = channelsOf("over", nameOf(expr.ref), literalOf(expr.ref));
      return `#${RGB.map((i) => Math.round((expr.top[i] * expr.pct + c[i] * (100 - expr.pct)) / 100).toString(16).padStart(2, "0")).join("")}`;
    }
    case "css": {
      let out = expr.strings[0] ?? "";
      for (let [i, part] of expr.parts.entries())
        out += evalExpr(part, literalOf, nameOf) + (expr.strings[i + 1] ?? "");
      return out;
    }
  }
}
var NAME$1 = /^[a-z][a-z0-9-]*$/;
function parseForm(text) {
  let part = (s) => {
    let [ref = "", a = "", b = ""] = s.slice(1).split("/");
    if (s.startsWith("@"))
      return { op: "alpha", ref, pct: Number(a) };
    if (s.startsWith("^")) {
      let [r = 0, g = 0, bl = 0] = a.split(",").map(Number);
      return { op: "over", ref, top: [r, g, bl], pct: Number(b) };
    }
    return { op: "ref", ref: s };
  };
  if (text.startsWith("'"))
    return { op: "css", strings: [text.slice(1)], parts: [] };
  if (NAME$1.test(text) || /^[@^]/.test(text))
    return part(text);
  let pieces = text.split(/\{([^}]*)\}/);
  return {
    op: "css",
    strings: pieces.filter((_, i) => i % 2 === 0),
    parts: pieces.filter((_, i) => i % 2 === 1).map(part)
  };
}
function evaluator(graph, inputs, dark) {
  let known = new Map, literalOf = (name) => {
    let seen = known.get(name);
    if (seen !== undefined)
      return seen;
    let entry = Object.hasOwn(graph, name) ? graph[name] : undefined, form = typeof entry === "string" ? entry : entry?.[dark ? 1 : 0], value = form === undefined ? Object.hasOwn(inputs, name) ? inputs[name] : undefined : evalExpr(parseForm(form), literalOf, (r) => r);
    if (value === undefined)
      throw Error(`The theme graph reads ${name}, which is neither a theme input nor in the graph. This is a bug in make-colors.js.`);
    return known.set(name, value), value;
  };
  return (name) => Object.hasOwn(graph, name) || Object.hasOwn(inputs, name) ? literalOf(name) : undefined;
}
var THEME_INPUT_GROUPS = [
  ["gray-", "0 10 20 30 40 50 60 70 80 90 100 150 200 250 300 350 400 450 500 550 600 650 700 750 800 810 820 830 840 850 860 870 880 890 900"],
  ["role-accent-", "50 100 250 300 400 450 600 700 800 850 fill fill-hover on", 1],
  ["role-danger-", "100 250 300 400 450 600 700 800 fill fill-hover on", 1],
  ["role-success-", "100 250 400 450 600 700 800 fill fill-hover on", 1],
  ["role-warning-", "100 200 250 300 600 700 800 fill fill-hover on", 1],
  ["role-pro-", "100 250 300 400 450 600 700 800 fill fill-hover on", 1],
  ["role-tooltip-", "bg fg", 1],
  ["fill-git-", "added modified"],
  ["text-git-", "added removed modified merged closed conflicting draft"]
], STOCK_THEME_INPUTS = {
  light: "fffffffcfcfbf9f9f7f6f6f4f3f3f0f0efecedece8eae9e4e7e6e1e4e3dde1e0d9d2d1c7c3c2b7b4b3a8a5a49a97958d8987817b79746d6b675f5e5a52514e4544423838352c2c2a20201f1e1e1d1c1c1b1a1a191818171515151313131111110f0f0f0d0d0d0b0b0be7f2fccce3fd84b9f36aabf1338ced257de01757ac0e3d7e02244e021833257de02370cdfffffffbd4d4f49090f17778ec4647dc3c3da42528761a1c470f10c83839b62e30ffffffcaecc872d0710aac2310a122006c100a4d10142a1310a122008a17fffffff9dca4fbb315f2a600e49c06794c02563301331d00fbb315e49c06442800e4deffb8abf7a89af08873e9785ee85437b83a2684221551785ee86a4ce2ffffff0b0b0bffffff1a86338b751c1e9e3ccd205498801f8e6bd9ff3a30c5621b737373",
  darkFrom: 56,
  dark: "dc3c3dc83839ffffffcaecc872d0710aac2310a122006c100a4d10142a1310a122008a17fffffff9dca4fbb315f2a600e49c06794c02563301331d00fbb315e49c06442800e4deffb8abf7a89af08873e9785ee85437b83a2684221551785ee86a4ce2ffffff0b0b0bffffff32d74bffd01432d74bff2c56ffd014b796ffff6159fa832ea6a6a6"
};
var INPUT_ALIASES = {}, RETIRED_INPUTS = [
  "fill-git-modified-hover",
  "fill-git-merged-hover",
  "fill-git-closed-hover",
  "fill-git-conflicting",
  "fill-git-conflicting-hover",
  "fill-git-draft-hover",
  "fill-git-added-hover",
  "fill-git-removed-hover",
  "fill-git-merged",
  "fill-git-closed"
];
function savedUnder(given, name, aliases = INPUT_ALIASES) {
  if (Object.hasOwn(given, name))
    return given[name];
  for (let [old, now] of Object.entries(aliases))
    if (now === name && Object.hasOwn(given, old))
      return given[old];
  return;
}
function inputNamesOf(data, publicOnly = false) {
  return data.groups.flatMap(([prefix, suffixes, internal]) => publicOnly && internal === 1 ? [] : suffixes.split(" ").map((s) => prefix + s));
}
function stockInputsOf(data, mode) {
  let { light, darkFrom, dark } = data.stock, packed = mode === "light" ? light : light.slice(0, darkFrom * 6) + dark;
  return Object.fromEntries(inputNamesOf(data).map((name, i) => [
    name,
    "#" + packed.slice(i * 6, i * 6 + 6)
  ]));
}
var THEME_ID = /^[a-z][a-z0-9-]{0,31}$/, HEX_COLOR = /^#[0-9a-f]{6}$/i, CODE_THEME_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/i, isThemeId = (v) => typeof v === "string" && THEME_ID.test(v), isHexColor = (v) => typeof v === "string" && HEX_COLOR.test(v), isCodeThemeName = (v) => typeof v === "string" && CODE_THEME_NAME.test(v);
function shown(v) {
  let text = "an object";
  try {
    text = typeof v === "string" || typeof v === "object" && v !== null ? JSON.stringify(v) ?? String(v) : String(v);
  } catch {}
  return text.length > 40 ? text.slice(0, 37) + "..." : text;
}
function assertThemeId(id) {
  if (!isThemeId(id))
    throw Error(`A theme id starts with a lowercase letter and uses only lowercase letters, digits and hyphens, 32 characters at most; got ${shown(id)}.`);
}
function assertHexColor(v, what) {
  if (!isHexColor(v))
    throw Error(`${what} is ${shown(v)}. Theme colors are six-digit hex, like #1e1e2e.`);
}
var DATA = {
  groups: THEME_INPUT_GROUPS,
  stock: STOCK_THEME_INPUTS
};
function themeInputValues(theme, mode) {
  let inputs = stockInputsOf(DATA, mode), given = theme?.inputs?.[mode] ?? {};
  for (let name of Object.keys(inputs)) {
    let value = savedUnder(given, name);
    if (value !== undefined) {
      if (!isHexColor(value))
        assertHexColor(value, `${name} (${mode}) in the theme ${shown(theme?.id)}`);
      inputs[name] = value;
    }
  }
  return inputs;
}
function literalsFor(theme) {
  let graph = { ...THEME_GRAPH, ...THEME_PAIR_FORMS }, light = evaluator(graph, themeInputValues(theme, "light"), false), dark = evaluator(graph, themeInputValues(theme, "dark"), true);
  return (name, mode) => (mode === "dark" ? dark : light)(name);
}
function checkTheme(theme) {
  let inputs = Object(theme).inputs, isObject = (v) => typeof v === "object" && v !== null;
  if (!isObject(theme) || !isObject(inputs) || !isObject(Object(inputs).light) || !isObject(Object(inputs).dark))
    throw Error(`checkTheme takes the object defineTheme or parseTheme returns, with its light and dark inputs; got ${shown(theme)}.`);
  return checkThemeWith(THEME_PAIRS, literalsFor(theme), literalsFor(null));
}
var RAMP_STOPS = "0 10 20 30 40 50 60 70 80 90 100 150 200 250 300 350 400 450 500 550 600 650 700 750 800 810 820 830 840 850 860 870 880 890 900", ROLE_DEFAULTS = {
  accent: { ramp: "fffffffafcfff5f9fef0f7feebf5fde7f2fce2effbddecfbd7e9fbd1e6fbcce3fdb6d5f89dc8f784b9f36aabf1519ced338ced257de02370cd1b64be1757ac0f4a960e3d7e06316702244e022248012043011d3f011b3902183305162c07142309111b0a0e120b0b0b", shade: 450, hover: 1, ink: 0, floor: 4.1 },
  danger: { ramp: "fffffffffbfbfef6f6fef2f2feeeeefceaeafbe6e6fbe1e1fbddddfbd8d8fbd4d4f9bebef7a7a7f49090f17778eb6263ec4647dc3c3dc83839b62e30a425288d1e21761a1c601314470f10420e0f3d0d0e390b0c340a0b2e0a0b280b0b210c0b1a0d0b120c0b0b0b0b", shade: 500, darkShade: 450, hover: 1, ink: 0, floor: 4.5, darkFloor: 4.4 },
  success: { ramp: "fffffffafdfaf5fbf4f0f9efebf8e9e5f5e5e0f3dfdbf1d9d5efd4d0edcecaecc8aee2ab90da8e72d07153c55633b93b0aac2310a122008a17007b14006c10015c0d0a4d10123b13142a13132713122512122112121e12111a100f18100f140e0e110e0c0e0c0b0b0b", shade: 450, hover: 1, ink: 0, floor: 3.4 },
  warning: { ramp: "fffffffefcf8fcf8f1fbf5eaf9f2e4f9eedafaebcefae7c2fae3b8f9e0b0f9dca4f9c967fbb315f2a600e49c06d28e05bf8004ae73039b6503895902794c02673f01563301442800331d00301b002d19002817002416022013041c1206181107130f090f0d0a0b0b0b", shade: 200, hover: 2, ink: 900, hueInk: true, floor: 4.5 },
  pro: { ramp: "fffffffdfbfff9f9fff7f5fff4f3fff2efffeeecffebe9ffe9e5ffe6e2ffe4deffd5ceffc6bdfab8abf7a89af09887ef8873e9785ee86a4ce26042cd5437b8472f9d3a26842e1d6b22155120144c1d12461b1142190f3c160e37140e2f110e260f0d1d0d0c140b0b0b", shade: 450, hover: 1, ink: 0, floor: 4.5 }
}, ANCHOR_STOPS = {
  light: { "surface-0": 20, "surface-1": 10, "surface-2": 0, "surface-3": 0, "text-primary": 900, "text-secondary": 600, "text-muted": 400 },
  dark: { "surface-0": 900, "surface-1": 850, "surface-2": 830, "surface-3": 800, "text-primary": 50, "text-secondary": 200, "text-muted": 400 }
}, DARK_GRAY_INPUTS = [
  ["role-tooltip-bg", 900],
  ["role-tooltip-fg", 0]
], GIT_FILLS = [
  ["fill-git-added", "text-git-added", [-0.0688, 0.8774, 0.0017], 0],
  ["fill-git-modified", "text-git-modified", [-0.0379, 0.935, 0.0009], 0]
];
var isFields = (v) => typeof v === "object" && v !== null && !Array.isArray(v), fieldsOf$2 = (v) => isFields(v) ? v : {};
function part(v, where) {
  return v === undefined || isFields(v) ? fieldsOf$2(v) : fail$1(`${where} is ${shown(v)}; it has to be an object.`);
}
var LIGHTNESS_SLACK = 0.0001, NEUTRAL_CHROMA = 0.004, MATCH_CHROMA = 0.03, MAX_GAIN = 3;
function fail$1(message) {
  throw Error(message);
}
function onlyKeys(from, known, where) {
  for (let key of Object.keys(from))
    if (!known.includes(key))
      fail$1(`${where} has ${shown(key)}, which is not something it can set. It takes: ${known.join(", ")}.`);
}
function colorsAt(from, keys, where, why) {
  return Object.fromEntries(keys.map((k) => {
    let hex = from[k] ?? fail$1(`${where} has no ${k}. ${why}: ${keys.join(", ")}.`);
    return assertHexColor(hex, `${where}[${k}]`), [k, hex];
  }));
}
var pick$3 = (ramp, stop) => ramp[stop] ?? fail$1(`defineTheme looked up stop ${stop} on a ramp that has none. This is a bug in make-colors.js.`);
function grayFromAnchors(stopOf, stops, stock, mode, anchors) {
  let where = `${mode}.gray.anchors`, placed = new Map;
  for (let [anchor, hex] of Object.entries(anchors)) {
    if (hex === undefined)
      continue;
    let stop = Object.hasOwn(stopOf, anchor) ? stopOf[anchor] ?? 0 : fail$1(`${where} names ${shown(anchor)}. A gray ramp can be anchored on: ${Object.keys(stopOf).join(", ")}.`);
    assertHexColor(hex, `${where}[${shown(anchor)}]`);
    let other = placed.get(stop);
    if (other !== undefined && other.hex.toLowerCase() !== hex.toLowerCase())
      fail$1(`In ${mode} mode the design system paints ${other.anchor} and ${anchor} with the same gray (gray-${stop}), so they need the same color; got ${other.hex} and ${hex}. Give them one color, or leave one out.`);
    placed.set(stop, { hex, anchor });
  }
  for (let required of ["surface-0", "text-primary"])
    if (anchors[required] === undefined)
      fail$1(`${where} needs "${required}": the ramp is laid out between the page and the text on it.`);
  let order = [...placed].sort(([a], [b]) => a - b);
  order.forEach(([stop, { hex, anchor }], i) => {
    let [prevStop, prev] = order[i - 1] ?? [];
    if (prev !== undefined && hexToLab(hex)[0] > hexToLab(prev.hex)[0] + LIGHTNESS_SLACK)
      fail$1(`In ${mode} mode ${anchor} (gray-${stop}, ${hex}) is lighter than ${prev.anchor} (gray-${prevStop}, ${prev.hex}). The gray ramp runs from lightest at gray-0 to darkest at gray-900, so ${anchor} has to be the darker of the two, or the same.`);
  });
  let ladder = (s) => hexToLab(pick$3(stock, s))[0], knots = order.map(([s, { hex }]) => ({
    t: ladder(s),
    lab: hexToLab(hex)
  }));
  return Object.fromEntries(stops.map((s) => {
    let t = ladder(s), found = knots.findIndex((k, i) => t <= k.t && t >= (knots[i + 1]?.t ?? 1 / 0)), i = found >= 0 ? found : t > (knots[0]?.t ?? 0) ? 0 : knots.length - 2, a = knots[i], b = knots[i + 1];
    return [
      s,
      placed.get(s)?.hex ?? (a === undefined || b === undefined ? pick$3(stock, s) : labToHex(mixLab(a.lab, b.lab, (t - a.t) / (b.t - a.t))))
    ];
  }));
}
function roleSpec(v, where, grid) {
  if (typeof v !== "string" && v !== undefined && !isFields(v))
    fail$1(`${where} is ${shown(v)}. Give a color like "#1e66f5", or an object with seed, stops or fillShade.`);
  let spec = typeof v === "string" ? { seed: v } : fieldsOf$2(v);
  if (onlyKeys(spec, ["seed", "stops", "fillShade"], where), spec.seed !== undefined)
    assertHexColor(spec.seed, `${where}.seed`);
  let byHand = part(spec.stops, `${where}.stops`);
  onlyKeys(byHand, grid.map(String), `${where}.stops`);
  for (let [stop, hex] of Object.entries(byHand))
    if (hex !== undefined)
      assertHexColor(hex, `${where}.stops[${stop}]`);
  let { fillShade } = spec;
  if (fillShade !== undefined && (typeof fillShade !== "number" || !grid.includes(fillShade)))
    fail$1(`${where}.fillShade is ${shown(fillShade)}. It names the stop filled controls use: ${grid.join(", ")}.`);
  return Object.fromEntries(Object.entries({ ...spec, stops: byHand }).filter(([, value]) => value !== undefined));
}
function rampFromSeed(stops, stock, seed) {
  let lch = stops.map((s) => hexToLch(pick$3(stock, s))), [seedL, seedC, seedH] = hexToLch(seed), match = lch.filter((c) => c[1] >= MATCH_CHROMA).reduce((best, c) => Math.abs(c[0] - seedL) < Math.abs(best[0] - seedL) ? c : best, [9, MATCH_CHROMA, 0]), gain = Math.min(MAX_GAIN, seedC / match[1]);
  return Object.fromEntries(stops.map((s, i) => {
    let [l, c, h] = lch[i] ?? match;
    return [
      s,
      c < NEUTRAL_CHROMA ? pick$3(stock, s) : lchToHex(l, c * gain, seedH + h - match[2])
    ];
  }));
}
function inkOn(fill, gray, stockEnd, floor) {
  let [same, other] = stockEnd === 0 ? [0, 900] : [900, 0], pure = (end) => end === 0 ? "#ffffff" : "#000000", reaches = (ink, ratio) => contrastRatio(ink, fill) >= ratio;
  return [pick$3(gray, same), pure(same)].find((ink) => reaches(ink, floor)) ?? (reaches(pick$3(gray, other), 7) ? pick$3(gray, other) : pure(other));
}
function deriveWith(data, def) {
  if (!isFields(def))
    return fail$1(`defineTheme takes an object like { id, label, roles, light, dark }; got ${shown(def)}.`);
  onlyKeys(def, ["id", "label", "roles", "light", "dark", "codeTheme"], "The theme definition");
  let { id, label } = def;
  if (assertThemeId(id), typeof label !== "string" || label === "" || label.length > 64)
    fail$1(`The theme "${id}" needs a label of 1 to 64 characters: the name people see in a picker.`);
  if (!def.roles && !def.light && !def.dark)
    fail$1(`The theme "${id}" sets nothing. Give it "roles", a "light" half or a "dark" half.`);
  let stops = data.stops.split(" ").map(Number), names = inputNamesOf(data), roleNames = Object.keys(data.roles);
  onlyKeys(part(def.roles, "roles"), roleNames, "roles");
  let unpack = (packed) => Object.fromEntries(stops.map((s, i) => [s, "#" + packed.slice(i * 6, i * 6 + 6)])), gitKeys = names.flatMap((n) => n.startsWith("text-git-") ? [n.slice(9)] : []), build = (mode) => {
    let stock = stockInputsOf(data, mode), half = def[mode] === undefined ? undefined : part(def[mode], mode), out = {};
    if (half !== undefined)
      onlyKeys(half, ["gray", "roles", "git"], mode), onlyKeys(part(half.roles, `${mode}.roles`), roleNames, `${mode}.roles`);
    let stockGray = Object.fromEntries(stops.map((s) => [s, stock[`gray-${s}`] ?? ""])), g = part(half?.gray, `${mode}.gray`);
    if (onlyKeys(g, ["anchors", "stops"], `${mode}.gray`), half?.gray !== undefined && !g.stops && !g.anchors)
      fail$1(`${mode}.gray needs "anchors" (a few colors named after what they paint, with "stops" for single stops set by hand) or "stops" alone (all ${stops.length} stops).`);
    let byHand = g.anchors ? part(g.stops, `${mode}.gray.stops`) : {};
    if (g.anchors) {
      onlyKeys(byHand, stops.map(String), `${mode}.gray.stops`);
      for (let [stop, hex] of Object.entries(byHand))
        if (hex !== undefined)
          assertHexColor(hex, `${mode}.gray.stops[${stop}]`);
    }
    let gray = {
      ...half?.gray === undefined ? stockGray : g.anchors ? grayFromAnchors(data.anchorStops[mode], stops, stockGray, mode, part(g.anchors, `${mode}.gray.anchors`)) : colorsAt(part(g.stops, `${mode}.gray.stops`), stops, `${mode}.gray.stops`, "A full ramp sets every stop"),
      ...Object.fromEntries(Object.entries(byHand).flatMap(([stop, hex]) => typeof hex === "string" ? [[Number(stop), hex]] : []))
    };
    for (let s of stops)
      out[`gray-${s}`] = pick$3(gray, s);
    for (let [role, defaults] of Object.entries(data.roles)) {
      let own = fieldsOf$2(half?.roles)[role], base = roleSpec(fieldsOf$2(def.roles)[role], `roles.${role}`, stops), over = roleSpec(own, `${mode}.roles.${role}`, stops), spec = over.seed !== undefined ? over : {
        ...base,
        ...over,
        stops: { ...fieldsOf$2(base.stops), ...fieldsOf$2(over.stops) }
      }, prefix = `role-${role}-`, reads = names.flatMap((n) => {
        let stop = n.startsWith(prefix) ? Number(n.slice(prefix.length)) : NaN;
        return Number.isNaN(stop) ? [] : [stop];
      }), ramp = {
        ...typeof spec.seed === "string" ? rampFromSeed(stops, unpack(defaults.ramp), spec.seed) : unpack(defaults.ramp)
      };
      for (let [stop, hex] of Object.entries(fieldsOf$2(spec.stops)))
        if (typeof hex === "string")
          ramp[Number(stop)] = hex;
      let shade = Number(spec.fillShade ?? (mode === "dark" ? defaults.darkShade : undefined) ?? defaults.shade), i = stops.indexOf(shade);
      for (let s of reads)
        out[prefix + s] = pick$3(ramp, s);
      let fill = pick$3(ramp, shade);
      out[prefix + "fill"] = fill;
      let last = stops.length - 1, beside = stops[i < last ? Math.min(i + defaults.hover, last) : i - defaults.hover] ?? shade, handSet = fieldsOf$2(spec.stops), [, fillChroma, fillHue] = hexToLch(fill);
      out[prefix + "fill-hover"] = spec.seed === undefined && Object.hasOwn(handSet, String(shade)) && !Object.hasOwn(handSet, String(beside)) ? lchToHex(hexToLch(pick$3(ramp, beside))[0], fillChroma, fillHue) : pick$3(ramp, beside);
      let isStockFill = fill.toLowerCase() === stock[prefix + "fill"], stockFloor = (mode === "dark" ? defaults.darkFloor : undefined) ?? defaults.floor;
      out[prefix + "on"] = isStockFill && defaults.hueInk ? stock[prefix + "on"] ?? "" : inkOn(fill, gray, defaults.ink, isStockFill ? stockFloor : 4.5);
    }
    let git = part(half?.git, `${mode}.git`);
    for (let key of Object.keys(git))
      if (!gitKeys.includes(key))
        fail$1(`${mode}.git names ${shown(key)}. The git state colors are: ${gitKeys.join(", ")}.`);
    for (let key of gitKeys) {
      let hex = git[key];
      if (hex !== undefined)
        assertHexColor(hex, `${mode}.git.${key}`);
      out[`text-git-${key}`] = hex ?? stock[`text-git-${key}`] ?? "";
    }
    for (let [fill, ink, light, dark] of data.gitFills) {
      let shift = mode === "light" ? light : dark, inkHex = out[ink] ?? "", [l, c, h] = hexToLch(inkHex);
      out[fill] = inkHex.toLowerCase() === stock[ink] ? stock[fill] ?? inkHex : shift === 0 ? inkHex : lchToHex(l + shift[0], c * shift[1], h + shift[2]);
    }
    return { gray, out };
  }, light = build("light"), dark = build("dark");
  for (let [name, stop] of data.darkGrayInputs)
    light.out[name] = dark.out[name] = pick$3(dark.gray, stop);
  let ordered = ({
    out
  }) => Object.fromEntries(names.map((name) => [
    name,
    out[name]?.toLowerCase() ?? fail$1(`defineTheme has no rule for the theme input ${name}. This is a gap in make-colors.js, not in the theme.`)
  ])), code = part(def.codeTheme, "codeTheme");
  onlyKeys(code, ["light", "dark"], "codeTheme");
  let codeTheme = {};
  for (let mode of ["light", "dark"]) {
    let name = code[mode];
    if (name === undefined)
      continue;
    if (!isCodeThemeName(name))
      fail$1(`codeTheme.${mode} is ${shown(name)}. A code theme's name is 1 to 64 letters, digits, dots, hyphens or underscores, starting with a letter or digit, like "github-dark".`);
    codeTheme[mode] = String(name);
  }
  return {
    v: 1,
    id,
    label: String(label),
    inputs: { light: ordered(light), dark: ordered(dark) },
    ...Object.keys(codeTheme).length > 0 ? { codeTheme } : {}
  };
}
var THEME_DERIVE_DATA = {
  groups: THEME_INPUT_GROUPS,
  stock: STOCK_THEME_INPUTS,
  stops: RAMP_STOPS,
  roles: ROLE_DEFAULTS,
  anchorStops: ANCHOR_STOPS,
  darkGrayInputs: DARK_GRAY_INPUTS,
  gitFills: GIT_FILLS
}, freeze = (o) => (Object.values(o).forEach((v) => {
  if (typeof v === "object" && v !== null)
    freeze(v);
}), Object.freeze(o));
function defineTheme(def) {
  return freeze(deriveWith(THEME_DERIVE_DATA, def));
}
var THEME_INPUT_DATA = {
  groups: THEME_INPUT_GROUPS,
  stock: STOCK_THEME_INPUTS
};
var themeInputNames = () => inputNamesOf(THEME_INPUT_DATA), stockThemeInputs = (mode) => stockInputsOf(THEME_INPUT_DATA, mode);
var isRecord$1 = (v) => typeof v === "object" && v !== null && !Array.isArray(v), isLabel = (v) => typeof v === "string" && v !== "" && v.length <= 64, MAX_UNKNOWN = 512, MAX_KEYS = 1024, INPUT_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/, keepable = (name) => name.length <= 64 && INPUT_NAME.test(name);
function inputsFrom(given, names, stock, aliases, retired = RETIRED_INPUTS) {
  let taken = new Set([...names, ...Object.keys(aliases), ...retired]), keys = Object.prototype.toString.call(given) === "[object Object]" ? Object.keys(given) : [], unknown = (keys.length > MAX_KEYS ? [] : keys).filter((k) => keepable(k) && !taken.has(k)).sort().flatMap((key) => {
    let value = given[key];
    return isHexColor(value) ? [[key, value]] : [];
  }).slice(0, MAX_UNKNOWN);
  return Object.fromEntries([
    ...names.map((name) => {
      let saved = savedUnder(given, name, aliases);
      return [name, isHexColor(saved) ? saved : stock[name] ?? ""];
    }),
    ...unknown
  ]);
}
function parseTheme(raw) {
  try {
    return read(raw);
  } catch {
    return;
  }
}
function read(raw) {
  if (!isRecord$1(raw))
    return;
  let { v, id, label, inputs, codeTheme } = raw;
  if (v !== 1 || !isThemeId(id) || !isLabel(label) || !isRecord$1(inputs))
    return;
  let half = (mode) => {
    let given = isRecord$1(inputs[mode]) ? inputs[mode] : {};
    return inputsFrom(given, themeInputNames(), stockThemeInputs(mode), INPUT_ALIASES);
  }, code = isRecord$1(codeTheme) ? {
    ...isCodeThemeName(codeTheme.light) ? { light: codeTheme.light } : {},
    ...isCodeThemeName(codeTheme.dark) ? { dark: codeTheme.dark } : {}
  } : undefined;
  return Object.freeze({
    v: 1,
    id,
    label,
    inputs: Object.freeze({
      light: Object.freeze(half("light")),
      dark: Object.freeze(half("dark"))
    }),
    ...code !== undefined && Object.keys(code).length > 0 ? { codeTheme: Object.freeze(code) } : {}
  });
}
var LEAST_TEXT_CONTRAST = 3, MESSAGE_COLOR_NAMES = [
  "bg-user-message",
  "text-user-message",
  "bg-assistant-message",
  "text-assistant-message"
], isRecord2 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function undefinedIn(value, path) {
  if (value === undefined)
    return [path];
  return isRecord2(value) ? Object.entries(value).flatMap(([key, inner]) => undefinedIn(inner, `${path}.${key}`)) : [];
}
function halfProblems(mode, half, known) {
  if (half === undefined)
    return [];
  if (mode !== "light" && mode !== "dark")
    return [
      `inputs.${mode} isn't a mode, so nothing paints there: use light or dark.`
    ];
  if (!isRecord2(half))
    return [`inputs.${mode} must be an object, so nothing paints there.`];
  return Object.entries(half).filter(([, value]) => value !== undefined).flatMap(([name, value]) => [
    ...known.has(name) ? [] : [
      `inputs.${mode}.${name} isn't a theme color name, so it paints nothing.`
    ],
    ...isHexColor(value) ? [] : [
      `inputs.${mode}.${name} is not six-digit hex, so it paints nothing.`
    ]
  ]);
}
function shapeProblems(colors) {
  if (!isRecord2(colors))
    return ["colors must be an object, so nothing paints."];
  let { v, label, inputs } = colors, known = new Set([...themeInputNames(), ...MESSAGE_COLOR_NAMES]);
  return [
    ...undefinedIn(colors, "colors").map((path) => `${path} is undefined, and $.theme.set refuses that: leave the key out.`),
    ...v === 1 ? [] : ["v must be 1, so nothing paints."],
    ...typeof label === "string" && label !== "" && label.length <= 64 ? [] : ["label must be 1 to 64 characters, so nothing paints."],
    ...isRecord2(inputs) ? Object.entries(inputs).flatMap(([mode, half]) => halfProblems(mode, half, known)) : ["inputs must be an object, so nothing paints."]
  ];
}
function contrastProblems(colors) {
  let theme = parseTheme({ ...colors, id: "mod-theme" });
  if (theme === undefined)
    return [];
  let issues = checkTheme(theme), isRefused = (issue) => issue.target >= 4.5 && issue.ratio < LEAST_TEXT_CONTRAST && !issue.token.startsWith("text-git-");
  return [
    ...issues.filter(isRefused).map((issue) => `Desktop won't paint this theme, because this text is under 3:1: ${issue.message}`),
    ...issues.filter((issue) => issue.level === "error" && !isRefused(issue)).map((issue) => issue.message)
  ];
}
function checkColors(colors) {
  return [...shapeProblems(colors), ...isRecord2(colors) ? contrastProblems(colors) : []];
}
function makeColors({ only, contrast, ...definition }) {
  if (only !== undefined && only !== "light" && only !== "dark")
    throw Error(`only is "${only}": use 'light' or 'dark', or leave it out.`);
  let asJson = JSON.parse(JSON.stringify(definition)), whole = JSON.parse(JSON.stringify(defineTheme({ id: "mod-theme", ...asJson }))), theme = {
    ...whole,
    ...only !== undefined && { inputs: { [only]: whole.inputs[only] } },
    ...contrast !== undefined && { contrast }
  };
  return { theme, problems: checkColors(theme) };
}

const FALLBACK = {
  dark: { page: "#1f1e1d", text: "#c3c0b6", dim: "#7d7a72" },
  light: { page: "#faf9f5", text: "#3d3d3a", dim: "#8f8c84" }
};
const sideOf = (anchors, scheme, page) => ({
  page: page ?? anchors["surface-1"] ?? anchors["surface-0"] ?? FALLBACK[scheme].page,
  text: anchors["text-primary"] ?? FALLBACK[scheme].text,
  dim: anchors["text-muted"] ?? FALLBACK[scheme].dim
});
function skyGroundOf(anchors, look, glass) {
  const { muted, pages } = look;
  return { dark: sideOf(anchors.dark, "dark", pages.dark), light: sideOf(anchors.light, "light", pages.light), muted, glass };
}

const DARK = { page: 0.5, menu: 0.45, muted: 0.3 };
const LIGHT = { page: 0.06, muted: 0.2 };
const UNPAINTED = "Desktop won't paint";
const roles = (palette) => ({ accent: palette.user, danger: palette.err, success: palette.ok, warning: palette.warn, pro: palette.search });
const dark = (palette) => ({
  roles: roles(palette),
  gray: {
    anchors: {
      "surface-0": deepen(palette.surface, DARK.page),
      "surface-3": deepen(palette.surface, DARK.menu),
      "text-primary": palette.fg,
      "text-muted": deepen(palette.fg, DARK.muted)
    }
  }
});
const light = (palette) => ({
  roles: roles(palette),
  gray: { anchors: { "surface-0": deepen(palette.surface, LIGHT.page), "text-primary": palette.fg, "text-muted": deepen(palette.muted, LIGHT.muted) } }
});
const anchorsOf = (skin) => skin.app ?? { dark: dark(skin.palette).gray.anchors, light: light(skin.light ?? toLight(skin.palette)).gray.anchors };
const OVER_SCENE = 0.25;
const lifted = (ground) => {
  const [dim, text] = [ground["text-muted"], ground["text-primary"]];
  return dim === undefined || text === undefined ? ground : { ...ground, "text-muted": between(dim, text, OVER_SCENE) };
};
const sceneAnchorsOf = (skin) => {
  const own = anchorsOf(skin);
  return { dark: lifted(own.dark), light: lifted(own.light) };
};
const made = new Map;
const MADE_MAX = 16;
function appColors(skin, isOverScene = false) {
  const key = JSON.stringify([skin.label, skin.palette, skin.light, skin.app, isOverScene]);
  if (!made.has(key)) {
    if (made.size >= MADE_MAX)
      made.clear();
    made.set(key, colorsOf(skin, isOverScene));
  }
  return made.get(key);
}
function colorsOf(skin, isOverScene) {
  try {
    const plain = { dark: dark(skin.palette), light: light(skin.light ?? toLight(skin.palette)) };
    const anchors = isOverScene ? sceneAnchorsOf(skin) : anchorsOf(skin);
    const own = { dark: { ...plain.dark, gray: { anchors: anchors.dark } }, light: { ...plain.light, gray: { anchors: anchors.light } } };
    const { theme, problems } = makeColors({ label: skin.label, ...own });
    return problems.some((line) => line.startsWith(UNPAINTED)) ? undefined : theme;
  } catch {
    return;
  }
}
const SKY_SCENE = "modz-sky";
const SKY_GLASS = { blur: 0, opacity: 0.78 };
const WORLD_SCENE = "modz-world";
const WORLD_GLASS = { blur: 0, opacity: 0.5 };
const SURFACE_1 = { dark: "gray-850", light: "gray-10" };
const pagesOf = (colors) => {
  const inputs = colors?.inputs;
  const page = (scheme) => {
    const value = inputs?.[scheme]?.[SURFACE_1[scheme]];
    return typeof value === "string" ? value : undefined;
  };
  return { dark: page("dark"), light: page("light") };
};
const groundOfSkin = (skin, colors = appColors(skin)) => skyGroundOf(sceneAnchorsOf(skin), { muted: skin.palette.muted, pages: pagesOf(colors) }, WORLD_GLASS.opacity);
function backdropOf({ isSky, isWorld }) {
  if (isWorld)
    return { scene: WORLD_SCENE, glass: WORLD_GLASS };
  return isSky ? { scene: SKY_SCENE, glass: SKY_GLASS } : undefined;
}
function appPainter() {
  let isPainted = false;
  return {
    paint: async (theme, ask) => {
      const { skin } = ask;
      const backdrop = backdropOf(ask);
      const colors = skin === undefined ? undefined : appColors(skin, backdrop !== undefined);
      const look = {
        ...colors === undefined ? {} : { colors },
        ...backdrop === undefined ? {} : { backdrop }
      };
      if (Object.keys(look).length > 0) {
        await theme.set(look);
        isPainted = true;
      } else if (isPainted) {
        isPainted = false;
        await theme.clear();
      }
      return skin === undefined || colors !== undefined;
    }
  };
}

const TURTLE = ["   .----.", " _/_\\__/_\\_(°>", '   "    "'];
const KOI_RIGHT = ["~><((((°>"];
const KOI_LEFT = ["<°))))><~"];
const JELLY = [' .-""-.', "(______)", " ) ) ) ", " ( ( ( "];
const JELLY_SMALL = [" .-.", "(___)", " )|("];
const BOAT = ["   |\\", " __|_\\__", " \\_____/"];
const MOON = ['  .-""""-.', " /    °   \\", "|  °       |", " \\      ° /", "  '-....-'"];
const CLOUD = ["    .--.", "  .(    )-.", " (___.__)__)"];
const CLOUD_SMALL = [" .-(  )-.", "(___.___)"];
const SCENES = [
  {
    name: "honu-lagoon",
    label: "Honu Lagoon",
    sky: ["#5fd6d6", "#1a8fa6"],
    field: { ramp: " .·:~≈", fill: [0.2, 0.6], colors: ["#c6f5f1", "#0f6f86"], glint: "˚°·", glintColor: "#ffffff", seconds: 48 },
    sprites: [
      { art: TURTLE, color: "#1f5e4a", motion: "right", seconds: 34, at: [[2, 18], [5, 76]] },
      { art: ["><(((°>"], color: "#ffd43b", motion: "right", seconds: 18, at: [[1, 52], [7, 8], [6, 100]] },
      { art: ["<°)))><"], color: "#ff8c69", motion: "left", seconds: 22, at: [[4, 40], [8, 90]] },
      { art: ["✿"], color: "#ff4d6d", motion: "float", seconds: 4, at: [[8, 30], [7, 64], [8, 112]] },
      { art: ["❀"], color: "#fff3c4", motion: "float", seconds: 5, at: [[8, 48], [7, 96]] }
    ]
  },
  {
    name: "koi-pond",
    label: "Koi Pond",
    sky: ["#12474b", "#082224"],
    field: { ramp: " .·~", fill: [0.25, 0.45], colors: ["#3a8f88", "#14504c"], glint: "·", glintColor: "#9fe3d6", seconds: 60 },
    sprites: [
      { art: KOI_RIGHT, color: "#ff7a3d", motion: "right", seconds: 28, at: [[2, 20], [6, 70]] },
      { art: KOI_LEFT, color: "#f4efe6", motion: "left", seconds: 32, at: [[4, 90], [7, 30]] },
      { art: KOI_RIGHT, color: "#e84a3a", motion: "right", seconds: 38, at: [[8, 100]] },
      { art: ["(_@_)"], color: "#5fae5a", motion: "float", seconds: 6, at: [[1, 8], [5, 46], [8, 84]] },
      { art: ["✿"], color: "#ff9fc4", motion: "float", seconds: 5, at: [[1, 10], [5, 48]] }
    ]
  },
  {
    name: "jellyfish",
    label: "Jellyfish",
    sky: ["#1b1f4b", "#070a22"],
    field: { ramp: " .·:", fill: [0.15, 0.4], colors: ["#5a63b8", "#262b6a"], glint: "˚°", glintColor: "#c9b6ff", seconds: 70 },
    sprites: [
      { art: JELLY, color: "#ff9bd2", motion: "rise", seconds: 26, at: [[2, 14], [6, 74]] },
      { art: JELLY, color: "#9be8ff", motion: "rise", seconds: 32, at: [[8, 44], [0, 104]] },
      { art: JELLY_SMALL, color: "#c7a6ff", motion: "rise", seconds: 20, at: [[4, 30], [1, 60], [7, 92]] }
    ]
  },
  {
    name: "paper-boats",
    label: "Paper Boats",
    sky: ["#f6d8c8", "#9ec9d9"],
    field: { ramp: " .-~≈", fill: [-0.4, 0.75], colors: ["#f2c4ae", "#4f88a3"], glint: "·", glintColor: "#ffffff", seconds: 54 },
    sprites: [
      { art: BOAT, color: "#ffffff", motion: "right", seconds: 44, at: [[4, 10], [5, 70]] },
      { art: BOAT, color: "#ffd1dc", motion: "right", seconds: 56, at: [[5, 40]] },
      { art: ["~v~"], color: "#7a6a73", motion: "left", seconds: 30, at: [[0, 60], [1, 100]] }
    ]
  },
  {
    name: "fireflies",
    label: "Fireflies",
    sky: ["#0d1a14", "#04090a"],
    field: { ramp: ` .,'"|`, fill: [-0.5, 0.85], colors: ["#1d3a2a", "#3b6e45"], glint: "", glintColor: "#000000", seconds: 80 },
    sprites: [
      {
        art: ["•"],
        color: "#e6ff7a",
        motion: "blink",
        seconds: 4,
        glows: true,
        at: [[1, 8], [3, 22], [0, 37], [5, 46], [2, 58], [4, 69], [1, 81], [6, 90], [3, 101], [0, 112], [5, 15], [2, 95]]
      },
      { art: ["·"], color: "#fff7b0", motion: "blink", seconds: 3, glows: true, at: [[2, 30], [4, 52], [1, 74], [3, 86], [6, 64]] }
    ]
  },
  {
    name: "moonlit",
    label: "Moonlit",
    sky: ["#141a3a", "#0a0e22"],
    field: { ramp: " .-~≈", fill: [-0.45, 0.65], colors: ["#3a4a8a", "#1f2a5c"], glint: "·˚", glintColor: "#e8e6ff", seconds: 64 },
    sprites: [
      { art: MOON, color: "#f3eecd", motion: "still", seconds: 1, glows: true, at: [[0, 90]] },
      { art: ["+"], color: "#fffbe0", motion: "blink", seconds: 5, glows: true, at: [[0, 8], [1, 24], [0, 41], [2, 57], [1, 73], [0, 112]] },
      { art: ["·"], color: "#fffbe0", motion: "blink", seconds: 3, at: [[1, 15], [0, 33], [2, 48], [1, 66], [2, 84], [1, 118]] }
    ]
  },
  {
    name: "cloud-drift",
    label: "Cloud Drift",
    sky: ["#8ccbf2", "#e6f4fb"],
    field: { ramp: " ·", fill: [0.05, 0.12], colors: ["#ffffff", "#ffffff"], glint: "", glintColor: "#000000", seconds: 90 },
    sprites: [
      { art: CLOUD, color: "#ffffff", motion: "right", seconds: 70, at: [[0, 10], [4, 64]] },
      { art: CLOUD_SMALL, color: "#f4fbff", motion: "right", seconds: 90, at: [[2, 38], [6, 100]] },
      { art: ["^v^"], color: "#4a5a6a", motion: "left", seconds: 26, at: [[1, 80], [3, 30]] }
    ]
  },
  {
    name: "ember",
    label: "Ember",
    sky: ["#2a1710", "#120a07"],
    field: { ramp: " .:;", fill: [0.1, 0.45], colors: ["#5a2e1c", "#8a4527"], glint: "*+·", glintColor: "#ff9a5a", seconds: 50 },
    sprites: [
      { art: ["*"], color: "#ff8a4c", motion: "rise", seconds: 9, glows: true, at: [[2, 12], [6, 28], [4, 44], [8, 60], [1, 76], [5, 92], [7, 108]] },
      { art: ["'"], color: "#ffc38a", motion: "rise", seconds: 7, glows: true, at: [[3, 20], [7, 52], [0, 84], [5, 116]] }
    ]
  }
];
const SCENE_NAMES = SCENES.map((scene) => scene.name);
const sceneNamed = (name) => SCENES.find((scene) => scene.name === name);
function nextScene(name) {
  const cycle = [...SCENE_NAMES, "off"];
  return cycle[(cycle.indexOf(name) + 1) % cycle.length] ?? "off";
}

let current$1 = "en";
const langOf$1 = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang$1(value) {
  current$1 = langOf$1(value);
  return current$1;
}
const lang = () => current$1;
const pick$2 = (table) => table[current$1];
const upper = (text) => text.toLocaleUpperCase(current$1);

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const EN$3 = {
  command: "Open the look settings (skin), or /skin <name | list | off>",
  usage: (head) => `write it as: /skin ${head} on|off`,
  iconsUsage: "write it as: /skin icons unicode|ascii",
  sceneUsage: (names) => `write it as: /skin scene ${[...names, "off"].join("|")}`,
  sceneAlt: (label) => `${label}, a living scene`,
  unknown: (head) => `no look called "${head}". /skin list shows them all`,
  skinOff: "look off",
  replyWidth: (columns) => `reply width: ${count(columns, "column", "columns")}`,
  folderPinned: "this folder: pinned",
  folderFollows: "this folder: follows the default",
  pin: "this folder keeps its own look",
  unpin: (skin) => `this folder follows the default: ${skin}`,
  share: (skin) => `default look: ${skin}`,
  light: "light",
  dark: "dark",
  settingsTitle: "Look",
  galleryTitle: "Look gallery",
  galleryEmpty: "The gallery shows a look. Pick one with /skin first.",
  settingsElsewhere: "Open the look settings in the terminal or the desktop app.",
  compactFailed: (why) => `Could not summarize the chat (compact): ${why}`,
  copied: "Copied",
  notCopied: "Could not copy here",
  copy: "Copy",
  fileGone: (path) => `${path} is no longer there`,
  fileNotOpened: (path) => `Could not open ${path}`,
  moreLines: (n) => `${count(n, "more line", "more lines")}`,
  lineAt: (n) => `line ${n}`,
  code: "code",
  lines: (n) => count(n, "line", "lines"),
  linesHidden: (n) => `… ${count(n, "line", "lines")} hidden`,
  inPlace: (what, where) => `${what} in ${where}`,
  kinds: { read: "Read", write: "Edit", run: "Run", search: "Search", web: "Web", mcp: "MCP", other: "Other" },
  newFile: "new file",
  output: "Output",
  noOutput: "no output",
  stopped: "stopped",
  timedOut: "timed out",
  failed: "error",
  ok: "ok",
  context: "memory",
  fiveHour: "5h",
  sevenDay: "week",
  percent: (n) => `${n}%`,
  contextFull: (n) => `Chat memory ${n}% full`,
  compact: "Summarize",
  tools: (n) => count(n, "tool", "tools"),
  samplePrompt: "add rate limiting to the hub api",
  weatherNudge: "Should the sky behind the chat follow the real weather? Answer once in the look settings (/skin, Customise › Place and weather), or /skin weather on|off.",
  weatherSet: (isOn) => isOn ? "weather on: the sky follows the real weather" : "weather off: the sky keeps the time of day only",
  placeUsage: "write it as: /skin place <city>, or /skin place auto",
  placeSet: (name) => `place: ${name}`,
  placeAuto: (city) => city === undefined ? "place: automatic" : `place: automatic (${city})`,
  placeUnknown: (name) => `no place called “${name}” was found; the place stays as it was`,
  placeUnreached: "the city could not be looked up: no connection; the place stays as it was",
  appUnfit: (skin) => `${skin} has colours too close to read across the app, so the app keeps its own`,
  off: "Off",
  slots: { user: "Accent", fg: "Text", muted: "Quiet text", surface: "Table header", zebra: "Striped row", ok: "Done", err: "Failed", warn: "Stopped", read: "Reading", write: "Editing", run: "Commands", search: "Searching", web: "Web", mcp: "Connected service", other: "Other" }
};
const TR$3 = {
  command: "Görünüm ayarlarını (skin) aç ya da /skin <ad | list | off>",
  usage: (head) => `şöyle yazılır: /skin ${head} on|off`,
  iconsUsage: "şöyle yazılır: /skin icons unicode|ascii",
  sceneUsage: (names) => `şöyle yazılır: /skin scene ${[...names, "off"].join("|")}`,
  sceneAlt: (label) => `${label}, canlı bir sahne`,
  unknown: (head) => `"${head}" adında bir görünüm yok. /skin list hepsini gösterir`,
  skinOff: "görünüm kapalı",
  replyWidth: (columns) => `yanıt genişliği: ${columns} sütun`,
  folderPinned: "bu klasör: sabitlendi",
  folderFollows: "bu klasör: varsayılanı izler",
  pin: "bu klasör kendi görünümünü korur",
  unpin: (skin) => `bu klasör varsayılanı izler: ${skin}`,
  share: (skin) => `varsayılan görünüm: ${skin}`,
  light: "açık",
  dark: "koyu",
  settingsTitle: "Görünüm",
  galleryTitle: "Görünüm galerisi",
  galleryEmpty: "Galeri bir görünüm gösterir. Önce /skin ile birini seç.",
  settingsElsewhere: "Görünüm ayarlarını terminalde ya da masaüstü uygulamasında aç.",
  compactFailed: (why) => `Sohbet özetlenemedi (compact): ${why}`,
  copied: "Kopyalandı",
  notCopied: "Burada kopyalanamadı",
  copy: "Kopyala",
  fileGone: (path) => `${path} artık yok`,
  fileNotOpened: (path) => `${path} açılamadı`,
  moreLines: (n) => `${n} satır daha`,
  lineAt: (n) => `satır ${n}`,
  code: "kod",
  lines: (n) => `${n} satır`,
  linesHidden: (n) => `… ${n} satır gizlendi`,
  inPlace: (what, where) => `${what} (${where} içinde)`,
  kinds: { read: "Okuma", write: "Değişiklik", run: "Komut", search: "Arama", web: "İnternet", mcp: "Servis", other: "Diğer" },
  newFile: "yeni dosya",
  output: "Çıktı",
  noOutput: "çıktı yok",
  stopped: "durduruldu",
  timedOut: "zaman aşımı",
  failed: "hata",
  ok: "tamam",
  context: "hafıza",
  fiveHour: "5sa",
  sevenDay: "hafta",
  percent: (n) => `%${n}`,
  contextFull: (n) => `Sohbet hafızası %${n} dolu`,
  compact: "Özetle",
  tools: (n) => `${n} araç`,
  samplePrompt: "hub api'ye hız sınırı ekle",
  weatherNudge: "Sohbetin arkasındaki gökyüzü gerçek havayı izlesin mi? Bir kez cevapla: görünüm ayarları (/skin, Özelleştir › Yer ve hava) ya da /skin weather on|off.",
  weatherSet: (isOn) => isOn ? "hava açık: gökyüzü gerçek havayı izliyor" : "hava kapalı: gökyüzü yalnızca günün saatini izliyor",
  placeUsage: "şöyle yazılır: /skin place <şehir> ya da /skin place auto",
  placeSet: (name) => `yer: ${name}`,
  placeAuto: (city) => city === undefined ? "yer: otomatik" : `yer: otomatik (${city})`,
  placeUnknown: (name) => `“${name}” adında bir yer bulunamadı; yer değişmedi`,
  placeUnreached: "şehir aranamadı: bağlantı yok; yer değişmedi",
  appUnfit: (skin) => `${skin} renkleri uygulamanın tamamında okunmayacak kadar yakın; uygulama kendi renklerinde kaldı`,
  off: "Kapalı",
  slots: { user: "Vurgu", fg: "Yazı", muted: "Soluk yazı", surface: "Tablo başlığı", zebra: "Çizgili satır", ok: "Bitti", err: "Hata", warn: "Durduruldu", read: "Okuma", write: "Düzenleme", run: "Komut", search: "Arama", web: "İnternet", mcp: "Bağlı servis", other: "Diğer" }
};
const say$1 = () => pick$2({ en: EN$3, tr: TR$3 });

const DEFAULT_PREFS = {
  skin: "tidemark",
  icons: "unicode",
  rail: true,
  tables: false,
  links: true,
  shimmer: true,
  band: false,
  clipOutput: false,
  app: false,
  sky: false,
  world: false,
  scene: "off"
};
const TOGGLES = {
  rail: "rail",
  tables: "tables",
  links: "links",
  shimmer: "shimmer",
  band: "band",
  clip: "clipOutput",
  app: "app",
  sky: "sky",
  world: "world"
};
const flagOr = (value, fallback) => typeof value === "boolean" ? value : fallback;
function parsePrefs(raw, names) {
  const saved = typeof raw === "object" && raw !== null ? raw : {};
  const skin = saved.skin;
  return {
    skin: typeof skin === "string" && (skin === "off" || names.includes(skin)) ? skin : DEFAULT_PREFS.skin,
    icons: saved.icons === "ascii" ? "ascii" : "unicode",
    rail: flagOr(saved.rail, DEFAULT_PREFS.rail),
    tables: flagOr(saved.tables, DEFAULT_PREFS.tables),
    links: flagOr(saved.links, DEFAULT_PREFS.links),
    shimmer: flagOr(saved.shimmer, DEFAULT_PREFS.shimmer),
    band: flagOr(saved.band, DEFAULT_PREFS.band),
    clipOutput: flagOr(saved.clipOutput, DEFAULT_PREFS.clipOutput),
    app: flagOr(saved.app, DEFAULT_PREFS.app),
    sky: flagOr(saved.sky, DEFAULT_PREFS.sky),
    world: flagOr(saved.world, DEFAULT_PREFS.world),
    scene: typeof saved.scene === "string" && SCENE_NAMES.includes(saved.scene) ? saved.scene : DEFAULT_PREFS.scene
  };
}
const changed = (prefs, message) => ({ prefs, message, channel: "toast" });
const refused = (prefs, message) => ({ prefs, message, channel: "row" });
const onOff$1 = (on) => on ? "on" : "off";
const listing = (current, names) => [
  ...names.map((name) => `${name === current.skin ? "●" : "○"} ${name}`),
  `${current.skin === "off" ? "●" : "○"} off`,
  [
    `icons ${current.icons}`,
    `rail ${onOff$1(current.rail)}`,
    `tables ${onOff$1(current.tables)}`,
    `links ${onOff$1(current.links)}`,
    `shimmer ${onOff$1(current.shimmer)}`,
    `band ${onOff$1(current.band)}`,
    `clip ${onOff$1(current.clipOutput)}`,
    `app ${onOff$1(current.app)}`,
    `sky ${onOff$1(current.sky)}`,
    `world ${onOff$1(current.world)}`,
    `scene ${current.scene}`
  ].join(" · ")
].join(`
`);
const isToggle = (word) => Object.hasOwn(TOGGLES, word);
function runSkinCommand(args, current, names) {
  const [head = "", value] = args.trim().toLowerCase().split(/\s+/);
  if (isToggle(head)) {
    const field = TOGGLES[head];
    return value === "on" || value === "off" ? changed({ ...current, [field]: value === "on" }, `${head} ${value}`) : refused(current, say$1().usage(head));
  }
  switch (head) {
    case "list":
      return refused(current, listing(current, names));
    case "off":
    case "default":
    case "stock":
      return changed({ ...current, skin: "off" }, say$1().skinOff);
    case "on":
      return current.skin === "off" ? changed({ ...current, skin: DEFAULT_PREFS.skin }, `skin: ${DEFAULT_PREFS.skin}`) : changed(current, `skin: ${current.skin}`);
    case "icons":
      return value === "unicode" || value === "ascii" ? changed({ ...current, icons: value }, `icons: ${value}`) : refused(current, say$1().iconsUsage);
    case "scene":
      return value !== undefined && (value === "off" || SCENE_NAMES.includes(value)) ? changed({ ...current, scene: value }, `scene: ${value}`) : refused(current, say$1().sceneUsage(SCENE_NAMES));
    default:
      return names.includes(head) ? changed({ ...current, skin: head }, `skin: ${head}`) : refused(current, say$1().unknown(head));
  }
}
function rowReply(message, { args, isPinned, columns }) {
  if (args.trim() !== "list") {
    return message;
  }
  const width = columns === undefined ? "" : `
${say$1().replyWidth(columns)}`;
  const folder = isPinned ? say$1().folderPinned : say$1().folderFollows;
  return `${message}
${folder}${width}`;
}

const skin$7 = {
  name: "catppuccin",
  label: "Catppuccin Mocha",
  palette: {
    read: "#89dceb",
    write: "#fab387",
    run: "#f9e2af",
    search: "#cba6f7",
    web: "#74c7ec",
    mcp: "#94e2d5",
    other: "#bac2de",
    user: "#cba6f7",
    fg: "#cdd6f4",
    muted: "#7f849c",
    surface: "#252536",
    zebra: "#232334",
    ok: "#a6e3a1",
    err: "#f38ba8",
    warn: "#f9e2af"
  },
  spinner: ["Purring", "Napping", "Pouncing", "Kneading", "Stretching", "Nuzzling"],
  done: ["Pounced", "Purred", "Napped", "Curled up"]
};

const skin$6 = {
  name: "dracula",
  label: "Dracula",
  palette: {
    read: "#8be9fd",
    write: "#ffb86c",
    run: "#f1fa8c",
    search: "#bd93f9",
    web: "#ff79c6",
    mcp: "#50fa7b",
    other: "#f8f8f2",
    user: "#bd93f9",
    fg: "#f8f8f2",
    muted: "#6272a4",
    surface: "#2b2d3a",
    zebra: "#2a2c37",
    ok: "#50fa7b",
    err: "#ff5555",
    warn: "#f1fa8c"
  },
  spinner: ["Brooding", "Haunting", "Conjuring", "Lurking", "Scheming", "Unliving"],
  done: ["Risen", "Conjured", "Bitten", "Vanquished"]
};

const skin$5 = {
  name: "gruvbox",
  label: "Gruvbox",
  palette: {
    read: "#83a598",
    write: "#fe8019",
    run: "#b8bb26",
    search: "#d3869b",
    web: "#8ec07c",
    mcp: "#fabd2f",
    other: "#ebdbb2",
    user: "#fabd2f",
    fg: "#ebdbb2",
    muted: "#928374",
    surface: "#32302f",
    zebra: "#2f2c2a",
    ok: "#b8bb26",
    err: "#fb4934",
    warn: "#fe8019"
  },
  spinner: ["Brewing", "Roasting", "Simmering", "Toasting", "Percolating", "Kindling"],
  done: ["Brewed", "Roasted", "Toasted", "Served"]
};

const skin$4 = {
  name: "mono",
  label: "Monochrome",
  palette: {
    read: "#9e9e9e",
    write: "#e0e0e0",
    run: "#bdbdbd",
    search: "#9e9e9e",
    web: "#9e9e9e",
    mcp: "#9e9e9e",
    other: "#9e9e9e",
    user: "#e0e0e0",
    fg: "#e0e0e0",
    muted: "#7a7a7a",
    surface: "#262626",
    zebra: "#222222",
    ok: "#e0e0e0",
    err: "#ffffff",
    warn: "#bdbdbd"
  },
  spinner: ["Working", "Thinking", "Reading", "Writing", "Checking"],
  done: ["Done", "Finished", "Completed"]
};

const skin$3 = {
  name: "noir",
  label: "Noir",
  palette: {
    read: "#ededed",
    write: "#ededed",
    run: "#ededed",
    search: "#ededed",
    web: "#ededed",
    mcp: "#ededed",
    other: "#ededed",
    user: "#f5f5f5",
    fg: "#ededed",
    muted: "#8c8c8c",
    surface: "#151515",
    zebra: "#1c1c1c",
    ok: "#ededed",
    err: "#f87171",
    warn: "#a3a3a3"
  },
  light: {
    read: "#111111",
    write: "#111111",
    run: "#111111",
    search: "#111111",
    web: "#111111",
    mcp: "#111111",
    other: "#111111",
    user: "#111111",
    fg: "#151515",
    muted: "#6b6b6b",
    surface: "#ffffff",
    zebra: "#f2f2f2",
    ok: "#151515",
    err: "#c42b2b",
    warn: "#6b6b6b"
  },
  spinner: ["Thinking", "Working", "Composing", "Considering", "Weighing"],
  done: ["Done", "Finished", "Settled"]
};

const skin$2 = {
  name: "nord",
  label: "Nord",
  palette: {
    read: "#8fbcbb",
    write: "#d08770",
    run: "#ebcb8b",
    search: "#b48ead",
    web: "#5e81ac",
    mcp: "#88c0d0",
    other: "#d8dee9",
    user: "#88c0d0",
    fg: "#e5e9f0",
    muted: "#7b88a1",
    surface: "#3b4252",
    zebra: "#353b49",
    ok: "#a3be8c",
    err: "#bf616a",
    warn: "#ebcb8b"
  },
  spinner: ["Drifting", "Frosting", "Chilling", "Thawing", "Skiing", "Gliding"],
  done: ["Frozen", "Thawed", "Charted", "Crossed"]
};

const skin$1 = {
  name: "tidemark",
  label: "Tidemark",
  palette: {
    read: "#7fb6e8",
    write: "#e58a5f",
    run: "#b19cf3",
    search: "#7fb6e8",
    web: "#e07bc0",
    mcp: "#6fc593",
    other: "#c2beb4",
    user: "#e58a5f",
    fg: "#f0eee8",
    muted: "#8e8a80",
    surface: "#1f1f1c",
    zebra: "#1a1a18",
    ok: "#6fc593",
    err: "#f2727f",
    warn: "#e9b949"
  },
  light: {
    read: "#23629c",
    write: "#9c4423",
    run: "#6243c4",
    search: "#23629c",
    web: "#a2317b",
    mcp: "#1f6c42",
    other: "#4f4b44",
    user: "#9c4423",
    fg: "#1c1b19",
    muted: "#77726a",
    surface: "#f6f4ef",
    zebra: "#faf8f3",
    ok: "#1f6c42",
    err: "#b32336",
    warn: "#7f5800"
  },
  app: {
    dark: { "surface-0": "#0e0d12", "surface-1": "#14131a", "surface-2": "#1c1a24", "surface-3": "#23212d", "text-primary": "#ece8e1", "text-secondary": "#bfb9c4", "text-muted": "#958fa2" },
    light: { "surface-0": "#f4f2ec", "surface-1": "#f9f7f2", "surface-2": "#fdfcf9", "text-primary": "#1c1b19", "text-secondary": "#4f4b44", "text-muted": "#6b665e" }
  },
  get spinner() {
    return pick$2({ en: ["Working", "Weighing", "Weaving", "Writing", "Trying"], tr: ["Düşünüyor", "Tartıyor", "Örüyor", "Yazıyor", "Deniyor"] });
  },
  get done() {
    return pick$2({ en: ["Done", "Finished", "Settled"], tr: ["Bitti", "Tamamlandı", "Yerleşti"] });
  }
};

const skin = {
  name: "tokyo-night",
  label: "Tokyo Night",
  palette: {
    read: "#7dcfff",
    write: "#ff9e64",
    run: "#e0af68",
    search: "#bb9af7",
    web: "#7aa2f7",
    mcp: "#73daca",
    other: "#a9b1d6",
    user: "#7aa2f7",
    fg: "#c0caf5",
    muted: "#737aa2",
    surface: "#1f2335",
    zebra: "#1d2030",
    ok: "#9ece6a",
    err: "#f7768e",
    warn: "#e0af68"
  },
  spinner: ["Neon-ing", "Drizzling", "Glowing", "Wiring", "Night-driving", "Rain-checking"],
  done: ["Lit up", "Wired", "Shipped", "Landed"]
};

const SKINS = [skin$1, skin$3, skin, skin$6, skin$2, skin$5, skin$7, skin$4];

const SLOTS = [
  "user",
  "fg",
  "muted",
  "surface",
  "zebra",
  "ok",
  "err",
  "warn",
  "read",
  "write",
  "run",
  "search",
  "web",
  "mcp",
  "other"
];
const SLOT_HELP = {
  user: "accent: the rail, your prompt marker, the spinner",
  fg: "body text",
  muted: "secondary text: commands, paths, timings",
  surface: "band behind a table header",
  zebra: "every other table row; keep it a step off the background",
  ok: "a finished call",
  err: "a failed call",
  warn: "an interrupted call",
  read: "Read",
  write: "Edit and Write",
  run: "Bash and PowerShell",
  search: "Glob and Grep",
  web: "WebFetch and WebSearch",
  mcp: "MCP tools",
  other: "anything else in a group"
};
const HEX$1 = /^#[0-9a-f]{6}$/i;
const NAME = /^[a-z0-9][a-z0-9-]{0,31}$/;
const MAX_WORDS = 12;
const MAX_WORD = 24;
const builtIn = (name) => SKINS.find((skin) => skin.name === name);
const skinNames = (custom) => [
  ...SKINS.map((skin) => skin.name),
  ...Object.keys(custom).filter((name) => builtIn(name) === undefined)
];
function resolveSkin(name, custom) {
  const own = builtIn(name);
  if (own !== undefined) {
    return own;
  }
  const made = custom[name];
  const base = made === undefined ? undefined : builtIn(made.base) ?? SKINS[0];
  if (made === undefined || base === undefined) {
    return;
  }
  return {
    name: made.name,
    label: made.label,
    palette: { ...base.palette, ...made.palette },
    spinner: made.spinner.length > 0 ? made.spinner : base.spinner,
    done: made.done.length > 0 ? made.done : base.done
  };
}
function words(value, field, fallback) {
  if (value === undefined) {
    return fallback;
  }
  const valid = Array.isArray(value) && value.length <= MAX_WORDS && value.every((word) => typeof word === "string" && word.trim() !== "" && word.length <= MAX_WORD);
  return valid ? value.map((word) => word.trim()) : `${field} must be up to ${MAX_WORDS} words of 1-${MAX_WORD} characters`;
}
function palette(value, fallback) {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return 'palette must be an object of slot: "#rrggbb"';
  }
  const entries = Object.entries(value);
  const bad = entries.filter(([slot, hex]) => !SLOTS.includes(slot) || typeof hex !== "string" || !HEX$1.test(hex));
  if (bad.length > 0) {
    return `bad palette entries: ${bad.map(([slot]) => slot).join(", ")}. Slots: ${SLOTS.join(", ")}; values #rrggbb`;
  }
  return { ...fallback, ...Object.fromEntries(entries.map(([slot, hex]) => [slot, hex.toLowerCase()])) };
}
function buildCustom(draft, existing) {
  const name = typeof draft.name === "string" ? draft.name.trim().toLowerCase() : "";
  if (!NAME.test(name)) {
    return "name must be 1-32 lowercase letters, digits or hyphens";
  }
  if (builtIn(name) !== undefined || name === "off") {
    return `"${name}" is taken by a built-in skin; pick another name`;
  }
  const base = typeof draft.base === "string" ? draft.base : existing?.base ?? SKINS[0]?.name ?? "";
  if (builtIn(base) === undefined) {
    return `base must be one of ${SKINS.map((skin) => skin.name).join(", ")}`;
  }
  const label = typeof draft.label === "string" && draft.label.trim() !== "" ? draft.label.trim().slice(0, 32) : existing?.label ?? name;
  const colours = palette(draft.palette, existing?.palette ?? {});
  const spinner = words(draft.spinner, "spinner", existing?.spinner ?? []);
  const done = words(draft.done, "done", existing?.done ?? []);
  for (const result of [colours, spinner, done]) {
    if (typeof result === "string") {
      return result;
    }
  }
  return {
    name,
    label,
    base,
    palette: colours,
    spinner,
    done
  };
}
function withSlot(current, custom, { slot, hex }) {
  if (!HEX$1.test(hex)) {
    return "use a colour like #7aa2f7";
  }
  const made = custom[current];
  const name = made === undefined ? `my-${current}` : current;
  const base = made?.base ?? current;
  const skin = buildCustom({ name, base, label: made?.label ?? `My ${current}`, palette: { [slot]: hex } }, custom[name]);
  return typeof skin === "string" ? skin : { name, skin };
}

const prefsAtom$1 = atom({ plugin: "skins", key: "prefs" }, DEFAULT_PREFS);
const customAtom$1 = atom({ plugin: "skins", key: "custom" }, {});
const groundAtom = atom({ plugin: "skins", key: "ground" }, null);
const painter = appPainter();
async function paint($, prefs, isAsked) {
  const theme = {
    set: (look) => $.theme.set(look),
    clear: () => $.theme.clear()
  };
  const skin = prefs.app ? resolveSkin(prefs.skin, await read$1($, customAtom$1)) : undefined;
  const colors = skin === undefined ? undefined : appColors(skin);
  const ground = skin !== undefined && colors !== undefined ? groundOfSkin(skin, colors) : null;
  try {
    if (JSON.stringify(await read$1($, groundAtom)) !== JSON.stringify(ground))
      await update($, groundAtom, () => ground);
    const isFit = await painter.paint(theme, { skin, isSky: prefs.sky, isWorld: prefs.world });
    if (!isFit && isAsked)
      $.ui.toast(say$1().appUnfit(prefs.skin));
  } catch (error) {
    $.ui.log(`skins: app colours not set: ${String(error)}`, { to: "debug" });
  }
}
async function afterPress($) {
  forgetActive($);
  await paint($, await read$1($, prefsAtom$1), true);
}
const repaint = async ($) => paint($, await read$1($, prefsAtom$1), false);
function onAppLook(on) {
  on("state.set", { plugin: "skins", key: "prefs" }, async ($, e, next) => {
    const done = await next(e);
    await paint($, e.value, true);
    return done;
  });
  on("session.compact", async ($, e, next) => {
    const done = await next(e);
    await repaint($);
    return done;
  });
  on("theme.clear", async ($, e, next) => {
    const done = await next(e);
    const prefs = await read$1($, prefsAtom$1);
    if (prefs.app || prefs.sky || prefs.world)
      await paint($, prefs, false);
    return done;
  });
}

const DESIGN_TOOL = {
  name: "design",
  description: [
    "Design, change and apply skins: the skins mod restyles this transcript, and changes show at once.",
    'Call {"action":"show"} first: the current skin, every slot with what it paints, the names in use.',
    '"save": name (lowercase, hyphens), base (built-in skin to start from), palette ({slot: "#rrggbb"}, changed slots',
    'only), spinner (gerunds, like "Brewing"), done (past tense, like "Brewed"), apply (default true).',
    '"apply" switches skin by name; "delete" removes a made one.',
    '"settings" (booleans): rail, tables, links, shimmer, band, clip, app (colours the whole desktop app), sky (moving',
    'sky behind the chat), world (sky and land there); icons "unicode" or "ascii".',
    "Keep fg and muted readable on a dark background; surface and zebra one small step off it."
  ].join(" "),
  inputSchema: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["show", "save", "apply", "delete", "settings"] },
      name: { type: "string" },
      label: { type: "string" },
      base: { type: "string", enum: SKINS.map((skin) => skin.name) },
      palette: { type: "object", additionalProperties: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" } },
      spinner: { type: "array", items: { type: "string" }, maxItems: 12 },
      done: { type: "array", items: { type: "string" }, maxItems: 12 },
      apply: { type: "boolean" },
      settings: {
        type: "object",
        properties: {
          rail: { type: "boolean" },
          tables: { type: "boolean" },
          links: { type: "boolean" },
          shimmer: { type: "boolean" },
          band: { type: "boolean" },
          clip: { type: "boolean" },
          app: { type: "boolean" },
          sky: { type: "boolean" },
          world: { type: "boolean" },
          icons: { type: "string", enum: ["unicode", "ascii"] }
        }
      }
    },
    required: ["action"]
  },
  isDeferred: true,
  searchHint: "skin theme colours palette spinner restyle transcript"
};
const DESIGN = `mcp__skins__${DESIGN_TOOL.name}`;
const fail = (state, text) => ({ text, state, isError: true });
const ok = (state, text) => ({ text, state, isError: false });
function show(state) {
  const skin = resolveSkin(state.prefs.skin, state.custom);
  return ok(state, JSON.stringify({
    current: state.prefs.skin,
    palette: skin?.palette ?? null,
    spinner: skin?.spinner ?? [],
    done: skin?.done ?? [],
    builtIn: SKINS.map((one) => one.name),
    made: Object.keys(state.custom),
    slots: SLOT_HELP,
    settings: state.prefs
  }));
}
function save(input, state) {
  const name = typeof input.name === "string" ? input.name.trim().toLowerCase() : "";
  const skin = buildCustom(input, state.custom[name]);
  if (typeof skin === "string") {
    return fail(state, skin);
  }
  const custom = { ...state.custom, [skin.name]: skin };
  const prefs = input.apply === false ? state.prefs : { ...state.prefs, skin: skin.name };
  return ok({ prefs, custom }, `saved ${skin.name}${input.apply === false ? "" : " and applied it"}`);
}
function settings(input, state) {
  const asked = typeof input.settings === "object" && input.settings !== null ? input.settings : {};
  const flag = (value, fallback) => typeof value === "boolean" ? value : fallback;
  const icons = asked.icons === "ascii" || asked.icons === "unicode" ? asked.icons : state.prefs.icons;
  const prefs = {
    ...state.prefs,
    rail: flag(asked.rail, state.prefs.rail),
    tables: flag(asked.tables, state.prefs.tables),
    links: flag(asked.links, state.prefs.links),
    shimmer: flag(asked.shimmer, state.prefs.shimmer),
    band: flag(asked.band, state.prefs.band),
    clipOutput: flag(asked.clip, state.prefs.clipOutput),
    app: flag(asked.app, state.prefs.app),
    sky: flag(asked.sky, state.prefs.sky),
    world: flag(asked.world, state.prefs.world),
    icons
  };
  return ok({ ...state, prefs }, `settings: ${JSON.stringify(prefs)}`);
}
function runDesign(raw, state) {
  const input = typeof raw === "object" && raw !== null ? raw : {};
  const name = typeof input.name === "string" ? input.name.trim().toLowerCase() : "";
  switch (input.action) {
    case "show":
      return show(state);
    case "save":
      return save(input, state);
    case "apply":
      return skinNames(state.custom).includes(name) ? ok({ ...state, prefs: { ...state.prefs, skin: name } }, `applied ${name}`) : fail(state, `no skin named "${name}"; show lists them`);
    case "delete": {
      if (state.custom[name] === undefined) {
        return fail(state, `"${name}" is not a made skin; built-in skins cannot be deleted`);
      }
      const custom = Object.fromEntries(Object.entries(state.custom).filter(([key]) => key !== name));
      const prefs = state.prefs.skin === name ? { ...state.prefs, skin: DEFAULT_PREFS.skin } : state.prefs;
      return ok({ prefs, custom }, `deleted ${name}`);
    }
    case "settings":
      return settings(input, state);
    default:
      return fail(state, "action must be show, save, apply, delete or settings");
  }
}

function guarded(signal, draw, cut) {
  if (signal.aborted)
    return Promise.resolve().then(cut);
  return new Promise((resolve, reject) => {
    const stop = () => {
      try {
        resolve(cut());
      } catch (cause) {
        reject(cause);
      }
    };
    signal.addEventListener("abort", stop, { once: true });
    Promise.resolve().then(draw).then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
}
function emptyOf($, e) {
  const { Box } = $.ui.resolve(e);
  return h(Box, null);
}
const passOn = ($, e, next) => next(e);

const HUB_PANE = "skins";
const DETAIL_MAX$1 = 40;
const OFF$1 = "off";
const EMPTY_HUB = { pane: HUB_PANE, detail: "", tone: "idle", at: 0 };
function hubDetail(skin, isLight) {
  const detail = skin === OFF$1 ? say$1().skinOff : `${skin} · ${isLight ? say$1().light : say$1().dark}`;
  return detail.length > DETAIL_MAX$1 ? `${detail.slice(0, DETAIL_MAX$1 - 1)}…` : detail;
}
const isOwnOpen = (value) => typeof value === "object" && value !== null && value.pane === HUB_PANE;

const ICONS = {
  unicode: {
    running: "○",
    ok: "●",
    err: "✕",
    interrupted: "◌",
    done: "◆",
    rail: "┃",
    branch: "─",
    prompt: "▍",
    frames: ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
  },
  ascii: {
    running: "o",
    ok: "*",
    err: "x",
    interrupted: "-",
    done: ">",
    rail: "|",
    branch: "-",
    prompt: ">",
    frames: ["|", "/", "-", "\\"]
  }
};

const lookOf$1 = ({ ui, active, surface, copy, open }) => ({
  ui,
  skin: active.skin,
  icons: ICONS[active.prefs.icons],
  prefs: active.prefs,
  surface,
  ...surface !== "terminal" && ui.Svg !== undefined ? { svg: ui.Svg } : {},
  ...copy === undefined ? {} : { copy },
  ...open === undefined ? {} : { open }
});

const SIZE$1 = (name) => new RegExp(`^<svg\\b[^>]*?\\s${name}="([\\d.]+)"`);
const sizeOf = (source, name) => {
  const found = SIZE$1(name).exec(source);
  return found === null ? undefined : Number(found[1]);
};
function movingSvg(Svg, motion) {
  const seen = new Map;
  return (props) => {
    const nth = seen.get(props.alt) ?? 0;
    seen.set(props.alt, nth + 1);
    const key = `${props.alt}#${nth}`;
    const boxed = { ...props, width: props.width ?? sizeOf(props.source, "width"), height: props.height ?? sizeOf(props.source, "height") };
    return h(Svg, {
      key,
      ...motion.pic(key, boxed)
    });
  };
}
const movingLook = (look, motion) => look.svg === undefined ? look : { ...look, isFramed: true, svg: movingSvg(look.svg, motion) };
function opening(motion, open) {
  motion.reset();
  return open();
}

function parseFolders(raw, names) {
  const saved = typeof raw === "object" && raw !== null ? raw : {};
  return Object.fromEntries(Object.entries(saved).map(([folder, prefs]) => [folder, parsePrefs(prefs, names)]));
}
const prefsFor = (folder, folders, fallback) => (Object.hasOwn(folders, folder) ? folders[folder] : undefined) ?? fallback;
const withFolder = (folders, folder, prefs) => ({ ...folders, [folder]: prefs });
const withoutFolder = (folders, folder) => Object.fromEntries(Object.entries(folders).filter(([name]) => name !== folder));

const BAND_OFF_KEY = "migrated.bandOff";
const TABLES_OFF_KEY = "migrated.tablesOff";
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function offWrites(key, field) {
  const off = (prefs) => isRecord(prefs) ? { ...prefs, [field]: false } : prefs;
  const foldersOff = (folders) => Object.fromEntries(Object.entries(folders).map(([folder, prefs]) => [folder, off(prefs)]));
  return (marker, prefs, folders) => marker === true ? [] : [
    ...isRecord(prefs) ? [["prefs", off(prefs)]] : [],
    ...isRecord(folders) ? [["folders", foldersOff(folders)]] : [],
    [key, true]
  ];
}
const bandOffWrites = offWrites(BAND_OFF_KEY, "band");
const tablesOffWrites = offWrites(TABLES_OFF_KEY, "tables");

const WEATHER_KEY = "weather";
const NUDGED_KEY = "weatherNudged";
const parseWeather = (raw) => raw === "on" || raw === "off" ? raw : "unasked";
async function answerWeather(host, isOn) {
  const answer = isOn ? "on" : "off";
  await host.storeSet(WEATHER_KEY, answer);
  await host.setWeather(answer);
}
function weatherWord(args) {
  const [head, value, ...rest] = args.trim().toLowerCase().split(/\s+/);
  if (head !== WEATHER_KEY)
    return;
  if (rest.length > 0 || value !== "on" && value !== "off")
    return "usage";
  return value === "on";
}
const isNudgeDue = (answer, state) => answer === "unasked" && !state.isNudged && state.surfaces.length > 0;

const PLACE_KEY = "place";
const isWithin = (value, most) => typeof value === "number" && Math.abs(value) <= most;
function parsePlace(raw) {
  const { name, lat, lon } = raw ?? {};
  return typeof name === "string" && name !== "" && isWithin(lat, 90) && isWithin(lon, 180) ? { name, lat, lon } : null;
}
const placeUrl = (city, lang) => `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=${lang}&format=json`;
const bare = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
function placeIn(text, region) {
  let results;
  try {
    results = JSON.parse(text)?.results;
  } catch {
    return null;
  }
  const all = Array.isArray(results) ? results : [];
  const inRegion = ({ country, country_code: code, admin1 }) => region === "" || [country, code, admin1].some((part) => typeof part === "string" && bare(part) === bare(region));
  const found = all.find((one) => parsePlace({ name: one.name, lat: one.latitude, lon: one.longitude }) !== null && inRegion(one));
  return found === undefined ? null : parsePlace({ name: [found.name, found.country].filter((part) => typeof part === "string" && part !== "").join(", "), lat: found.latitude, lon: found.longitude });
}
async function keepPlace(host, place) {
  await host.storeSet(PLACE_KEY, place);
  await host.setPlace(place);
}
const AUTO = ["auto", "otomatik"];
function placeWord(args) {
  const [, head = "", city = ""] = /^\s*(\S+)\s*(.*?)\s*$/s.exec(args) ?? [];
  if (head.toLowerCase() !== PLACE_KEY)
    return;
  return city === "" ? "usage" : AUTO.includes(city.toLowerCase()) ? null : city;
}

async function activeSkin(host) {
  const prefs = await host.prefs();
  const custom = await host.custom();
  const skin = resolveSkin(prefs.skin, custom);
  return skin === undefined ? null : { prefs, skin: forTheme(skin, await host.isLight()), custom };
}
function parseCustom(raw) {
  const saved = typeof raw === "object" && raw !== null ? raw : {};
  return Object.fromEntries(Object.values(saved).map((draft) => buildCustom(draft, undefined)).filter((skin) => typeof skin !== "string").map((skin) => [skin.name, skin]));
}
async function migrateOff(host) {
  for (const [marker, writesOf] of [[BAND_OFF_KEY, bandOffWrites], [TABLES_OFF_KEY, tablesOffWrites]]) {
    const writes = writesOf(await host.storeGet(marker), await host.storeGet("prefs"), await host.storeGet("folders"));
    for (const [key, value] of writes)
      await host.storeSet(key, value);
  }
}
async function load(host) {
  await migrateOff(host);
  const custom = parseCustom(await host.storeGet("custom"));
  const names = skinNames(custom);
  const folders = parseFolders(await host.storeGet("folders"), names);
  const folder = await host.cwd();
  const prefs = prefsFor(folder, folders, parsePrefs(await host.storeGet("prefs"), names));
  await host.setCustom(custom);
  await host.setPrefs(prefs);
  await host.setPinned(Object.hasOwn(folders, folder));
  await host.setPlace(parsePlace(await host.storeGet(PLACE_KEY)));
  await host.setWeather(parseWeather(await host.storeGet(WEATHER_KEY)));
}
async function savePrefs(host, prefs) {
  if (!await host.isPinned()) {
    await host.storeSet("prefs", prefs);
    return;
  }
  const names = skinNames(await host.custom());
  const folders = parseFolders(await host.storeGet("folders"), names);
  await host.storeSet("folders", withFolder(folders, await host.cwd(), prefs));
}
async function commit(host, state) {
  await host.setCustom(state.custom);
  await host.setPrefs(state.prefs);
  await host.storeSet("custom", state.custom);
  await savePrefs(host, state.prefs);
  await syncHub(host);
}
async function syncHub(host) {
  const detail = hubDetail((await host.prefs()).skin, await host.isLight());
  if ((await host.hub()).detail === detail)
    return;
  const at = await host.now();
  await host.setHub({ pane: HUB_PANE, detail, tone: "idle", at });
}
const FOLDER_WORDS = new Set(["pin", "unpin", "share"]);
const isFolderWord = (word) => FOLDER_WORDS.has(word);
async function runFolderCommand(host, word) {
  const folder = await host.cwd();
  const custom = await host.custom();
  const names = skinNames(custom);
  const folders = parseFolders(await host.storeGet("folders"), names);
  const prefs = await host.prefs();
  switch (word) {
    case "pin":
      await host.storeSet("folders", withFolder(folders, folder, prefs));
      await host.setPinned(true);
      return say$1().pin;
    case "unpin": {
      const fallback = parsePrefs(await host.storeGet("prefs"), names);
      await host.storeSet("folders", withoutFolder(folders, folder));
      await host.setPinned(false);
      await host.setPrefs(fallback);
      await syncHub(host);
      return say$1().unpin(fallback.skin);
    }
    default:
      await host.storeSet("prefs", prefs);
      return say$1().share(prefs.skin);
  }
}

const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const FENCE$1 = /^\s*(```|~~~)\s*([\w+#.-]*)/;
function hardBreaks(markdown) {
  const lines = markdown.split(`
`);
  let inFence = false;
  return lines.map((line, i) => {
    if (FENCE$1.test(line)) {
      inFence = !inFence;
      return line;
    }
    const isParted = line.trim() === "" || (lines[i + 1] ?? "").trim() === "";
    return inFence || isParted || / {2}$/.test(line) || line.endsWith("\\") ? line : `${line}  `;
  }).join(`
`);
}
const clean = (cell) => cell.replace(/\*\*|__|`/g, "").replace(/\\\|/g, "|").trim();
function cellsOf(line) {
  const inner = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return inner.split(/(?<!\\)\|/).map(clean);
}
const alignOf = (cell) => {
  const spec = cell.trim();
  if (spec.startsWith(":") && spec.endsWith(":")) {
    return "center";
  }
  return spec.endsWith(":") ? "right" : "left";
};
const fit = (cells, width) => Array.from({ length: width }, (_, i) => cells[i] ?? "");
function codeAt$1(lines, i, fence) {
  const close = lines.findIndex((other, j) => j > i && FENCE$1.test(other) && other.trim().replace(/[`~]/g, "") === "");
  if (close === -1) {
    return null;
  }
  return {
    segment: {
      kind: "code",
      lang: (fence[2] ?? "").toLowerCase(),
      code: lines.slice(i + 1, close).join(`
`),
      raw: lines.slice(i, close + 1).join(`
`)
    },
    end: close
  };
}
function tableAt(lines, i) {
  const line = lines[i] ?? "";
  const next = lines[i + 1] ?? "";
  const header = cellsOf(line);
  const isTable = line.includes("|") && SEPARATOR.test(next) && header.length > 1 && cellsOf(next).length === header.length;
  if (!isTable) {
    return null;
  }
  const rows = [];
  let end = i + 2;
  while (end < lines.length && (lines[end] ?? "").includes("|") && (lines[end] ?? "").trim() !== "") {
    rows.push(fit(cellsOf(lines[end] ?? ""), header.length));
    end++;
  }
  return { segment: { kind: "table", header, align: cellsOf(next).map(alignOf), rows }, end: end - 1 };
}
function splitReply(markdown) {
  const lines = markdown.split(`
`);
  const segments = [];
  let text = [];
  let inFence = false;
  const flush = () => {
    if (text.join(`
`).trim() !== "") {
      segments.push({ kind: "text", text: text.join(`
`) });
    }
    text = [];
  };
  for (let i = 0;i < lines.length; i++) {
    const fence = FENCE$1.exec(lines[i] ?? "");
    const code = fence === null || inFence ? null : codeAt$1(lines, i, fence);
    if (fence !== null && code === null) {
      inFence = !inFence;
    }
    const found = code ?? (inFence ? null : tableAt(lines, i));
    if (found === null) {
      text.push(lines[i] ?? "");
      continue;
    }
    flush();
    segments.push(found.segment);
    i = found.end;
  }
  flush();
  return segments;
}
const WIDE = [
  [4352, 4447],
  [11904, 12350],
  [12353, 13311],
  [13312, 19903],
  [19968, 40959],
  [40960, 42191],
  [43360, 43391],
  [44032, 55203],
  [63744, 64255],
  [65040, 65049],
  [65072, 65135],
  [65280, 65376],
  [65504, 65510],
  [127744, 128591],
  [128640, 128767],
  [129280, 129535],
  [129648, 129791],
  [131072, 262141]
];
const charWidth = (char) => {
  const code = char.codePointAt(0) ?? 0;
  if (/\p{Mn}|\p{Me}|\u200d|[\ufe00-\ufe0f]|\p{Emoji_Modifier}/u.test(char)) {
    return 0;
  }
  return WIDE.some(([from, to]) => code >= from && code <= to) ? 2 : 1;
};
const widthOf$1 = (text) => [...text].reduce((sum, char) => sum + charWidth(char), 0);
function columnWidths(table, maxWidth, gap) {
  const widths = table.header.map((cell, col) => Math.max(widthOf$1(cell), ...table.rows.map((row) => widthOf$1(row[col] ?? ""))));
  const budget = maxWidth - gap * (widths.length - 1);
  while (widths.reduce((sum, width) => sum + width, 0) > budget) {
    const widest = widths.indexOf(Math.max(...widths));
    if ((widths[widest] ?? 0) <= 3) {
      break;
    }
    widths[widest] = (widths[widest] ?? 0) - 1;
  }
  return widths;
}
function breakWord(word, width, measure) {
  const pieces = [];
  let piece = "";
  for (const char of word) {
    if (piece !== "" && measure(piece + char) > width) {
      pieces.push(piece);
      piece = char;
    } else {
      piece += char;
    }
  }
  return piece === "" ? pieces : [...pieces, piece];
}
function wrapLines(text, width, { maxLines = 1 / 0, measure = widthOf$1 } = {}) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line === "" ? word : `${line} ${word}`;
    if (measure(candidate) <= width) {
      line = candidate;
      continue;
    }
    if (line !== "") {
      lines.push(line);
    }
    const pieces = measure(word) <= width ? [word] : breakWord(word, width, measure);
    lines.push(...pieces.slice(0, -1));
    line = pieces.at(-1) ?? "";
  }
  const all = line === "" ? lines : [...lines, line];
  if (all.length <= maxLines) {
    return all.length === 0 ? [""] : all;
  }
  const kept = all.slice(0, maxLines);
  const chars = [...kept[maxLines - 1] ?? ""];
  while (chars.length > 0 && measure(`${chars.join("")}…`) > width) {
    chars.pop();
  }
  return [...kept.slice(0, -1), `${chars.join("")}…`];
}

const FONT = `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, sans-serif`;
const MONO = `ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace`;
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function measure$1(text, isMono, size) {
  if (isMono) {
    return [...text].reduce((sum, char) => sum + charWidth(char), 0) * size * 0.6;
  }
  return [...text].reduce((sum, char) => {
    const cells = charWidth(char);
    if (cells !== 1) {
      return sum + cells * size * 0.5;
    }
    if ("iljtf.,:;|!'` ".includes(char)) {
      return sum + size * 0.3;
    }
    if ("mwMW@%".includes(char)) {
      return sum + size * 0.82;
    }
    return sum + (char >= "A" && char <= "Z" ? size * 0.64 : size * 0.54);
  }, 0);
}
function fitText(text, width, { isMono, size }) {
  if (measure$1(text, isMono, size) <= width) {
    return text;
  }
  const chars = [...text];
  while (chars.length > 1 && measure$1(`${chars.join("")}…`, isMono, size) > width) {
    chars.pop();
  }
  return `${chars.join("")}…`;
}
const PX_PER_COLUMN$1 = 7.2;
const cardWidth = (columns, min = 480, max = 1600) => Math.round(Math.min(max, Math.max(min, columns * PX_PER_COLUMN$1)));
const MOTION = [
  ".rise{opacity:0;animation:rise .45s cubic-bezier(.2,.8,.2,1) forwards}",
  ".card{animation:fade .3s ease-out}",
  "@keyframes rise{from{opacity:0;transform:translateY(5px)}to{opacity:1}}",
  "@keyframes fade{from{opacity:0}to{opacity:1}}",
  "@media (prefers-reduced-motion:reduce){.rise,.card{animation:none;opacity:1}}"
].join("");
const SETTLED = "<style>.rise,.card,.row,.rule{animation:none!important;opacity:1!important}.rule{stroke-dashoffset:0!important}</style>";
const settled = (source) => source.replace(/<\/svg>\s*$/, `${SETTLED}</svg>`);
const riseDelay = (index, stepMs, startMs = 80) => `style="animation-delay:${startMs + index * stepMs}ms"`;
const RADIUS$2 = 12;
const CONTROL_SLOT = 84;
const HEADER_MID = 29;
function svgCard({ width, height, palette, style = "", body }) {
  const clip = `corners-${width}x${height}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><clipPath id="${clip}"><rect width="${width}" height="${height}" rx="${RADIUS$2}"/></clipPath></defs>`,
    `<style>text{fill:${palette.fg}}text:not([font-family]){font-family:${FONT}}${MOTION}${style}</style>`,
    `<g class="card"><g clip-path="url(#${clip})">${body}</g>`,
    `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${RADIUS$2 - 0.5}" fill="none" stroke="${palette.fg}" stroke-opacity=".16"/></g>`,
    `</svg>`
  ].join("");
}
const tint = (palette, { y, width, height, opacity = 0.05 }) => `<rect y="${y}" width="${width}" height="${height}" fill="${palette.fg}" fill-opacity="${opacity}"/>`;
function pill(palette, { right, y, text, color }) {
  const width = Math.ceil(measure$1(text, true, 11) + 16);
  const left = right - width;
  return `<rect x="${left}" y="${y}" width="${width}" height="20" rx="10" fill="${color}" fill-opacity=".14"/><text x="${left + width / 2}" y="${y + 14}" text-anchor="middle" font-family="${MONO}" font-size="11" style="fill:${color}">${escape(text)}</text>`;
}
const strokeIcon = (path, { x, y, size, color }) => `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</g>`;

const HEADER_H$3 = 56;
const LINE_H$3 = 20;
const CODE$4 = 12.5;
const MAX_LINES$1 = 80;
const KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "import",
  "from",
  "export",
  "default",
  "class",
  "new",
  "async",
  "await",
  "try",
  "catch",
  "throw",
  "type",
  "interface",
  "extends",
  "implements",
  "def",
  "fn",
  "pub",
  "struct",
  "impl",
  "enum",
  "match",
  "use",
  "mod",
  "true",
  "false",
  "null",
  "undefined",
  "None",
  "True",
  "False",
  "self",
  "this",
  "in",
  "of",
  "as",
  "with",
  "lambda",
  "yield",
  "static",
  "public",
  "private",
  "protected",
  "void"
]);
const HASH_COMMENTS = new Set(["py", "python", "sh", "bash", "zsh", "shell", "yaml", "yml", "toml", "ps1", "powershell", "rb", "ruby", "r"]);
const GROUP_ROLES = ["comment", "string", "number"];
function roleOf(match, text) {
  const group = GROUP_ROLES.find((_, i) => match[i + 1] !== undefined);
  if (group !== undefined) {
    return group;
  }
  return KEYWORDS.has(text) ? "keyword" : "plain";
}
function tokenize(line, lang) {
  const comment = HASH_COMMENTS.has(lang) ? "#.*$" : "\\/\\/.*$|--\\s.*$";
  const pattern = new RegExp(`(${comment})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`]*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_][\\w]*)`, "g");
  const tokens = [];
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    const at = match.index ?? 0;
    const plain = line.slice(last, at);
    if (plain !== "") {
      tokens.push({ text: plain, role: "plain" });
    }
    const [text = ""] = match;
    tokens.push({ text, role: roleOf(match, text) });
    last = at + text.length;
  }
  return line.slice(last) === "" ? tokens : [...tokens, { text: line.slice(last), role: "plain" }];
}
function cutTokens(tokens, max) {
  let room = max;
  const kept = [];
  for (const token of tokens) {
    if (room <= 0) {
      break;
    }
    const chars = [...token.text];
    if (chars.length <= room) {
      kept.push(token);
      room -= chars.length;
    } else {
      kept.push({ text: `${chars.slice(0, Math.max(0, room - 1)).join("")}…`, role: token.role });
      room = 0;
    }
  }
  return kept;
}
function codeSvg(code, lang, { palette, width, hasControl = false }) {
  const all = code.replace(/\t/g, "  ").split(`
`);
  const lines = all.slice(0, MAX_LINES$1);
  const gutter = String(all.length).length * 8 + 24;
  const maxChars = Math.floor((width - gutter - 24) / (CODE$4 * 0.6));
  const color = {
    plain: palette.fg,
    comment: palette.muted,
    string: palette.read,
    number: palette.warn,
    keyword: palette.user
  };
  const rows = lines.map((line, i) => {
    const top = HEADER_H$3 + 8 + i * LINE_H$3;
    const spans = cutTokens(tokenize(line, lang), maxChars).map((token) => `<tspan style="fill:${color[token.role]}${token.role === "keyword" ? ";font-weight:600" : ""}${token.role === "comment" ? ";font-style:italic" : ""}">${escape(token.text)}</tspan>`).join("");
    return `<g class="rise" ${riseDelay(i, 12, 60)}><text x="${gutter - 12}" y="${top + 14}" text-anchor="end" font-family="${MONO}" font-size="11" style="fill:${palette.muted};fill-opacity:.7">${i + 1}</text><text x="${gutter}" y="${top + 14}" font-family="${MONO}" font-size="${CODE$4}" xml:space="preserve">${spans}</text></g>`;
  });
  const hidden = all.length - lines.length;
  const footer = hidden > 0 ? `<text x="${gutter}" y="${HEADER_H$3 + 8 + lines.length * LINE_H$3 + 14}" font-size="11.5" style="fill:${palette.muted}">${escape(say$1().moreLines(hidden))}</text>` : "";
  const height = HEADER_H$3 + 8 + lines.length * LINE_H$3 + (hidden > 0 ? 28 : 10);
  const header = [
    `<text x="16" y="${HEADER_MID + 4}" font-size="12" style="fill:${palette.muted};font-weight:600">${escape(lang || say$1().code)}</text>`,
    `<text x="${width - 16 - (hasControl ? CONTROL_SLOT : 0)}" y="${HEADER_MID + 4}" text-anchor="end" font-size="11" style="fill:${palette.muted}">${escape(say$1().lines(all.length))}</text>`,
    `<line x1="0" y1="${HEADER_H$3 - 0.5}" x2="${width}" y2="${HEADER_H$3 - 0.5}" stroke="${palette.muted}" stroke-opacity=".3"/>`,
    `<g transform="translate(0 ${HEADER_H$3})">${tint(palette, { y: 0, width: gutter - 4, height: height - HEADER_H$3, opacity: 0.04 })}</g>`
  ].join("");
  return {
    source: svgCard({ width, height, palette, body: header + rows.join("") + footer }),
    width,
    height,
    alt: `${lang || "code"}:
${fitText(code, 4000, { isMono: true, size: CODE$4 })}`
  };
}

const MAX_MARKDOWN = 9000;
const MAX_PROMPT = 4000;
const TYPED = new Set(["composer", "bridge", "sdk"]);
const isOwnPrompt = ({ origin, text }) => TYPED.has(origin.kind) && text.length <= MAX_PROMPT;
function cardSegments(text) {
  if (!/\||```|~~~/.test(text)) {
    return null;
  }
  const segments = splitReply(text);
  const fits = segments.every((segment) => segment.kind === "table" || (segment.kind === "text" ? hardBreaks(segment.text) : segment.raw).length <= MAX_MARKDOWN);
  const isCodeWhole = segments.every((segment) => segment.kind !== "code" || segment.code.split(`
`).length <= MAX_LINES$1);
  return fits && isCodeWhole && segments.some((segment) => segment.kind !== "text") ? segments : null;
}
const headersOf = (questions) => questions.map((question) => question?.header).filter((header) => typeof header === "string" && header !== "");

const RING_R = 9;
const ITEM_W = 132;
const contextLabel = () => say$1().context;
function limitLabel(kind) {
  const name = kind.toLowerCase();
  if (name.includes("five") || name.includes("5h") || name.includes("5_h")) {
    return say$1().fiveHour;
  }
  if (name.includes("seven") || name.includes("7d") || name.includes("week")) {
    return say$1().sevenDay;
  }
  return name.replace(/_/g, " ");
}
function contextPercent(context) {
  const compactsAt = context.breakdown?.rawMaxTokens;
  if (context.tokens !== undefined && compactsAt !== undefined && compactsAt > 0 && compactsAt < context.window) {
    return Math.min(100, Math.round(context.tokens / compactsAt * 100));
  }
  return context.percent ?? null;
}
const usageSnap = (usage) => ({
  context: contextPercent(usage.context),
  limits: usage.rateLimits.map((limit) => ({ label: limitLabel(limit.kind), percent: limit.percentUsed }))
});
function metersOf(usage) {
  return [
    ...usage.context === null ? [] : [{ label: contextLabel(), percent: usage.context }],
    ...usage.limits.map((limit) => ({ label: limit.label, percent: limit.percent }))
  ].map((meter) => ({ ...meter, percent: Math.max(0, Math.min(100, Math.round(meter.percent))) }));
}
function meterColor(percent, palette) {
  if (percent >= 95) {
    return palette.err;
  }
  return percent >= 80 ? palette.warn : palette.user;
}
function usageSvg(meters, palette) {
  const width = meters.length * ITEM_W;
  const height = 30;
  const circumference = 2 * Math.PI * RING_R;
  const items = meters.map((meter, i) => {
    const x = i * ITEM_W + RING_R + 4;
    const filled = circumference * meter.percent / 100;
    const color = meterColor(meter.percent, palette);
    return [
      `<circle cx="${x}" cy="15" r="${RING_R}" fill="none" stroke="${palette.muted}" stroke-opacity=".25" stroke-width="3"/>`,
      `<circle class="fill" cx="${x}" cy="15" r="${RING_R}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${filled} ${circumference}" transform="rotate(-90 ${x} 15)" style="--len:${filled}"/>`,
      `<text x="${x + RING_R + 8}" y="19.5" font-size="12.5"><tspan style="fill:${palette.fg};font-weight:600">${say$1().percent(meter.percent)}</tspan><tspan style="fill:${palette.muted}"> ${escape(meter.label)}</tspan></text>`
    ].join("");
  }).join("");
  const style = [
    `text{font-family:${FONT}}`,
    ".fill{animation:fill .9s cubic-bezier(.2,.8,.2,1)}",
    "@keyframes fill{from{stroke-dasharray:0 100}}",
    "@media (prefers-reduced-motion:reduce){.fill{animation:none}}"
  ].join("");
  return {
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style}</style>${items}</svg>`,
    width,
    height,
    alt: meters.map((meter) => `${meter.label} ${say$1().percent(meter.percent)}`).join(", ")
  };
}
function usageLine(meters) {
  return meters.map((meter) => {
    const filled = Math.round(meter.percent / 12.5);
    return { label: meter.label, bar: "▰".repeat(filled) + "▱".repeat(8 - filled), percent: meter.percent };
  });
}

const COMPACT_NUDGE = 70;
const COMPACT_HOTKEY = "0";
function meterView(look, meters) {
  const { Box, Text } = look.ui;
  const { palette } = look.skin;
  if (look.svg !== undefined) {
    const Svg = look.svg;
    const built = usageSvg(meters, palette);
    return h(Svg, {
      source: built.source,
      alt: built.alt,
      width: built.width,
      height: built.height
    });
  }
  return h(Box, {
    flexDirection: "row",
    columnGap: 3
  }, usageLine(meters).map((meter) => h(Text, {
    color: palette.muted
  }, h(Text, {
    color: palette.user
  }, meter.bar), ` ${say$1().percent(meter.percent)} ${meter.label}`)));
}
function usageBand(look, { meters, canCompact, compact }) {
  const { Box, Text, Button } = look.ui;
  const { palette } = look.skin;
  const context = meters.find((meter) => meter.label === contextLabel())?.percent ?? 0;
  const isNudge = context >= COMPACT_NUDGE;
  return h(Box, {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 2,
    paddingRight: 5
  }, meterView(look, meters), h(Box, {
    flexGrow: 1
  }), canCompact && isNudge ? h(Text, {
    color: palette.warn
  }, say$1().contextFull(context)) : "", canCompact ? h(Button, {
    key: "compact",
    label: say$1().compact,
    hotkey: COMPACT_HOTKEY,
    plain: true,
    ...isNudge ? { variant: "primary" } : { dimColor: true },
    onPress: compact
  }) : "");
}

const oneLine = (text) => (text.split(`
`, 1)[0] ?? "").replace(/\s+/g, " ").trim();
const slashed$1 = (path) => path.replace(/\\/g, "/");
function shortenPath(path, cwd) {
  const full = slashed$1(path);
  const root = slashed$1(cwd).replace(/\/+$/, "");
  if (root === "" || !full.toLowerCase().startsWith(`${root.toLowerCase()}/`)) {
    return path;
  }
  return full.slice(root.length + 1);
}
const UNITS = {
  en: { ms: "ms", s: "s", m: "m", point: "." },
  tr: { ms: " ms", s: " sn", m: " dk", point: "," }
};
function formatDuration(ms) {
  const unit = pick$2(UNITS);
  const seconds = Math.round(ms / 1000);
  if (seconds < 1) {
    return `<1${unit.s}`;
  }
  return seconds < 60 ? `${seconds}${unit.s}` : `${Math.floor(seconds / 60)}${unit.m} ${seconds % 60}${unit.s}`;
}
function formatMs(ms) {
  const unit = pick$2(UNITS);
  if (ms < 1000) {
    return `${Math.round(ms)}${unit.ms}`;
  }
  return ms < 60000 ? `${(ms / 1000).toFixed(1).replace(".", unit.point)}${unit.s}` : formatDuration(ms);
}
function diffstat(output) {
  const patch = output?.structuredPatch;
  if (!Array.isArray(patch)) {
    return null;
  }
  const lines = patch.flatMap((hunk) => {
    const hunkLines = hunk?.lines;
    return Array.isArray(hunkLines) ? hunkLines.filter((line) => typeof line === "string") : [];
  });
  return {
    added: lines.filter((line) => line.startsWith("+")).length,
    removed: lines.filter((line) => line.startsWith("-")).length
  };
}
function pick$1(items, seed) {
  let hash = 5381;
  for (let i = 0;i < seed.length; i++) {
    hash = hash * 33 + seed.charCodeAt(i) >>> 0;
  }
  return items[hash % items.length];
}
function clipLines(text, head, tail) {
  const lines = text.split(`
`);
  const hidden = lines.length - head - tail;
  if (hidden <= 1) {
    return text;
  }
  return [
    ...lines.slice(0, head),
    say$1().linesHidden(hidden),
    ...lines.slice(lines.length - tail)
  ].join(`
`);
}

const PATHS = {
  run: '<path d="M5 7l5 5-5 5"/><path d="M12 18h7"/>',
  write: '<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  read: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M9 13h6M9 17h4"/>',
  search: '<circle cx="10" cy="10" r="6.5"/><path d="M20 20l-5.2-5.2"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.8 9.5h16.4M3.8 14.5h16.4"/><path d="M11.5 3.5a15 15 0 0 0 0 17M12.5 3.5a15 15 0 0 1 0 17"/>',
  mcp: '<path d="M9.8 6.2l8 8-2 2a5.66 5.66 0 0 1-8-8z"/><path d="M4 20l3.6-3.6M15 4l-3.4 3.4M20 9l-3.4 3.4"/>',
  other: '<circle cx="12" cy="12" r="3"/>'
};
const SPIN = [
  ".spin{transform-box:view-box;transform-origin:12px 12px;animation:spin .9s steps(9,end) infinite}",
  "@keyframes spin{to{transform:rotate(360deg)}}"
].join("");
const svg$1 = (size, style, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><style>${style}</style>${body}</svg>`;
function toolIcon(kind, color, isRunning) {
  const stroke = `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PATHS[kind]}</g>`;
  if (!isRunning) {
    return svg$1(16, "", stroke);
  }
  const shrunk = `<g transform="translate(5 5) scale(.58)">${stroke}</g>`;
  const arc = `<circle class="spin" cx="12" cy="12" r="10.5" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="18 48"/>`;
  return svg$1(16, SPIN, shrunk + arc);
}
const fillOf = (color) => `fill="${color}"`;
const thinkingIcon = (color) => svg$1(20, [
  ".core,.wave{transform-box:view-box;transform-origin:12px 12px}",
  ".core{animation:breathe 1.6s steps(8,end) infinite}",
  ".wave{animation:wave 1.6s steps(16,end) infinite}",
  "@keyframes breathe{0%,100%{transform:scale(.75);opacity:.7}50%{transform:scale(1.05);opacity:1}}",
  "@keyframes wave{from{transform:scale(1);opacity:.55}to{transform:scale(2.7);opacity:0}}"
].join(""), `<circle class="wave" cx="12" cy="12" r="4" fill="none" stroke="${color}" stroke-width="1"/><circle class="core" cx="12" cy="12" r="4" ${fillOf(color)}/>`);
const toolUseIcon = (color) => svg$1(20, SPIN, `<circle cx="12" cy="12" r="8" fill="none" stroke="${color}" stroke-opacity=".18" stroke-width="2"/><circle class="spin" cx="12" cy="12" r="8" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-dasharray="14 40"/>`);
const respondingIcon = (color) => svg$1(20, [
  ".bar{transform-box:fill-box;transform-origin:center bottom;animation:eq .8s steps(4,end) infinite}",
  ".b2{animation-delay:.2s}.b3{animation-delay:.3s}",
  "@keyframes eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}"
].join(""), [5, 10.5, 16].map((x, i) => `<rect class="bar b${i + 1}" x="${x}" y="5" width="3" height="14" rx="1.5" ${fillOf(color)}/>`).join(""));
const waitingIcon = (color) => svg$1(20, [
  ".dot{transform-box:fill-box;transform-origin:center;animation:hop 1.1s steps(3,end) infinite}",
  ".d2{animation-delay:.11s}.d3{animation-delay:.33s}",
  "@keyframes hop{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-4px);opacity:1}}"
].join(""), [6, 12, 18].map((x, i) => `<circle class="dot d${i + 1}" cx="${x}" cy="13" r="2.2" ${fillOf(color)}/>`).join(""));
const SPINNERS = {
  thinking: thinkingIcon,
  "tool-use": toolUseIcon,
  responding: respondingIcon
};
function spinnerIcon(mode, color) {
  return (SPINNERS[mode] ?? waitingIcon)(color);
}

function desktopSpinnerRow(look, { Svg, mode, text }) {
  const { Box, Text } = look.ui;
  return h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Svg, {
    source: spinnerIcon(mode, look.skin.palette.user),
    alt: mode,
    width: 20,
    height: 20
  }), h(Text, {
    color: look.skin.palette.muted
  }, text));
}
function promptRow(look, text, images) {
  const { Box, Text } = look.ui;
  return h(Box, {
    flexDirection: "column",
    alignItems: "flex-start",
    marginY: 1
  }, h(Box, {
    borderStyle: "round",
    borderColor: look.skin.palette.muted,
    paddingX: 1,
    flexShrink: 1
  }, h(Text, {
    color: look.skin.palette.fg
  }, text)), images ?? "");
}
const shadeOf = (palette, distance) => [palette.fg, palette.user][distance] ?? palette.muted;
function shadeRuns(palette, letters, head) {
  const runs = [];
  for (const [i, letter] of letters.entries()) {
    const color = shadeOf(palette, Math.abs(i - head));
    const last = runs.at(-1);
    if (last?.color === color) {
      last.text += letter;
    } else {
      runs.push({ color, text: letter });
    }
  }
  return runs;
}
function spinnerRow(look, { word, frame, elapsedMs }) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  const letters = [...word];
  const head = frame % (letters.length + 8) - 4;
  const runs = shadeRuns(palette, letters, head);
  return h(Text, null, h(Text, {
    color: palette.user
  }, `${look.icons.frames[frame % look.icons.frames.length] ?? ""} `), runs.map((run) => h(Text, {
    color: run.color
  }, run.text)), h(Text, {
    color: palette.muted
  }, `…  ${formatDuration(elapsedMs)}`));
}
function footerRow(look, { word, durationMs, stats }) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  const facts = [
    ...stats === undefined || stats.tools === 0 ? [] : [say$1().tools(stats.tools)]
  ];
  const hasDiff = stats !== undefined && stats.added + stats.removed > 0;
  return h(Text, {
    color: palette.muted
  }, h(Text, {
    color: palette.user
  }, `${look.icons.done} `), `${word} · ${formatDuration(durationMs)}`, facts.length > 0 ? `  ·  ${facts.join("  ·  ")}` : "", hasDiff ? "  ·  " : "", hasDiff ? h(Text, {
    color: palette.ok
  }, `+${stats.added}`) : "", hasDiff ? h(Text, {
    color: palette.err
  }, ` −${stats.removed}`) : "");
}
function askBand(look, headers) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  return h(Text, {
    color: palette.muted
  }, h(Text, {
    color: palette.user
  }, `${look.icons.prompt} `), headers.map((header, i) => h(Text, {
    color: i === 0 ? palette.fg : palette.muted,
    bold: i === 0
  }, `${i === 0 ? "" : "  ·  "}${header}`)));
}

const FIRST_PINNED = 1e9;
const pins = new Map;
function handleFor(id) {
  let handle = pins.get(id);
  if (handle === undefined) {
    handle = FIRST_PINNED + pins.size;
    pins.set(id, handle);
  }
  return handle;
}
const UNDRAWABLE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ud800-\udfff\u{10eeee}]/gu;
const drawable = (text) => text.replace(UNDRAWABLE, "");
function drawableProps(el) {
  const props = el.props;
  if (typeof props !== "object" || props === null)
    return el;
  const cleaned = Object.entries(props).filter(([name, value]) => name !== "key" && typeof value === "string" && drawable(value) !== value);
  if (cleaned.length === 0)
    return el;
  return { ...el, props: { ...props, ...Object.fromEntries(cleaned.map(([name, value]) => [name, drawable(value)])) } };
}
function pinNode(node, ctx) {
  if (typeof node === "string")
    return drawable(node);
  if (typeof node !== "object" || node === null)
    return node;
  const el = drawableProps(node);
  const children = el.children?.map((child) => pinNode(child, ctx));
  const withKids = children === undefined ? el : { ...el, children };
  if (el.press?.plugin !== "" || typeof el.props?.key !== "string")
    return withKids;
  const base = `${ctx.site}\x00${el.type}\x00${el.props.key}`;
  const nth = ctx.seen.get(base) ?? 0;
  ctx.seen.set(base, nth + 1);
  return { ...withKids, press: { plugin: "", handle: handleFor(`${base}\x00${nth}`) } };
}
function pinned(site, tree) {
  if (tree === null || tree === undefined)
    return tree;
  const ctx = { site: `${site.surface}\x00${site.component ?? ""}\x00${site.requestId ?? ""}`, seen: new Map };
  return pinNode(tree, ctx);
}

const COLS = 120;
const ROWS = 9;
const CELL = 8;
const LINE = 13;
const FONT_SIZE = 12;
const SPRITE_SIZE = 15;
const BASELINE = LINE - 3;
const RADIUS$1 = 12;
const EDGE = 200;
const TAIL = 40;
const TOP_OUT = 70;
const GLINT_RATE = 0.035;
const WAVE = 0.25;
const GRAIN = 0.3;
const SCENE_WIDTH = COLS * CELL;
const SCENE_HEIGHT = ROWS * LINE + 3;
const KEYFRAMES = [
  `@keyframes sr{from{transform:translateX(-${EDGE}px)}to{transform:translateX(${SCENE_WIDTH + TAIL}px)}}`,
  `@keyframes sl{from{transform:translateX(${SCENE_WIDTH + TAIL}px)}to{transform:translateX(-${EDGE}px)}}`,
  `@keyframes up{from{transform:translateY(${SCENE_HEIGHT + 10}px)}to{transform:translateY(-${TOP_OUT}px)}}`,
  "@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-4px)}}",
  "@keyframes sway{from{transform:translateX(-5px)}to{transform:translateX(5px)}}",
  "@keyframes tw{0%,100%{opacity:.1}50%{opacity:1}}",
  `@keyframes fl{from{transform:translateX(0)}to{transform:translateX(-${SCENE_WIDTH}px)}}`,
  `@keyframes fr{from{transform:translateX(-${SCENE_WIDTH}px)}to{transform:translateX(0)}}`,
  "@media (prefers-reduced-motion:reduce){*{animation:none!important}}"
].join("");
const GLOW = '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" result="b"/>' + '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
function grain(x, y, seed) {
  const h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed, 1274126177);
  return (Math.imul(h ^ h >>> 13, 1103515245) >>> 0) / 2 ** 32;
}
function mix(from, to, t) {
  const channel = (hex, at) => parseInt(hex.slice(at, at + 2), 16);
  const parts = [1, 3, 5].map((at) => Math.round(channel(from, at) * (1 - t) + channel(to, at) * t));
  return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}
function fieldRow(field, y, seed) {
  const ramp = Array.from(field.ramp);
  const depth = field.fill[0] + (field.fill[1] - field.fill[0]) * (y / (ROWS - 1));
  const cells = Array.from({ length: COLS * 2 }, (_, x) => {
    const c = x % COLS;
    const wave = Math.sin(6 * Math.PI * c / COLS + y * 0.9) * Math.sin(14 * Math.PI * c / COLS - y * 0.5);
    const d = depth + WAVE * wave + GRAIN * (grain(c, y, seed) - 0.5);
    return ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(d * ramp.length)))];
  });
  return cells.join("");
}
function glintRow(field, y, seed) {
  const glints = Array.from(field.glint);
  const cells = Array.from({ length: COLS * 2 }, (_, x) => {
    const c = x % COLS;
    return grain(c, y, seed + 1) < GLINT_RATE ? glints[c % glints.length] : " ";
  });
  return cells.join("");
}
const textRow = (text, y, fill) => `<text y="${y * LINE + BASELINE}" textLength="${SCENE_WIDTH * 2}" lengthAdjust="spacing"${fill === undefined ? "" : ` fill="${fill}"`}>${escape(text)}</text>`;
function fieldLayers(field, seed) {
  const rows = Array.from({ length: ROWS }, (_, y) => textRow(fieldRow(field, y, seed), y, mix(field.colors[0], field.colors[1], y / (ROWS - 1))));
  const drifting = `<g opacity=".85" style="animation:fl ${field.seconds}s linear infinite">${rows.join("")}</g>`;
  if (field.glint === "")
    return drifting;
  const glints = Array.from({ length: ROWS }, (_, y) => textRow(glintRow(field, y, seed), y));
  return `${drifting}<g fill="${field.glintColor}" style="animation:fr ${field.seconds * 1.5}s linear infinite">${glints.join("")}</g>`;
}
const loop = (name, seconds, share, timing = "linear", tail = "") => `animation:${name} ${seconds.toFixed(2)}s ${timing} -${(share * seconds).toFixed(2)}s infinite${tail}`;
function spriteAt(sprite, [row, col], i) {
  const x = col * CELL;
  const y = row * LINE;
  const art = sprite.art.map((line, k) => `<text y="${BASELINE + k * SPRITE_SIZE}">${escape(line)}</text>`).join("");
  const breath = 3 + i % 3;
  const bob = (inner) => `<g style="${loop("bob", breath, i / 3, "ease-in-out", " alternate")}">${inner}</g>`;
  switch (sprite.motion) {
    case "right":
    case "left": {
      const span = SCENE_WIDTH + TAIL + EDGE;
      const share = sprite.motion === "right" ? (x + EDGE) / span : (SCENE_WIDTH + TAIL - x) / span;
      return `<g transform="translate(0 ${y})"><g transform="translate(${x} 0)" style="${loop(sprite.motion === "right" ? "sr" : "sl", sprite.seconds, share)}">${bob(art)}</g></g>`;
    }
    case "rise": {
      const share = (SCENE_HEIGHT + 10 - y) / (SCENE_HEIGHT + 10 + TOP_OUT);
      const sway = `<g style="${loop("sway", breath, i / 3, "ease-in-out", " alternate")}">${art}</g>`;
      return `<g transform="translate(${x} 0)"><g transform="translate(0 ${y})" style="${loop("up", sprite.seconds, share)}">${sway}</g></g>`;
    }
    case "blink":
      return `<g transform="translate(${x} ${y})" style="${loop("tw", sprite.seconds, grain(col, row, i), "ease-in-out")}">${bob(art)}</g>`;
    case "float":
      return `<g transform="translate(${x} ${y})">${bob(art)}</g>`;
    case "still":
      return `<g transform="translate(${x} ${y})">${art}</g>`;
  }
}
const spriteLayer = (sprite) => `<g fill="${sprite.color}"${sprite.glows === true ? ' filter="url(#glow)"' : ""}>${sprite.at.map((at, i) => spriteAt(sprite, at, i)).join("")}</g>`;
function build(scene) {
  const seed = Array.from(scene.name).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const box = `width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}"`;
  const source = `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" ${box} viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}">` + `<style>:root{color-scheme:light dark}${KEYFRAMES}</style>` + `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/></linearGradient>` + `<clipPath id="edge"><rect ${box} rx="${RADIUS$1}"/></clipPath>${GLOW}</defs>` + `<g clip-path="url(#edge)" font-family="${MONO}" font-size="${FONT_SIZE}">` + `<rect ${box} fill="url(#sky)"/>${fieldLayers(scene.field, seed)}` + `<g font-size="${SPRITE_SIZE}" font-weight="700">${scene.sprites.map(spriteLayer).join("")}</g></g></svg>`;
  return { source, width: SCENE_WIDTH, height: SCENE_HEIGHT };
}
const built = new Map;
function sceneSvg(scene) {
  const cached = built.get(scene.name) ?? build(scene);
  built.set(scene.name, cached);
  return cached;
}

function sceneView(look, name) {
  const scene = sceneNamed(name);
  if (scene === undefined || look.svg === undefined)
    return;
  const Svg = look.svg;
  return h(Svg, {
    key: "scene",
    ...sceneSvg(scene),
    alt: say$1().sceneAlt(scene.label),
    isInteractive: true
  });
}
async function abovePromptView({ view, e, pass }) {
  const active = await view.active();
  if (active === null || e.props.hasSurvey) {
    return pass(e);
  }
  const look = view.look(active);
  const scene = sceneView(look, active.prefs.scene);
  const meters = active.prefs.band ? metersOf(await view.usage()) : [];
  if (scene === undefined && meters.length === 0) {
    return pass(e);
  }
  const { Box } = look.ui;
  const theirs = await pass(e);
  const isCompacting = await view.isCompacting();
  return pinned(e, h(Box, {
    flexDirection: "column"
  }, scene ?? "", meters.length === 0 ? "" : usageBand(look, { meters, canCompact: !e.props.isWorking && !isCompacting, compact: view.compact }), theirs));
}
async function askView({ view, e, pass }) {
  const active = await view.active();
  const theirs = await pass(e);
  if (active === null) {
    return theirs;
  }
  const headers = headersOf(e.props.questions);
  const look = view.look(active);
  const { Box } = look.ui;
  return headers.length === 0 ? theirs : h(Box, {
    flexDirection: "column"
  }, askBand(look, headers), theirs);
}

const CELL_PAD = 1;
const JUSTIFY = { left: "flex-start", right: "flex-end", center: "center" };
const NATURAL_SHARE = 0.55;
function cellSize({ widths, isFluid }, i) {
  return isFluid ? { width: 0, flexGrow: (widths[i] ?? 0) + CELL_PAD * 2, flexShrink: 1 } : { width: (widths[i] ?? 0) + CELL_PAD * 2, flexShrink: 0 };
}
function gridRow(look, columns, { cells, isHeader, band }) {
  const { Box, Text } = look.ui;
  const { table, widths } = columns;
  return h(Box, {
    flexDirection: "row",
    ...band === undefined ? {} : { backgroundColor: band }
  }, cells.map((cell, i) => h(Box, {
    ...cellSize(columns, i),
    flexDirection: "column",
    paddingX: CELL_PAD,
    alignItems: JUSTIFY[table.align[i] ?? "left"]
  }, wrapLines(cell, widths[i] ?? 0).map((line) => h(Text, {
    color: look.skin.palette.fg,
    bold: isHeader,
    wrap: "truncate-end"
  }, line)))));
}
function tableRows(look, table, { maxWidth, control }) {
  const { Box } = look.ui;
  const { palette } = look.skin;
  const widths = columnWidths(table, maxWidth - 4, CELL_PAD * 2);
  const natural = widths.reduce((sum, width) => sum + width + CELL_PAD * 2, 2);
  const columns = { table, widths, isFluid: natural > maxWidth * NATURAL_SHARE };
  return h(Box, {
    flexDirection: "column",
    marginY: 1,
    ...columns.isFluid ? { width: "100%" } : { alignSelf: "flex-start" }
  }, h(Box, {
    flexDirection: "column",
    borderStyle: "round",
    borderColor: palette.muted
  }, gridRow(look, columns, { cells: table.header, isHeader: true, band: palette.surface }), table.rows.map((cells, i) => gridRow(look, columns, { cells, isHeader: false, band: i % 2 === 1 ? palette.zebra : undefined }))), control === undefined ? "" : h(Box, {
    position: "absolute",
    top: 0,
    right: 2
  }, control));
}
const tableMarkdown = (table) => [table.header, table.header.map(() => "---"), ...table.rows].map((cells) => `| ${cells.join(" | ")} |`).join(`
`);
function copyButton(look, key, text) {
  const { Button } = look.ui;
  const copy = look.copy;
  return copy === undefined ? undefined : h(Button, {
    key,
    label: ` ${say$1().copy} `,
    plain: true,
    dimColor: true,
    onPress: () => copy(text)
  });
}
function copyRow(look, key, text) {
  const { Box, Button } = look.ui;
  const copy = look.copy;
  if (copy === undefined) {
    return "";
  }
  return h(Box, {
    flexDirection: "row",
    justifyContent: "flex-end"
  }, h(Button, {
    key,
    label: say$1().copy,
    plain: true,
    dimColor: true,
    onPress: () => copy(text)
  }));
}

const HEADER_H$2 = 44;
const LINE_H$2 = 22;
const GAP_H = 20;
const CODE$3 = 12.5;
const MAX_LINES = 30;
const CODE_X = 112;
const PENCIL = '<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>';
const NEW_FILE = '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M12 11v6M9 14h6"/>';
function diffLines(hunks) {
  return hunks.flatMap((hunk, h) => {
    let oldNo = hunk.oldStart;
    let newNo = hunk.newStart;
    const lines = h === 0 ? [] : [{ kind: "gap", at: hunk.newStart }];
    for (const raw of hunk.lines) {
      if (raw.startsWith("\\")) {
        continue;
      }
      const text = raw.slice(1).replace(/\t/g, "  ");
      if (raw.startsWith("+")) {
        lines.push({ kind: "add", text, new: newNo++ });
      } else if (raw.startsWith("-")) {
        lines.push({ kind: "del", text, old: oldNo++ });
      } else {
        lines.push({ kind: "ctx", text, old: oldNo++, new: newNo++ });
      }
    }
    return lines;
  });
}
function hunksOf(output) {
  const record = typeof output === "object" && output !== null ? output : {};
  const path = typeof record.filePath === "string" ? record.filePath : "";
  const isNewFile = record.type === "create";
  const patch = Array.isArray(record.structuredPatch) ? record.structuredPatch : [];
  if (path === "") {
    return null;
  }
  if (patch.length > 0) {
    return { path, hunks: patch, isNewFile };
  }
  if (isNewFile && typeof record.content === "string") {
    return { path, hunks: [{ oldStart: 0, newStart: 1, lines: record.content.split(`
`).map((line) => `+${line}`) }], isNewFile };
  }
  return null;
}
const MARKS = {
  add: { sign: "+", color: "ok" },
  del: { sign: "−", color: "err" },
  ctx: { sign: "" }
};
function diffRows(shown, { palette, width }) {
  const codeWidth = width - CODE_X - 16;
  let y = HEADER_H$2;
  const rows = shown.map((line, i) => {
    const top = y;
    if (line.kind === "gap") {
      y += GAP_H;
      return `<g ${riseDelay(i, 18)} class="rise"><text x="${CODE_X}" y="${top + 14}" font-size="11" style="fill:${palette.muted}">⋯  ${say$1().lineAt(line.at)}</text></g>`;
    }
    y += LINE_H$2;
    const mark = MARKS[line.kind];
    const tint = mark.color === undefined ? undefined : palette[mark.color];
    const band = tint === undefined ? "" : `<rect y="${top}" width="${width}" height="${LINE_H$2}" fill="${tint}" fill-opacity=".1"/><rect y="${top}" width="2" height="${LINE_H$2}" fill="${tint}"/>`;
    const number = (value, x) => value === undefined ? "" : `<text x="${x}" y="${top + 15}" text-anchor="end" font-family="${MONO}" font-size="11" style="fill:${palette.muted}">${value}</text>`;
    return `<g ${riseDelay(i, 18)} class="rise">${band}${number(line.old, 44)}${number(line.new, 80)}<text x="96" y="${top + 15}" font-family="${MONO}" font-size="${CODE$3}" style="fill:${tint ?? palette.muted}">${mark.sign}</text><text x="${CODE_X}" y="${top + 15}" font-family="${MONO}" font-size="${CODE$3}" style="fill:${line.kind === "ctx" ? palette.muted : palette.fg}" xml:space="preserve">${escape(fitText(line.text, codeWidth, { isMono: true, size: CODE$3 }))}</text></g>`;
  });
  return { rows, bottom: y };
}
function diffSvg(input, shownPath, frame) {
  const { palette, width } = frame;
  const all = diffLines(input.hunks);
  const shown = all.slice(0, MAX_LINES);
  const hidden = all.length - shown.length;
  const added = all.filter((line) => line.kind === "add").length;
  const removed = all.filter((line) => line.kind === "del").length;
  const { rows, bottom: y } = diffRows(shown, frame);
  const footer = hidden > 0 ? `<text x="${CODE_X}" y="${y + 18}" font-size="11.5" style="fill:${palette.muted}">${escape(say$1().moreLines(hidden))}</text>` : "";
  const height = y + (hidden > 0 ? 30 : 8);
  const tag = input.isNewFile ? pill(palette, { right: width - 16, y: 12, text: say$1().newFile, color: palette.user }) : "";
  const counts = `<text x="${width - (input.isNewFile ? 100 : 16)}" y="27" text-anchor="end" font-family="${MONO}" font-size="12.5"><tspan style="fill:${palette.ok}">+${added}</tspan><tspan style="fill:${palette.muted}">  </tspan><tspan style="fill:${palette.err}">−${removed}</tspan></text>`;
  const header = [
    strokeIcon(input.isNewFile ? NEW_FILE : PENCIL, { x: 16, y: 13, size: 18, color: palette.fg }),
    `<text x="44" y="27" font-family="${MONO}" font-size="13" style="fill:${palette.fg}">${escape(fitText(shownPath, width - 220, { isMono: true, size: 13 }))}</text>`,
    counts,
    tag,
    `<line x1="0" y1="${HEADER_H$2 - 0.5}" x2="${width}" y2="${HEADER_H$2 - 0.5}" stroke="${palette.muted}" stroke-opacity=".3"/>`
  ].join("");
  return {
    source: svgCard({ width, height, palette, body: header + rows.join("") + footer }),
    height,
    alt: `${shownPath}: +${added} −${removed}`
  };
}

const SIZE = 15;
const LINE_H$1 = 21;
const HEADER_H$1 = 58;
const HEAD_SIZE = 12;
const HEAD_LINE_H = 16;
const ROW_PAD_Y = 12;
const MIN_ROW_H = 44;
const PAD_X = 24;
const COL_GAP = 28;
const MIN_COL = 56;
const MIN_WIDTH = 420;
const MAX_WIDTH = 1600;
const STAGGER_MS$1 = 60;
const HEX = /^#[0-9a-f]{6}$/i;
const DIFF$1 = /^\+(\d+)\s*[−-](\d+)$/;
const NUMBER = /^[+−-]?[$€£]?\d[\d.,]*\s?(%|ms|s|min|h|kb|mb|gb|x|×)?$/i;
const CODE$2 = /^[^\s]*[/_.:@][^\s]*$/;
const kindOfCell = (cell) => {
  const text = cell.trim();
  if (HEX.test(text)) {
    return "colour";
  }
  if (DIFF$1.test(text)) {
    return "diff";
  }
  if (NUMBER.test(text)) {
    return "number";
  }
  return CODE$2.test(text) && text.length > 1 ? "code" : "text";
};
const measure = (text, isMono) => measure$1(text, isMono, SIZE);
const measureHead = (text) => measure$1(text, false, HEAD_SIZE) + [...text].length * HEAD_SIZE * 0.1;
const isMonoKind = (kind) => kind !== "text";
const wrapCell = (text, width, { isMono, maxLines = 1 / 0 }) => wrapLines(text, width, { maxLines, measure: (line) => measure(line, isMono) });
const longestWord = (text, widthOf) => Math.max(0, ...text.split(/\s+/).filter(Boolean).map(widthOf));
function cellWidths(cell) {
  const kind = kindOfCell(cell);
  const isMono = isMonoKind(kind);
  const natural = measure(cell, isMono) + (kind === "colour" ? 22 : 0);
  const isWrapped = kind === "text" || kind === "code";
  return { natural, least: isWrapped ? longestWord(cell, (line) => measure(line, isMono)) : natural };
}
function naturalWidths(table) {
  return table.header.map((header, col) => {
    const cells = table.rows.map((row) => cellWidths(row[col] ?? "").natural);
    return Math.max(MIN_COL, Math.ceil(Math.max(measureHead(upper(header)), ...cells)));
  });
}
function leastWidths(table) {
  return table.header.map((header, col) => {
    const cells = table.rows.map((row) => cellWidths(row[col] ?? "").least);
    return Math.max(MIN_COL, Math.ceil(Math.max(longestWord(upper(header), measureHead), ...cells)));
  });
}
function fitColumns(natural, width, { reserve = 0, least = [] } = {}) {
  const room = width - PAD_X * 2 - reserve - COL_GAP * (natural.length - 1);
  const total = natural.reduce((sum, w) => sum + w, 0);
  if (total <= room) {
    return natural.map((w) => w + (room - total) * w / total);
  }
  const fair = room / natural.length;
  const starts = natural.map((w, i) => w <= fair ? w : Math.min(fair, Math.max(MIN_COL, least[i] ?? MIN_COL)));
  const spare = Math.max(0, room - starts.reduce((sum, w) => sum + w, 0));
  const wants = natural.map((w, i) => w <= fair ? 0 : Math.max(0, w - (starts[i] ?? 0)));
  const wanted = wants.reduce((sum, w) => sum + w, 0);
  return starts.map((w, i) => w + (wanted === 0 ? 0 : spare * (wants[i] ?? 0) / wanted));
}
const ANCHORS = { left: "start", center: "middle", right: "end" };
const anchorOf = (align) => ANCHORS[align];
const ANCHOR_SHARE = { left: 0, center: 0.5, right: 1 };
const xOf = (left, width, align) => left + width * ANCHOR_SHARE[align];
function layoutCell(text, width) {
  const kind = kindOfCell(text);
  const isWrapped = kind === "text" || kind === "code";
  return { kind, text, lines: isWrapped ? wrapCell(text, width, { isMono: kind === "code" }) : [text] };
}
function cellMarkup(cell, { left, width, align, rowH, palette }) {
  const isMono = isMonoKind(cell.kind);
  const font = isMono ? `font-family="${MONO}" font-size="${SIZE - 0.5}"` : "";
  const blockH = cell.lines.length * LINE_H$1;
  const firstY = (rowH - blockH) / 2 + LINE_H$1 / 2 + 5;
  const middle = rowH / 2;
  if (cell.kind === "colour") {
    const x = align === "right" ? left + width - measure(cell.text, true) - 22 : left;
    return `<circle cx="${x + 6}" cy="${middle}" r="6" fill="${cell.text}" stroke="${palette.muted}"/><text x="${x + 22}" y="${middle + 5}" ${font} fill="${palette.fg}">${escape(cell.text)}</text>`;
  }
  if (cell.kind === "diff") {
    const [, added = "0", removed = "0"] = DIFF$1.exec(cell.text.trim()) ?? [];
    return `<text x="${xOf(left, width, align)}" y="${middle + 5}" text-anchor="${anchorOf(align)}" ${font}><tspan fill="${palette.ok}">+${added}</tspan><tspan fill="${palette.muted}"> </tspan><tspan fill="${palette.err}">−${removed}</tspan></text>`;
  }
  return cell.lines.map((line, i) => `<text x="${xOf(left, width, align)}" y="${firstY + i * LINE_H$1}" text-anchor="${anchorOf(align)}" ${font} fill="${palette.fg}" class="${cell.kind === "number" ? "num" : ""}">${escape(line)}</text>`).join("");
}
const tableStyle = (palette, cardWidth) => [
  `text{font-size:${SIZE}px}`,
  `.head{font-size:${HEAD_SIZE}px;font-weight:600;letter-spacing:.1em;fill:${palette.muted}}`,
  `.num{font-variant-numeric:tabular-nums}`,
  `.row{opacity:0;animation:rise .5s cubic-bezier(.2,.8,.2,1) forwards}`,
  `.rule{stroke-dasharray:${cardWidth};stroke-dashoffset:${cardWidth};animation:draw .8s cubic-bezier(.6,0,.2,1) .05s forwards}`,
  `@keyframes rise{from{opacity:0;transform:translateY(6px)}to{opacity:1}}`,
  `@keyframes draw{to{stroke-dashoffset:0}}`,
  `@media (prefers-reduced-motion:reduce){.row,.rule{animation:none;opacity:1;stroke-dashoffset:0}}`
].join("");
function headerMarkup({ widths, lefts, align, labels }) {
  return labels.flatMap((lines, i) => lines.map((line, j) => `<text x="${xOf(lefts[i] ?? 0, widths[i] ?? 0, align(i))}" y="${HEADER_MID + 4 + j * HEAD_LINE_H}" text-anchor="${anchorOf(align(i))}" class="head">${escape(line)}</text>`)).join("");
}
function rowsMarkup(table, grid, { palette, width: cardWidth }) {
  const { widths, lefts, align, headerH } = grid;
  const laid = table.rows.map((row) => row.map((cell, i) => layoutCell(cell, (widths[i] ?? MIN_COL) - (kindOfCell(cell) === "colour" ? 22 : 0))));
  const heights = laid.map((cells) => Math.max(MIN_ROW_H, Math.max(...cells.map((cell) => cell.lines.length)) * LINE_H$1 + ROW_PAD_Y * 2));
  const tops = heights.map((_, r) => headerH + heights.slice(0, r).reduce((sum, h) => sum + h, 0));
  const rows = laid.map((cells, r) => {
    const rowH = heights[r] ?? MIN_ROW_H;
    const markup = cells.map((cell, i) => cellMarkup(cell, { left: lefts[i] ?? 0, width: widths[i] ?? 0, align: align(i), rowH, palette })).join("");
    const band = r % 2 === 1 ? `fill="${palette.fg}" fill-opacity=".05"` : 'fill="none"';
    return `<g transform="translate(0 ${tops[r] ?? 0})"><g class="row" style="animation-delay:${120 + r * STAGGER_MS$1}ms"><rect class="bg" x="0" y="0" width="${cardWidth}" height="${rowH}" ${band}/>${markup}</g></g>`;
  }).join("");
  return { rows, height: headerH + heights.reduce((sum, h) => sum + h, 0) + 6 };
}
function tableSvg(table, { palette, width, hasControl = false }) {
  const cardWidth = Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));
  const reserve = hasControl ? CONTROL_SLOT : 0;
  const widths = fitColumns(naturalWidths(table), cardWidth, { reserve, least: leastWidths(table) });
  const lefts = widths.map((_, i) => PAD_X + widths.slice(0, i).reduce((sum, w) => sum + w + COL_GAP, 0));
  const labels = table.header.map((cell, i) => wrapLines(upper(cell), widths[i] ?? MIN_COL, { measure: measureHead }));
  const headerH = HEADER_H$1 + (Math.max(1, ...labels.map((lines) => lines.length)) - 1) * HEAD_LINE_H;
  const grid = { widths, lefts, align: (i) => table.align[i] ?? "left", labels, headerH };
  const { rows, height } = rowsMarkup(table, grid, { palette, width: cardWidth });
  const body = [
    headerMarkup(grid),
    `<line class="rule" x1="${PAD_X}" y1="${headerH - 1}" x2="${cardWidth - PAD_X - reserve}" y2="${headerH - 1}" stroke="${palette.user}" stroke-width="1" stroke-linecap="square"/>`,
    rows
  ].join("");
  return {
    source: svgCard({ width: cardWidth, height, palette, style: tableStyle(palette, cardWidth), body }),
    width: cardWidth,
    height,
    alt: [table.header.join(" | "), ...table.rows.map((row) => row.join(" | "))].join(`
`)
  };
}

const HEADER_H = 56;
const LINE_H = 20;
const CODE$1 = 12.5;
const MAX_CARD_LINES = 24;
const PROMPT = '<path d="M5 7l5 5-5 5"/><path d="M12 18h7"/>';
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;
function shellOutputOf(output) {
  const record = typeof output === "object" && output !== null ? output : {};
  if (typeof record.stdout !== "string" || typeof record.stderr !== "string") {
    return null;
  }
  return {
    stdout: record.stdout,
    stderr: record.stderr,
    interrupted: record.interrupted === true,
    ...typeof record.timedOutAfterMs === "number" ? { timedOutAfterMs: record.timedOutAfterMs } : {},
    ...typeof record.returnCodeInterpretation === "string" ? { returnCodeInterpretation: record.returnCodeInterpretation } : {}
  };
}
function streamLines(text, isErr) {
  const lines = text.replace(ANSI, "").replace(/\r/g, "").replace(/\t/g, "  ").split(`
`);
  const end = lines.length - [...lines].reverse().findIndex((line) => line.trim() !== "");
  return lines.every((line) => line.trim() === "") ? [] : lines.slice(0, end).map((line) => ({ text: line, isErr }));
}
const outputLines = (output) => [...streamLines(output.stdout, false), ...streamLines(output.stderr, true)];
const fitsCard = (output) => outputLines(output).length <= MAX_CARD_LINES;
function statusOf(output, isErrored, palette) {
  if (output.interrupted) {
    return { text: say$1().stopped, color: palette.warn };
  }
  if (output.timedOutAfterMs !== undefined) {
    return { text: say$1().timedOut, color: palette.warn };
  }
  return isErrored ? { text: say$1().failed, color: palette.err } : { text: say$1().ok, color: palette.ok };
}
function lineColor(line, palette) {
  if (line.isNote === true) {
    return palette.muted;
  }
  return line.isErr ? palette.err : palette.fg;
}
function outputRow(line, i, { palette, width }) {
  const top = HEADER_H + 6 + i * LINE_H;
  return `<g class="rise" ${riseDelay(i, 22)}><text x="20" y="${top + 14}" font-family="${MONO}" font-size="${CODE$1}" style="fill:${lineColor(line, palette)}" xml:space="preserve">${escape(fitText(line.text, width - 40, { isMono: true, size: CODE$1 }))}</text></g>`;
}
function terminalSvg(output, isErrored, frame) {
  const { palette, width, hasControl = false } = frame;
  const lines = outputLines(output);
  const status = statusOf(output, isErrored, palette);
  const shown = lines.length === 0 ? [{ text: say$1().noOutput, isErr: false, isNote: true }] : lines;
  const rows = shown.map((line, i) => outputRow(line, i, frame));
  const height = HEADER_H + 6 + Math.max(1, lines.length) * LINE_H + 10;
  const note = output.returnCodeInterpretation === undefined ? say$1().output : `${say$1().output} · ${output.returnCodeInterpretation}`;
  const header = [
    strokeIcon(PROMPT, { x: 16, y: HEADER_MID - 9, size: 18, color: palette.fg }),
    `<text x="42" y="${HEADER_MID + 4}" font-size="12" style="fill:${palette.muted}">${escape(note)}</text>`,
    pill(palette, { right: width - 16 - (hasControl ? CONTROL_SLOT : 0), y: HEADER_MID - 10, text: status.text, color: status.color }),
    `<line x1="0" y1="${HEADER_H - 0.5}" x2="${width}" y2="${HEADER_H - 0.5}" stroke="${palette.muted}" stroke-opacity=".3"/>`
  ].join("");
  return {
    source: svgCard({ width, height, palette, body: header + rows.join("") }),
    width,
    height,
    alt: lines.map((line) => line.text).join(`
`) || say$1().noOutput
  };
}

const sourceFor = (look, built) => look.isFramed === true ? built.source : settled(built.source);
function cardWithCopy(look, { Svg, built, key, text }) {
  const { Box, Button } = look.ui;
  const copy = look.copy;
  return h(Box, {
    marginY: 1,
    alignSelf: "flex-start"
  }, h(Svg, {
    source: sourceFor(look, built),
    alt: built.alt
  }), copy === undefined ? "" : h(Box, {
    position: "absolute",
    top: 1,
    right: 3
  }, h(Button, {
    key,
    label: say$1().copy,
    plain: true,
    dimColor: true,
    onPress: () => copy(text)
  })));
}
function tableCard(look, table, { Svg, columns, key }) {
  const card = tableSvg(table, { palette: look.skin.palette, width: cardWidth(columns), hasControl: look.copy !== undefined });
  return cardWithCopy(look, { Svg, built: card, key, text: tableMarkdown(table) });
}
function card(look, Svg, built) {
  const { Box } = look.ui;
  return h(Box, {
    marginY: 1
  }, h(Svg, {
    source: sourceFor(look, built),
    alt: built.alt
  }));
}
function codeCard(look, { lang, code, Svg, columns, key = "copy-code" }) {
  const built = codeSvg(code, lang, { palette: look.skin.palette, width: cardWidth(columns), hasControl: look.copy !== undefined });
  return cardWithCopy(look, { Svg, built, key, text: code });
}
function diffCard(look, { Svg, input, shownPath, columns }) {
  return card(look, Svg, diffSvg(input, shownPath, { palette: look.skin.palette, width: cardWidth(columns) }));
}
function terminalCard(look, { Svg, output, isErrored, columns }) {
  const text = [output.stdout, output.stderr].filter((part) => part.trim() !== "").join(`
`);
  const withCopy = text === "" ? { ...look, copy: undefined } : look;
  const built = terminalSvg(output, isErrored, { palette: look.skin.palette, width: cardWidth(columns), hasControl: withCopy.copy !== undefined });
  return cardWithCopy(withCopy, { Svg, built, key: "copy-output", text });
}
function codeSegment(look, segment, { Svg, maxWidth, key }) {
  const { Box, Markdown } = look.ui;
  return Svg === undefined ? h(Box, {
    flexDirection: "column"
  }, h(Markdown, {
    text: segment.raw
  }), copyRow(look, key, segment.code)) : codeCard(look, { lang: segment.lang, code: segment.code, Svg, columns: maxWidth, key });
}
function replyRows(look, { segments, maxWidth, Svg }) {
  const { Box, Markdown } = look.ui;
  return h(Box, {
    flexDirection: "column"
  }, segments.map((segment, i) => {
    if (segment.kind === "text") {
      return h(Markdown, {
        text: hardBreaks(segment.text)
      });
    }
    if (segment.kind === "code") {
      return codeSegment(look, segment, { Svg, maxWidth, key: `copy-${i}` });
    }
    return Svg === undefined ? tableRows(look, segment, { maxWidth, control: copyButton(look, `copy-${i}`, tableMarkdown(segment)) }) : tableCard(look, segment, { Svg, columns: maxWidth, key: `copy-${i}` });
  }));
}

const SAID_KEY = "plain-0";
const isEngine = (node) => typeof node === "object" && node !== null && node.type === "engine";
function ownOf(beneath) {
  if (isEngine(beneath))
    return null;
  const node = beneath;
  if (node.type !== "Box" || !Array.isArray(node.children) || !node.children.some(isEngine))
    return beneath;
  const kept = node.children.filter((child) => !isEngine(child));
  return kept.length === 0 ? null : { ...beneath, children: kept };
}
function firstWords(node) {
  if (typeof node === "string")
    return node.trim() === "" ? null : { words: node, markdown: null };
  const el = node;
  if (el?.type === "Markdown" && typeof el.props?.text === "string") {
    const words = el.props.text.replace(/\[((?:\\.|[^\]\\])*)\]\(<[^>]*>\)/g, "$1").replace(/\\(.)/g, "$1");
    return { words, markdown: el.props.text };
  }
  for (const child of el?.children ?? []) {
    const found = firstWords(child);
    if (found !== null)
      return found;
  }
  return null;
}
const squeezed = (text) => text.replace(/\s+/g, " ").trim();
const isSaid = (words, lead) => words === lead || words.startsWith(`${lead} · `);
const isCard = (node) => node?.type === "Box" && node.props?.display === "none";
function firstOf(node, is) {
  if (is(node))
    return node;
  return (node?.children ?? []).map((child) => firstOf(child, is)).find((found) => found !== undefined);
}
function saidBeneath(beneath, lead) {
  const node = beneath;
  if (node.type !== "Box" || !Array.isArray(node.children) || !node.children.some(isEngine))
    return { beneath, linked: null };
  let linked = null;
  let icon;
  let card;
  const kept = node.children.filter((child) => {
    if (isEngine(child) || linked !== null || child?.props?.key !== SAID_KEY)
      return true;
    const said = firstWords(child);
    if (said === null || !isSaid(squeezed(said.words), squeezed(lead)))
      return true;
    linked = said.markdown;
    icon = firstOf(child, (part) => part?.type === "Svg");
    card = firstOf(child, isCard);
    return false;
  });
  return { beneath: { ...beneath, children: kept }, linked, card, icon };
}
function withBeneath(look, row, beneath, card) {
  const { Box } = look.ui;
  const own = ownOf(beneath);
  if (card !== undefined)
    return h(Box, {
      flexDirection: "column",
      gap: 1
    }, h(Box, {
      key: "plain-peek",
      flexDirection: "column"
    }, row, card), own);
  return own === null ? row : h(Box, {
    flexDirection: "column",
    gap: 1
  }, row, own);
}

const PUNCT = /[!-/:-@[-`{-~]/;
const AUTOLINK = /^<([a-z][a-z0-9+.-]{1,31}:[^<>\s]*)>/i;
const HTML_TAG = /^<\/?[a-z]/i;
const BARE = /^https?:\/\/[^\s<]+/;
const BARE_TAIL = /[?!.,:*_~'"]+$/;
const ALNUM = /[\p{L}\p{N}]/u;
const MARK_PUNCT = /[\p{P}\p{S}]/u;
const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i;
const BARE_AFTER = new Set(["", "(", "*", "_", "~"]);
const at = (src, i) => src[i] ?? "";
const isSpace = (ch) => ch === "" || /\s/.test(ch);
const isPunct = (ch) => MARK_PUNCT.test(ch);
const canBareStart = (before) => BARE_AFTER.has(before) || isSpace(before);
function flanks(mark, before, after) {
  const isLeft = !isSpace(after) && (!isPunct(after) || isSpace(before) || isPunct(before));
  const isRight = !isSpace(before) && (!isPunct(before) || isSpace(after) || isPunct(after));
  if (mark !== "_")
    return { canOpen: isLeft, canClose: isRight };
  return { canOpen: isLeft && (!isRight || isPunct(before)), canClose: isRight && (!isLeft || isPunct(after)) };
}
function runOf(src, i) {
  let n = 0;
  while (src[i + n] === src[i])
    n += 1;
  return n;
}
function closeBracket(src, i) {
  let depth = 0;
  for (let j = i;j < src.length; j += 1) {
    if (src[j] === "\\")
      j += 1;
    else if (src[j] === "[")
      depth += 1;
    else if (src[j] === "]" && --depth === 0)
      return j;
  }
  return -1;
}
function destOf$1(src, open) {
  if (src[open + 1] === "<") {
    const close = src.indexOf(">", open + 2);
    return close > 0 && src[close + 1] === ")" ? { href: src.slice(open + 2, close), end: close + 2 } : null;
  }
  let depth = 0;
  for (let j = open + 1;j < src.length; j += 1) {
    const ch = src[j] ?? "";
    if (ch === "\\")
      j += 1;
    else if (isSpace(ch))
      return null;
    else if (ch === "(")
      depth += 1;
    else if (ch === ")" && depth-- === 0)
      return { href: src.slice(open + 1, j).replace(/\\(.)/g, "$1"), end: j + 1 };
  }
  return null;
}
function bareAt(src, i) {
  const found = BARE.exec(src.slice(i))?.[0];
  if (found === undefined)
    return null;
  let url = found.replace(BARE_TAIL, "");
  while (url.endsWith(")") && url.split(")").length > url.split("(").length)
    url = url.slice(0, -1).replace(BARE_TAIL, "");
  return url;
}
function codeAt(src, i, style) {
  const n = runOf(src, i);
  const fence = "`".repeat(n);
  let close = src.indexOf(fence, i + n);
  while (close > 0 && runOf(src, close) !== n)
    close = src.indexOf(fence, close + runOf(src, close));
  if (close < 0)
    return "literal";
  const body = src.slice(i + n, close);
  if (/[*\]]/.test(body))
    return null;
  const text = body.trim() !== "" && body.length > 1 && body.startsWith(" ") && body.endsWith(" ") ? body.slice(1, -1) : body;
  return { pieces: [{ ...style, code: true, text }], end: close + n };
}
function linkAt(src, i, style) {
  const close = closeBracket(src, i);
  if (close > 0 && src[close + 1] === "[")
    return null;
  if (close < 0 || src[close + 1] !== "(")
    return "literal";
  const dest = destOf$1(src, close + 1);
  if (dest === null || style.href !== undefined)
    return null;
  const label = parseRun(src.slice(i + 1, close), { ...style, href: dest.href });
  return label === null ? null : { pieces: label, end: dest.end };
}
function closerOf(src, i, n) {
  const mark = at(src, i);
  for (let j = src.indexOf(mark, i + n);j >= 0; j = src.indexOf(mark, j + runOf(src, j))) {
    const run = runOf(src, j);
    const { canOpen, canClose } = flanks(mark, at(src, j - 1), at(src, j + run));
    if (canClose && run === n)
      return j;
    if (canClose || canOpen)
      return null;
  }
  return "none";
}
function emphasisAt(src, i, style) {
  const mark = at(src, i);
  const n = runOf(src, i);
  if (mark === "~" && n !== 2)
    return src.indexOf("~", i + n) < 0 ? "literal" : null;
  if (!flanks(mark, at(src, i - 1), at(src, i + n)).canOpen)
    return "literal";
  const close = n > 3 ? null : closerOf(src, i, n);
  if (close === "none")
    return "literal";
  if (close === null)
    return null;
  const inner = mark === "~" ? { ...style, strike: true } : { ...style, ...n !== 1 ? { bold: true } : {}, ...n !== 2 ? { italic: true } : {} };
  const pieces = parseRun(src.slice(i + n, close), inner);
  return pieces === null ? null : { pieces, end: close + n };
}
function angleAt(src, i, style) {
  const auto = AUTOLINK.exec(src.slice(i));
  if (auto !== null && style.href === undefined)
    return { pieces: [{ ...style, href: auto[1], text: auto[1] ?? "" }], end: i + auto[0].length };
  return HTML_TAG.test(src.slice(i)) || /^<[!?]/.test(src.slice(i)) || /^<[^\s>]+@[^\s>]+>/.test(src.slice(i)) ? null : "literal";
}
function stepAt(src, i, style) {
  const ch = at(src, i);
  if (ch === "`")
    return codeAt(src, i, style);
  if (ch === "[")
    return linkAt(src, i, style);
  if (ch === "<")
    return angleAt(src, i, style);
  if (ch === "*" || ch === "_" || ch === "~")
    return emphasisAt(src, i, style);
  if (ch === "!" && at(src, i + 1) === "[")
    return null;
  if (/^www\./i.test(src.slice(i)) && !ALNUM.test(at(src, i - 1)))
    return null;
  const bare = ch === "h" && canBareStart(at(src, i - 1)) && style.href === undefined ? bareAt(src, i) : null;
  return bare === null ? "literal" : { pieces: [{ ...style, href: bare, text: bare }], end: i + bare.length };
}
function parseRun(src, style) {
  const out = [];
  let text = "";
  const flush = () => {
    if (text !== "")
      out.push({ ...style, text });
    text = "";
  };
  for (let i = 0;i < src.length; ) {
    const ch = at(src, i);
    if (ch === "\\" && PUNCT.test(at(src, i + 1))) {
      text += at(src, i + 1);
      i += 2;
      continue;
    }
    const step = stepAt(src, i, style);
    if (step === null)
      return null;
    if (step === "literal") {
      const n = "`*_~".includes(ch) ? runOf(src, i) : 1;
      text += src.slice(i, i + n);
      i += n;
      continue;
    }
    flush();
    out.push(...step.pieces);
    i = step.end;
  }
  flush();
  return out;
}
const parseInline = (line) => ENTITY.test(line) ? null : parseRun(line, {});

const MAX_TEXT = 9000;
const HINT = /\]\(|<[a-z][a-z0-9+.-]*:|https?:\/\/|www\./i;
const WHOLE_ONLY = [/^ {0,3}\[[^\]]+\]:/m, /\[\^/, /^ {0,3}<[a-z/!?]/im, /^[ \t]+(```|~~~)/m];
const FENCE = /^(```|~~~)/;
const LIST_ITEM = /^( *)([-*+]|(\d{1,9})[.)])( +)(.*)$/;
const NOT_DRAWN = /^ {0,3}(#{1,6}(\s|$)|>|\||(\*\s*){3,}$|(-\s*){3,}$|(_\s*){3,}$|=+\s*$)|^\s*\|?\s*:?-+:?\s*\|/;
const RELATIVE_LINK = /\]\(\s*<?(?!(?:https?|file|mailto):)/i;
const HARD_BREAK = /( {2,}|\\)$/;
const TRAILING_SPACES = / +$/;
const MAX_GAP = 4;
const BULLETS = ["•", "◦", "▪"];
function markerOf(reading, item) {
  let sibling;
  while ((reading.open.at(-1)?.content ?? -1) > item.indent)
    sibling = reading.open.pop();
  const depth = reading.open.length;
  const delimiter = item.mark.slice(-1);
  let count = null;
  if (item.number !== undefined)
    count = typeof sibling?.count === "number" && sibling.delimiter === delimiter ? sibling.count + 1 : Number(item.number);
  reading.open.push({ content: item.indent + item.mark.length + item.gap, count, delimiter });
  return count === null ? BULLETS[depth % BULLETS.length] ?? "•" : `${count}.`;
}
function rowOf(line, reading, isLast) {
  const text = line.replace(isLast ? TRAILING_SPACES : HARD_BREAK, "");
  const item = LIST_ITEM.exec(text);
  if (item !== null) {
    const [, spaces = "", mark = "", number, gap = "", content = ""] = item;
    if (gap.length > MAX_GAP || /^\[[ xX]\]( |$)/.test(content))
      return null;
    const pieces = parseInline(content);
    const marker = markerOf(reading, { indent: spaces.length, mark, gap: gap.length, number });
    return pieces === null ? null : { indent: spaces.length, marker, pieces };
  }
  const pieces = parseInline(text.trimStart());
  return pieces === null ? null : { indent: reading.open.at(-1)?.content ?? 0, marker: "", pieces };
}
function rowsOf(block, reading) {
  const lines = block.split(`
`);
  if (lines.some((line) => NOT_DRAWN.test(line)))
    return null;
  if (!LIST_ITEM.test(lines[0] ?? ""))
    reading.open = [];
  const rows = lines.map((line, i) => rowOf(line, reading, i === lines.length - 1));
  return rows.every((row) => row !== null) ? rows : null;
}
function chunksOf(text) {
  const chunks = [];
  let current = [];
  let fence = null;
  for (const line of text.split(`
`)) {
    const mark = FENCE.exec(line)?.[1];
    if (fence !== null || mark !== undefined) {
      current.push(line);
      if (fence === null)
        fence = mark ?? null;
      else if (line.trim() === fence)
        fence = null;
    } else if (line.trim() === "") {
      if (current.length > 0)
        chunks.push(current.join(`
`));
      current = [];
    } else
      current.push(line);
  }
  if (current.length > 0)
    chunks.push(current.join(`
`));
  return fence === null ? chunks : null;
}
const isOwnRows = (chunk) => HINT.test(chunk) && !FENCE.test(chunk);
const BLOCK_IN_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+(?:#{1,6}\s|>|\||\[[ xX]\]\s)/m;
function blockOf(chunk, reading, isInRun) {
  if (/^\s/.test(chunk) && !LIST_ITEM.test(chunk.split(`
`)[0] ?? ""))
    return null;
  const rows = isOwnRows(chunk) || isInRun && !FENCE.test(chunk) && !BLOCK_IN_ITEM.test(chunk) ? rowsOf(chunk, reading) : null;
  if (rows !== null)
    return { kind: "rows", rows };
  reading.open = [];
  return RELATIVE_LINK.test(chunk) ? null : { kind: "markdown", text: chunk };
}
const isListChunk = (chunk) => LIST_ITEM.test(chunk?.split(`
`)[0] ?? "");
function linkedRuns(chunks) {
  const marks = chunks.map(() => false);
  let from = 0;
  while (from < chunks.length) {
    let to = from;
    while (to < chunks.length && isListChunk(chunks[to]))
      to++;
    if (to > from && chunks.slice(from, to).some(isOwnRows))
      marks.fill(true, from, to);
    from = Math.max(to, from + 1);
  }
  return marks;
}
function isListSplit(chunks, blocks) {
  return blocks.some((block, i) => {
    if (block.kind !== "markdown" || !isListChunk(chunks[i]))
      return false;
    const neighbours = [i - 1, i + 1].filter((at) => blocks[at]?.kind === "rows" && isListChunk(chunks[at]));
    return neighbours.length > 0;
  });
}
function joined(blocks) {
  return blocks.reduce((out, block) => {
    const last = out.at(-1);
    if (block.kind === "markdown" && last?.kind === "markdown")
      return [...out.slice(0, -1), { kind: "markdown", text: `${last.text}

${block.text}` }];
    return [...out, block];
  }, []);
}
function linkBlocks(text) {
  if (text.length > MAX_TEXT || !HINT.test(text) || WHOLE_ONLY.some((rule) => rule.test(text)))
    return null;
  const chunks = chunksOf(text);
  if (chunks === null)
    return null;
  const reading = { open: [] };
  const runs = linkedRuns(chunks);
  const blocks = chunks.map((chunk, i) => blockOf(chunk, reading, runs[i] === true));
  if (!blocks.every((block) => block !== null) || isListSplit(chunks, blocks))
    return null;
  return blocks.some((block) => block.kind === "rows") ? joined(blocks) : null;
}

const CODE_HOSTS = new Set(["github.com", "gist.github.com", "gitlab.com", "bitbucket.org", "codeberg.org"]);
const CHANGE_PATH = /^\/[^/]+\/[^/]+(?:\/-)?\/(?:pull|pulls|issues|merge_requests|pull-requests)\/\d+/;
const CLAUDE_HOSTS = new Set(["claude.ai", "claude.com"]);
const CLAUDE_PATH = /^\/(?:chat|code|project|artifact|share)s?\//;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const SCHEME$3 = /^([a-z][a-z0-9+.-]*):/i;
const MEDIA_HOSTS = new Set(["youtube.com", "youtu.be", "vimeo.com", "twitch.tv", "x.com", "twitter.com", "reddit.com", "instagram.com", "tiktok.com"]);
const DOCS_HOST = /^(docs|doc|developer|developers|learn|wiki|help|support|manual)\.|(^|\.)(readthedocs\.io|wikipedia\.org|developer\.mozilla\.org|npmjs\.com|pypi\.org|stackoverflow\.com)$/;
const DOCS_PATH = /^\/(docs|documentation|reference|guide|guides|manual|wiki)(\/|$)/;
function webKind(url) {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (CLAUDE_HOSTS.has(host) && CLAUDE_PATH.test(url.pathname))
    return "claude";
  if (CODE_HOSTS.has(host))
    return CHANGE_PATH.test(url.pathname) ? "change" : "code";
  if (url.protocol === "http:" && !LOCAL_HOSTS.has(host))
    return "risky";
  if (MEDIA_HOSTS.has(host) || MEDIA_HOSTS.has(host.replace(/^(m|old|music)\./, "")))
    return "media";
  return DOCS_HOST.test(host) || DOCS_PATH.test(url.pathname) ? "docs" : "web";
}
function linkKind(href) {
  const scheme = SCHEME$3.exec(href)?.[1]?.toLowerCase();
  if (scheme === undefined || scheme.length === 1)
    return href.trim() === "" ? "risky" : "file";
  if (scheme === "file")
    return "file";
  if (scheme === "claude")
    return "claude";
  if (scheme === "mailto")
    return "web";
  if (scheme !== "http" && scheme !== "https")
    return "risky";
  try {
    return webKind(new URL(href));
  } catch {
    return "risky";
  }
}

const DRIVE = /^[A-Za-z]:(?=[\\/]|$)/;
const UNC = /^\\\\[^\\/]+[\\/]/;
const BASH_DRIVE = /^\/([A-Za-z])(?=\/|$)/;
const isWindowsPath = (path) => DRIVE.test(path) || UNC.test(path);
const slashed = (path) => isWindowsPath(path) ? path.replace(/\\/g, "/") : path;
const isRootedPath = (path) => path.startsWith("/") || isWindowsPath(path);
const fromBash = (path, cwd) => isWindowsPath(cwd) ? path.replace(BASH_DRIVE, (_, drive) => `${drive.toUpperCase()}:`) : path;
function absoluteOf(path, cwd) {
  const own = isWindowsPath(cwd) ? path.replace(/\\/g, "/") : slashed(path);
  const whole = isRootedPath(path) ? fromBash(slashed(path), cwd) : `${slashed(cwd).replace(/\/+$/, "")}/${own}`;
  if (!isRootedPath(whole))
    return null;
  const drive = DRIVE.exec(whole)?.[0] ?? (whole.startsWith("//") ? "/" : "");
  const parts = [];
  for (const part of whole.slice(drive.length).split("/")) {
    if (part === "" || part === ".")
      continue;
    if (part === "..")
      parts.pop();
    else
      parts.push(part);
  }
  return `${drive}/${parts.join("/")}`;
}
const samePathKey = (path) => isWindowsPath(path) ? slashed(path).replace(/\/+$/, "").toLowerCase() : path.replace(/(?<=.)\/+$/, "");
function isInside(path, dir) {
  const [inner, outer] = [samePathKey(path), samePathKey(dir)];
  return outer !== "" && (inner === outer || inner.startsWith(outer === "/" ? "/" : `${outer}/`));
}
const fileUrl = (path) => {
  const own = slashed(path);
  if (own.startsWith("//"))
    return `file:${own}`;
  return own.startsWith("/") ? `file://${own}` : `file:///${own}`;
};

const LINK_ROLE = { file: "write", docs: "write", change: "run", code: "read", web: "ok", claude: "web", media: "err", risky: "err" };
const MARKDOWN_MARKS = /([\\`*_{}[\]<>#|~!])/g;
const SCHEME$2 = /^[a-z][a-z0-9+.-]+:/i;
const LINKABLE = /^(https:|http:\/\/localhost(?=[:/]|$))/i;
const isFile = (piece) => piece.href !== undefined && !piece.href.startsWith("#") && linkKind(piece.href) === "file";
const isMarkdownOnly = (piece) => piece.href !== undefined && !LINKABLE.test(piece.href);
const isColouredRow = (row) => !row.pieces.some(isMarkdownOnly) && row.pieces.some((piece) => piece.href !== undefined);
const hasColour = (blocks) => blocks.some((block) => block.kind === "rows" && block.rows.some(isColouredRow));
function fileHref(href, cwd) {
  if (SCHEME$2.test(href) || href.startsWith("~"))
    return href;
  const path = absoluteOf(href, cwd);
  return path === null ? href : fileUrl(encodeURI(path));
}
function codeMarkdown(text) {
  const ticks = "`".repeat((text.match(/`+/g) ?? [""]).reduce((most, run) => Math.max(most, run.length), 0) + 1);
  const isStripped = text.trim() !== "" && text.startsWith(" ") && text.endsWith(" ");
  const pad = text.startsWith("`") || text.endsWith("`") || isStripped ? " " : "";
  return `${ticks}${pad}${text}${pad}${ticks}`;
}
const destOf = (href) => href.replace(/</g, "%3C").replace(/>/g, "%3E");
function pieceMarkdown(piece, cwd) {
  let text = piece.code === true ? codeMarkdown(piece.text) : piece.text.replace(MARKDOWN_MARKS, "\\$1");
  if (piece.strike === true)
    text = `~~${text}~~`;
  if (piece.italic === true)
    text = `*${text}*`;
  if (piece.bold === true)
    text = `**${text}**`;
  return piece.href === undefined ? text : `[${text}](<${destOf(isFile(piece) ? fileHref(piece.href, cwd) : piece.href)}>)`;
}
const BLOCK_START = /^(\s*)([-+]|\d{1,9}(?=[.)]))(?=[.)]?(\s|$))/;
function rowMarkdown(pieces, cwd) {
  const line = pieces.map((piece) => pieceMarkdown(piece, cwd)).join("");
  const start = BLOCK_START.exec(line);
  if (start === null)
    return line;
  const [whole, lead = "", mark = ""] = start;
  return /^\d/.test(mark) ? `${whole}\\${line.slice(whole.length)}` : `${lead}\\${mark}${line.slice(whole.length)}`;
}
function pieceView(draw, piece) {
  const { Link, Text } = draw.ui;
  const isPlain = piece.bold !== true && piece.italic !== true && piece.strike !== true && piece.code !== true && piece.href === undefined;
  if (isPlain)
    return piece.text;
  const color = piece.href === undefined ? undefined : draw.palette[LINK_ROLE[linkKind(piece.href)]];
  const words = h(Text, {
    bold: piece.bold,
    italic: piece.italic,
    strikethrough: piece.strike,
    mono: piece.code,
    color,
    underline: piece.href === undefined ? undefined : true
  }, piece.text);
  return piece.href === undefined ? words : h(Link, {
    href: piece.href
  }, words);
}
function rowView(draw, row) {
  const { Box, Markdown, Text } = draw.ui;
  const content = row.pieces.some(isMarkdownOnly) ? h(Markdown, {
    text: rowMarkdown(row.pieces, draw.cwd)
  }) : h(Text, null, row.pieces.map((piece) => pieceView(draw, piece)));
  if (row.marker === "" && row.indent === 0)
    return content;
  return h(Box, {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingLeft: row.indent
  }, row.marker === "" ? null : h(Box, {
    flexShrink: 0,
    width: row.marker.length + 1
  }, h(Text, null, row.marker)), h(Box, {
    flexShrink: 1
  }, content));
}
const blockView = (draw, block) => block.kind === "markdown" ? h(draw.ui.Markdown, {
  text: hardBreaks(block.text)
}) : h(draw.ui.Box, {
  flexDirection: "column"
}, block.rows.map((row) => rowView(draw, row)));
function linkRows(draw, blocks) {
  const { Box } = draw.ui;
  return h(Box, {
    flexDirection: "column",
    gap: 1
  }, blocks.map((block) => blockView(draw, block)));
}

const DEFAULT_COLUMNS = 100;

const FRAME_MS = 90;
async function userMessageView({ view, e, pass }) {
  const active = await view.active();
  if (active === null || e.surface !== "terminal" || !isOwnPrompt(e.props)) {
    return pass(e);
  }
  const look = view.look(active);
  const hasImages = await view.hasImages();
  if (hasImages)
    return promptRow(look, e.props.text, await pass({ ...e, props: { ...e.props, text: "" } }));
  return withBeneath(look, promptRow(look, e.props.text), await pass(e));
}
async function replyView({ view, e, pass }) {
  const active = await view.active();
  const segments = active?.prefs.tables === true ? cardSegments(e.props.text) : null;
  const isLinkSite = e.surface === "desktop" && e.props.isSummary !== true;
  const blocks = active?.prefs.links === true && segments === null && isLinkSite ? linkBlocks(e.props.text) : null;
  const links = blocks !== null && hasColour(blocks) ? blocks : null;
  if (active === null || segments === null && links === null) {
    return pass(e);
  }
  view.drewAt(e.viewport?.columns);
  const look = view.look(active, true);
  const own = links === null ? replyRows(look, { segments: segments ?? [], maxWidth: e.viewport?.columns ?? DEFAULT_COLUMNS, Svg: look.svg }) : linkRows({ ui: view.ui(), cwd: await view.cwd(), palette: active.skin.palette }, links);
  return withBeneath(look, pinned(e, own), await pass(e));
}
async function spinnerView({ view, e, pass }) {
  const active = await view.active();
  if (active === null) {
    return pass(e);
  }
  if (e.surface !== "terminal") {
    const look = view.look(active);
    if (look.svg === undefined)
      return pass(e);
    return withBeneath(look, desktopSpinnerRow(look, { Svg: look.svg, mode: e.props.mode, text: e.props.message ?? e.props.word }), await pass(e));
  }
  const word = pick$1(active.skin.spinner, e.props.word) ?? e.props.word;
  if (!active.prefs.shimmer || e.props.message !== null) {
    return pass({ ...e, props: { ...e.props, word } });
  }
  const frame = await view.frame();
  const startedAt = await view.startedAt();
  const elapsedMs = startedAt === 0 ? 0 : await view.now() - startedAt;
  const look = view.look(active);
  return withBeneath(look, spinnerRow(look, { word, frame, elapsedMs }), await pass(e));
}
async function turnDurationView({ view, e, pass }) {
  const active = await view.active();
  if (active === null) {
    return pass(e);
  }
  const turns = await view.turns();
  const word = pick$1(active.skin.done, e.props.word) ?? e.props.word;
  const look = view.look(active);
  return withBeneath(look, footerRow(look, { word, durationMs: e.props.durationMs, stats: turns[String(e.props.durationMs)] }), await pass(e));
}

const SCRATCHPAD = /^(\/private)?\/tmp\/claude-[^/]+\/s\/[^/]+\/scratchpad(\/|$)/;
const LEARNED_KEY = "__modzSessionFolders";
const holder = globalThis;
const learned = holder[LEARNED_KEY] ??= { real: new Map, added: new Set };
const keyOf = (dir) => absoluteOf(dir, "/") ?? dir;
const learnRealFolder = (cwd, real) => void learned.real.set(keyOf(cwd), real);
const learnAddedFolder = (dir) => void learned.added.add(dir);
const isUnder = (path, dir) => dir !== "/" && isInside(path, dir);
function fileSide(path, at) {
  const cwd = absoluteOf(at.cwd, "/") ?? "";
  const whole = absoluteOf(path, cwd);
  if (whole === null || cwd === "/" || cwd === "")
    return "outside";
  const roots = [cwd, learned.real.get(cwd) ?? cwd, ...learned.added];
  const isIn = (p) => SCRATCHPAD.test(p) || roots.some((root) => isUnder(p, root));
  const real = at.realPath === undefined ? whole : absoluteOf(at.realPath, cwd);
  return isIn(whole) && real !== null && isIn(real) ? "inside" : "outside";
}

const FILE_HREF = /\]\(\s*(?:<(file:\/\/[^>\n]+)>|(file:\/\/[^)\s]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g;
const SCHEME$1 = /^file:\/\/(localhost)?(?=\/)/i;
const DRIVE_SLASH = /^\/(?=[A-Za-z]:\/)/;
const MAX_LINKS = 256;
const MAX_HREF = 2048;
const spellings = (href) => href.includes(" ") ? [href, href.replace(/ /g, "%20")] : [href];
function fileHrefs(text) {
  const hrefs = [...text.matchAll(FILE_HREF)].flatMap((match) => spellings(match[1] ?? match[2] ?? ""));
  return [...new Set(hrefs)].filter((href) => href !== "" && href.length <= MAX_HREF).slice(0, MAX_LINKS);
}
function pathOfHref(href) {
  if (!SCHEME$1.test(href))
    return null;
  try {
    const path = decodeURIComponent(href.replace(SCHEME$1, ""));
    return path.startsWith("/") && !path.includes("\x00") ? path.replace(DRIVE_SLASH, "") : null;
  } catch {
    return null;
  }
}
function fileLinksKey(text) {
  let hash = 0;
  for (const ch of text)
    hash = Math.imul(hash, 31) + ch.charCodeAt(0) | 0;
  return `files-${(hash >>> 0).toString(36)}`;
}
function fileLinkProps(text, at) {
  const hrefs = fileHrefs(text).filter((href) => {
    const path = pathOfHref(href);
    return path !== null && fileSide(path, { cwd: at.cwd }) === "outside";
  });
  if (hrefs.length === 0)
    return {};
  const paths = new Set(hrefs.map(pathOfHref).filter((path) => path !== null));
  return {
    pressableLinks: hrefs,
    onLinkPress: (link) => {
      const path = pathOfHref(link.href);
      if (path !== null && paths.has(path))
        at.open(path);
    }
  };
}

const textOf$1 = (entry, lang) => entry[lang === "tr" ? 1 : 0];
const own = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined;
function fill(template, x = "") {
  const named = x.trim();
  return template.replace(/\[([^\]]*)\]/g, (_, part) => named ? part : "").replace(/\{x\}/g, named);
}
const READ = ["Reading a file[: {x}]", "Bir dosyayı okuyor[: {x}]", "file"];
const SEARCH = ["Searching inside files[ for “{x}”]", "Dosyaların içinde[ “{x}”] arıyor", "arg"];
const TESTS = ["Running the tests", "Testleri çalıştırıyor"];
const BUILD = ["Building the project", "Projeyi derliyor (çalışır hale getiriyor)"];
const INSTALL = ["Installing the packages the project needs", "Projenin ihtiyaç duyduğu paketleri kuruyor"];
const LINT = ["Checking the code against the style rules", "Kodun yazım kurallarına uyduğunu denetliyor"];
const TYPES = ["Checking the code for type errors", "Kodda tip hatası var mı diye denetliyor"];
const FORMAT = ["Tidying the code’s layout", "Kodun biçimini düzeltiyor"];
const SCRIPT = ["Running a script[: {x}]", "Bir betik (küçük program) çalıştırıyor[: {x}]", "first"];
const SHAPE = ["Tidying a command’s output", "Bir komutun çıktısını düzenliyor"];
const PROCESSES = ["Looking at the running programs", "Çalışan programlara bakıyor"];
const DATABASE = ["Querying the database", "Veritabanını sorguluyor"];
const ARCHIVE$1 = ["Working with an archive file", "Arşiv (sıkıştırılmış) dosyasıyla çalışıyor"];
const VERSION = ["Checking which version is installed", "Kurulu sürüme bakıyor"];
const VENV = ["Making a separate place for the project’s Python packages", "Projenin Python paketleri için ayrı bir ortam oluşturuyor"];
const MACHINE = ["Checking how this computer is doing", "Bu bilgisayarın durumuna bakıyor"];
const SCAN = ["Checking the code for security holes", "Kodda güvenlik açığı arıyor"];
const CLEAN = ["Clearing the old build files", "Eski derleme dosyalarını temizliyor"];
const SERVICE = ["Working with the {x} service", "{x} servisiyle çalışıyor"];
const COMMANDS = {
  cat: READ,
  head: READ,
  tail: READ,
  less: READ,
  more: READ,
  bat: READ,
  grep: SEARCH,
  rg: SEARCH,
  ag: SEARCH,
  ack: SEARCH,
  ls: ["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"],
  tree: ["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"],
  find: ["Looking for files", "Dosya arıyor"],
  fd: ["Looking for files", "Dosya arıyor"],
  wc: ["Counting lines", "Satırları sayıyor"],
  diff: ["Comparing two files", "İki dosyayı karşılaştırıyor"],
  sed: ["Reading part of a file[: {x}]", "Bir dosyanın bir bölümünü okuyor[: {x}]", "file"],
  awk: SHAPE,
  sort: SHAPE,
  uniq: SHAPE,
  cut: SHAPE,
  tr: SHAPE,
  xargs: SHAPE,
  tee: SHAPE,
  column: SHAPE,
  jq: ["Reading JSON data", "JSON verisini okuyor"],
  cd: ["Moving to another folder", "Başka bir klasöre geçiyor"],
  pwd: ["Checking which folder it is in", "Hangi klasörde olduğuna bakıyor"],
  mkdir: ["Making a new folder[: {x}]", "Yeni bir klasör oluşturuyor[: {x}]", "file"],
  touch: ["Making an empty file[: {x}]", "Boş bir dosya oluşturuyor[: {x}]", "file"],
  cp: ["Copying files", "Dosya kopyalıyor"],
  mv: ["Moving or renaming files", "Dosya taşıyor ya da adını değiştiriyor"],
  rm: ["Deleting a file[: {x}]", "Dosya siliyor[: {x}]", "file"],
  rmdir: ["Deleting an empty folder", "Boş bir klasörü siliyor"],
  ln: ["Making a shortcut to a file", "Bir dosyaya kısayol oluşturuyor"],
  chmod: ["Changing who may use a file", "Bir dosyanın izinlerini değiştiriyor"],
  chown: ["Changing who owns a file", "Bir dosyanın sahibini değiştiriyor"],
  echo: ["Printing a line of text[: “{x}”]", "Ekrana bir yazı yazdırıyor[: “{x}”]", "arg"],
  printf: ["Printing a line of text[: “{x}”]", "Ekrana bir yazı yazdırıyor[: “{x}”]", "arg"],
  curl: ["Fetching data from the internet[: {x}]", "İnternetten veri alıyor[: {x}]", "host"],
  wget: ["Downloading from the internet[: {x}]", "İnternetten indiriyor[: {x}]", "host"],
  kill: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  pkill: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  killall: ["Stopping a running program", "Çalışan bir programı durduruyor"],
  ps: PROCESSES,
  top: PROCESSES,
  lsof: PROCESSES,
  pgrep: PROCESSES,
  sleep: ["Waiting a moment", "Kısa bir süre bekliyor"],
  open: ["Opening a file or an app", "Bir dosyayı ya da uygulamayı açıyor"],
  which: ["Checking whether a tool is installed", "Bir aracın kurulu olup olmadığına bakıyor"],
  type: ["Checking whether a tool is installed", "Bir aracın kurulu olup olmadığına bakıyor"],
  env: ["Looking at the environment settings", "Ortam ayarlarına bakıyor"],
  printenv: ["Looking at the environment settings", "Ortam ayarlarına bakıyor"],
  date: ["Checking the date and time", "Tarihe ve saate bakıyor"],
  tar: ARCHIVE$1,
  zip: ARCHIVE$1,
  unzip: ARCHIVE$1,
  gzip: ARCHIVE$1,
  gunzip: ARCHIVE$1,
  ssh: ["Connecting to another computer", "Başka bir bilgisayara bağlanıyor"],
  scp: ["Copying files to another computer", "Başka bir bilgisayara dosya kopyalıyor"],
  rsync: ["Copying files, only what changed", "Dosyaları kopyalıyor (yalnızca değişenleri)"],
  sqlite3: DATABASE,
  psql: DATABASE,
  mysql: DATABASE,
  du: ["Checking how much disk space is used", "Ne kadar disk alanı kullanıldığına bakıyor"],
  df: ["Checking how much disk space is free", "Ne kadar boş disk alanı olduğuna bakıyor"],
  stat: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  file: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  shasum: ["Taking a file’s fingerprint", "Bir dosyanın parmak izini (özetini) alıyor"],
  md5: ["Taking a file’s fingerprint", "Bir dosyanın parmak izini (özetini) alıyor"],
  screencapture: ["Taking a screenshot", "Ekran görüntüsü alıyor"],
  ffmpeg: ["Processing a video or sound file", "Bir video ya da ses dosyasını işliyor"],
  osascript: ["Driving a Mac app with a script", "Bir Mac uygulamasını betikle yönetiyor"],
  tsc: TYPES,
  eslint: LINT,
  biome: LINT,
  ruff: LINT,
  prettier: FORMAT,
  jest: TESTS,
  vitest: TESTS,
  pytest: TESTS,
  mocha: TESTS,
  playwright: TESTS,
  python: SCRIPT,
  python3: SCRIPT,
  node: SCRIPT,
  deno: SCRIPT,
  ruby: SCRIPT,
  perl: SCRIPT,
  bash: SCRIPT,
  sh: SCRIPT,
  zsh: SCRIPT,
  pip: INSTALL,
  pip3: INSTALL,
  poetry: INSTALL,
  pod: INSTALL,
  gem: INSTALL,
  gradle: BUILD,
  gradlew: BUILD,
  venv: VENV,
  "http.server": ["Starting a small web server on this computer", "Bu bilgisayarda küçük bir web sunucusu başlatıyor"],
  uptime: MACHINE,
  sysctl: MACHINE,
  vm_stat: MACHINE,
  memory_pressure: MACHINE,
  sw_vers: MACHINE,
  system_profiler: MACHINE,
  sips: ["Resizing or converting a picture", "Bir resmi boyutlandırıyor ya da dönüştürüyor"],
  ffprobe: ["Looking at a video or sound file’s details", "Bir video ya da ses dosyasının bilgilerine bakıyor"],
  strings: ["Looking at the words inside a file", "Bir dosyanın içindeki yazılara bakıyor"],
  readlink: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  realpath: ["Looking at a file’s details", "Bir dosyanın bilgilerine bakıyor"],
  paste: SHAPE,
  basename: SHAPE,
  dirname: SHAPE,
  diskutil: ["Looking at the disks", "Disklere bakıyor"],
  gitleaks: SCAN,
  "osv-scanner": SCAN,
  trivy: SCAN,
  semgrep: SCAN,
  kubectl: ["Working with the servers the app runs on", "Uygulamanın çalıştığı sunucularla çalışıyor"],
  supabase: SERVICE,
  vercel: SERVICE,
  wrangler: SERVICE,
  firebase: SERVICE,
  netlify: SERVICE,
  aws: SERVICE,
  gcloud: SERVICE
};
const UNSTAGE = ["Taking back the changes picked for saving", "Kayıt için seçilen değişiklikleri geri çekiyor"];
const DISCARD = ["Putting files back as they were (unsaved edits are lost)", "Dosyaları eski haline döndürüyor (kaydedilmemiş değişiklikler silinir)"];
const GIT = {
  rest: ["Working with the project’s saved history (git)", "Projenin kayıtlı geçmişiyle (git) çalışıyor"],
  sub: {
    status: ["Checking which files have changed", "Hangi dosyaların değiştiğine bakıyor"],
    diff: ["Looking over the changes made", "Yapılan değişiklikleri inceliyor"],
    log: ["Looking at the earlier saved versions", "Daha önce kaydedilmiş sürümlere bakıyor"],
    show: ["Looking at an earlier saved version", "Daha önce kaydedilmiş bir sürüme bakıyor"],
    blame: ["Checking who last changed each line", "Her satırı en son kimin değiştirdiğine bakıyor"],
    add: ["Picking the changes to save", "Kaydedilecek değişiklikleri seçiyor"],
    commit: ["Saving the changes as a new version (commit)", "Değişiklikleri yeni bir sürüm olarak kaydediyor (commit)"],
    push: ["Sending the saved versions to the shared copy (push)", "Kaydedilen sürümleri ortak kopyaya gönderiyor (push)"],
    pull: ["Bringing in what is new in the shared copy", "Ortak kopyadaki yenilikleri alıyor"],
    fetch: ["Checking what is new in the shared copy", "Ortak kopyada ne yeni diye bakıyor"],
    checkout: ["Switching to another line of work (branch)", "Başka bir çalışma dalına (branch) geçiyor"],
    switch: ["Switching to another line of work (branch)", "Başka bir çalışma dalına (branch) geçiyor"],
    branch: ["Looking at the lines of work (branches)", "Çalışma dallarına (branch) bakıyor"],
    merge: ["Joining two lines of work", "İki çalışma dalını birleştiriyor"],
    rebase: ["Moving its saved versions onto the newest code", "Kendi kayıtlarını en güncel kodun üstüne taşıyor"],
    "cherry-pick": ["Copying one saved change onto this branch", "Kaydedilmiş tek bir değişikliği bu dala kopyalıyor"],
    stash: ["Setting unfinished changes aside", "Yarım kalan değişiklikleri kenara koyuyor"],
    reset: UNSTAGE,
    restore: DISCARD,
    revert: ["Undoing an earlier saved version", "Daha önce kaydedilmiş bir sürümü geri alıyor"],
    clean: ["Deleting files that were never saved", "Hiç kaydedilmemiş dosyaları siliyor"],
    clone: ["Downloading a project", "Bir projeyi indiriyor"],
    init: ["Starting to keep this folder’s history", "Bu klasörün geçmişini tutmaya başlıyor"],
    worktree: ["Working with a separate copy of the project", "Projenin ayrı bir çalışma kopyasıyla çalışıyor"],
    tag: ["Naming a saved version", "Kaydedilmiş bir sürüme ad veriyor"],
    remote: ["Looking at where the shared copy lives", "Ortak kopyanın nerede durduğuna bakıyor"],
    mv: ["Moving or renaming files", "Dosya taşıyor ya da adını değiştiriyor"],
    "rev-parse": ["Looking up where the project’s history stands", "Projenin kayıt bilgisine bakıyor"],
    "ls-files": ["Listing the files the project keeps", "Projede kayıtlı dosyaları listeliyor"],
    config: ["Looking at or changing git’s settings", "Git ayarlarına bakıyor ya da onları değiştiriyor"],
    reflog: ["Looking at the record of recent moves", "Son hareketlerin kaydına bakıyor"],
    "ls-remote": ["Checking what the shared copy holds", "Ortak kopyada neler olduğuna bakıyor"],
    "for-each-ref": ["Looking at the lines of work (branches)", "Çalışma dallarına (branch) bakıyor"],
    bisect: ["Hunting for the version that broke something", "Bir şeyi bozan sürümü arıyor"]
  }
};
const GH = {
  rest: ["Working with GitHub", "GitHub ile çalışıyor"],
  sub: {
    pr: ["Looking at the change requests (PRs) on GitHub", "GitHub’daki değişiklik isteklerine (PR) bakıyor"],
    issue: ["Looking at the open notes (issues) on GitHub", "GitHub’daki açık kayıtlara (issue) bakıyor"],
    run: ["Checking GitHub’s automatic checks", "GitHub’daki otomatik kontrollerin sonucuna bakıyor"],
    workflow: ["Checking GitHub’s automatic checks", "GitHub’daki otomatik kontrollerin sonucuna bakıyor"],
    api: ["Asking GitHub for information", "GitHub’dan bilgi alıyor"],
    repo: ["Looking at a project on GitHub", "GitHub’daki bir projeye bakıyor"],
    release: ["Working with a published version on GitHub", "GitHub’da yayımlanmış bir sürümle çalışıyor"],
    auth: ["Checking its sign-in to GitHub", "GitHub oturumuna bakıyor"]
  }
};
const PACKAGE = {
  rest: ["Running one of the project’s own jobs[: {x}]", "Projenin hazır işlerinden birini çalıştırıyor[: {x}]"],
  sub: {
    "": INSTALL,
    install: INSTALL,
    i: INSTALL,
    add: INSTALL,
    ci: INSTALL,
    update: INSTALL,
    upgrade: INSTALL,
    version: ["Raising the package’s version number", "Paketin sürüm numarasını artırıyor"],
    uninstall: ["Removing a package", "Bir paketi kaldırıyor"],
    remove: ["Removing a package", "Bir paketi kaldırıyor"],
    test: TESTS,
    t: TESTS,
    build: BUILD,
    dev: ["Starting the app to try it out", "Uygulamayı denemek için başlatıyor"],
    start: ["Starting the app", "Uygulamayı başlatıyor"],
    serve: ["Starting the app", "Uygulamayı başlatıyor"],
    lint: LINT,
    typecheck: TYPES,
    "type-check": TYPES,
    check: LINT,
    format: FORMAT,
    publish: ["Publishing the package for everyone", "Paketi herkesin kullanımına yayımlıyor"],
    audit: ["Checking the packages for known security holes", "Paketlerde bilinen güvenlik açığı arıyor"],
    outdated: ["Looking for packages with newer versions", "Yeni sürümü çıkmış paketlere bakıyor"],
    ls: ["Looking at the installed packages", "Kurulu paketlere bakıyor"],
    list: ["Looking at the installed packages", "Kurulu paketlere bakıyor"]
  }
};
const DOCKER = {
  rest: ["Working with a container (a boxed-up app)", "Bir kapsayıcıyla (kutulanmış uygulama) çalışıyor"],
  sub: {
    build: ["Packing the app into a container", "Uygulamayı bir kapsayıcıya paketliyor"],
    run: ["Starting a container (a boxed-up app)", "Bir kapsayıcıyı (kutulanmış uygulama) başlatıyor"],
    ps: ["Looking at the running containers", "Çalışan kapsayıcılara bakıyor"],
    logs: ["Reading a container’s log", "Bir kapsayıcının kayıtlarını okuyor"],
    compose: ["Starting or stopping the app’s containers", "Uygulamanın kapsayıcılarını başlatıyor ya da durduruyor"],
    exec: ["Running a command inside a container", "Bir kapsayıcının içinde komut çalıştırıyor"],
    stop: ["Stopping a container", "Bir kapsayıcıyı durduruyor"],
    rm: ["Deleting a container", "Bir kapsayıcıyı siliyor"],
    rmi: ["Deleting a container image", "Bir kapsayıcı kalıbını siliyor"],
    images: ["Looking at the container images", "Kapsayıcı kalıplarına bakıyor"],
    info: ["Checking how Docker is doing", "Docker’ın durumuna bakıyor"]
  }
};
const CLAUDE = {
  rest: ["Running a Claude Code command", "Bir Claude Code komutu çalıştırıyor"],
  sub: {
    test: ["Running the mod’s tests", "Modun testlerini çalıştırıyor"],
    validate: ["Checking that the mod follows the rules", "Modun kurallara uyduğunu denetliyor"],
    install: ["Installing a mod", "Bir mod kuruyor"],
    marketplace: ["Looking at where mods are installed from", "Modların kurulduğu kaynağa bakıyor"]
  }
};
const FLUTTER = {
  rest: ["Running a Flutter command", "Bir Flutter komutu çalıştırıyor"],
  sub: {
    run: ["Starting the app on a phone or simulator", "Uygulamayı telefonda ya da simülatörde başlatıyor"],
    build: BUILD,
    test: TESTS,
    analyze: LINT,
    format: FORMAT,
    pub: INSTALL,
    clean: CLEAN,
    doctor: ["Checking the Flutter setup", "Flutter kurulumunu denetliyor"],
    devices: ["Looking at the phones and simulators it can use", "Kullanabileceği telefonlara ve simülatörlere bakıyor"]
  }
};
const DART = {
  rest: ["Running a Dart command", "Bir Dart komutu çalıştırıyor"],
  sub: {
    format: FORMAT,
    fix: FORMAT,
    analyze: LINT,
    test: TESTS,
    pub: INSTALL,
    compile: BUILD,
    build_runner: ["Generating code from the project’s rules", "Projenin kurallarından kod üretiyor"]
  }
};
const TOOLCHAIN = { rest: BUILD, sub: { test: TESTS, run: SCRIPT, install: INSTALL, fmt: FORMAT, clippy: LINT, vet: LINT } };
const SWIFT = { rest: SCRIPT, sub: { build: BUILD, test: TESTS, run: ["Starting the app", "Uygulamayı başlatıyor"], package: INSTALL } };
const MAKE = {
  rest: ["Running one of the project’s own jobs[: {x}]", "Projenin hazır işlerinden birini çalıştırıyor[: {x}]"],
  sub: { "": BUILD, all: BUILD, build: BUILD, test: TESTS, check: TESTS, lint: LINT, install: INSTALL, clean: CLEAN }
};
const UV = { rest: INSTALL, sub: { run: SCRIPT, venv: VENV, pip: INSTALL, add: INSTALL, sync: INSTALL } };
const XCODE = {
  rest: BUILD,
  sub: { build: BUILD, test: TESTS, clean: CLEAN, archive: ["Packing the app for the App Store", "Uygulamayı App Store için paketliyor"] }
};
const BREW_LOOK = ["Looking at the tools on this Mac", "Bu Mac’teki araçlara bakıyor"];
const BREW_GET = ["Installing or updating a tool on this Mac", "Bu Mac’e bir araç kuruyor ya da güncelliyor"];
const BREW_DROP = ["Removing a tool from this Mac", "Bu Mac’ten bir aracı kaldırıyor"];
const BREW = {
  rest: BREW_GET,
  sub: {
    install: BREW_GET,
    reinstall: BREW_GET,
    upgrade: BREW_GET,
    update: BREW_GET,
    tap: BREW_GET,
    uninstall: BREW_DROP,
    remove: BREW_DROP,
    rm: BREW_DROP,
    list: BREW_LOOK,
    ls: BREW_LOOK,
    info: BREW_LOOK,
    search: BREW_LOOK,
    outdated: BREW_LOOK,
    doctor: BREW_LOOK,
    config: BREW_LOOK,
    "--version": BREW_LOOK,
    services: ["Starting or stopping a service in the background", "Arka planda çalışan bir servisi başlatıyor ya da durduruyor"],
    cleanup: ["Clearing old downloads of tools", "Araçların eski indirmelerini temizliyor"]
  }
};
const FAMILIES = {
  git: GIT,
  gh: GH,
  npm: PACKAGE,
  pnpm: PACKAGE,
  yarn: PACKAGE,
  bun: PACKAGE,
  docker: DOCKER,
  "docker-compose": DOCKER,
  claude: CLAUDE,
  flutter: FLUTTER,
  dart: DART,
  cargo: TOOLCHAIN,
  go: TOOLCHAIN,
  swift: SWIFT,
  make: MAKE,
  brew: BREW,
  uv: UV,
  xcodebuild: XCODE
};

const WRAPPERS = new Set(["sudo", "time", "command", "exec", "nohup", "env", "timeout", "nice", "then", "do", "else", "if", "while", "until", "!"]);
const NO_VALUES = new Set;
const WRAPPER_VALUES = {
  sudo: new Set(["-u", "-g", "-U", "-C", "-h", "-p", "-r", "-t", "-D", "-R", "-T"]),
  env: new Set(["-u", "-C", "-S", "-P"]),
  nice: new Set(["-n"]),
  timeout: new Set(["-s", "-k"]),
  exec: new Set(["-a"])
};
const DURATION = /^\d+(\.\d+)?[smhd]?$/;
const XARGS_VALUES = new Set(["-I", "-n", "-P", "-L", "-s", "-d", "-E"]);
const GIT_VALUES = new Set(["-C", "-c"]);
const base = (path) => path.split("/").filter(Boolean).at(-1) ?? path;
const isFlag = (word) => word.startsWith("-");
const withoutHeredocs = (command) => command.replace(/\\\n/g, " ").replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n(?:[\s\S]*?\n)?\s*\2(?=\s|$)/g, "<< $3");
const isEscaped = (line, i) => {
  let count = 0;
  while (line[i - 1 - count] === "\\")
    count += 1;
  return count % 2 === 1;
};
const isKept = (line, i) => /[$<>=)]\s*$/.test(line.slice(0, i));
const isInKept = (scan) => scan.groups.some((group) => group.isKept);
function isOpenAt(scan, line, i) {
  const ch = line[i] ?? "";
  if (scan.quote === '"' && ch === "(" && line[i - 1] === "$") {
    scan.groups.push({ isKept: true, quote: '"' });
    scan.quote = "";
    return false;
  }
  if (scan.quote !== "") {
    if (ch === scan.quote && (ch === "'" || !isEscaped(line, i)))
      scan.quote = "";
    return false;
  }
  if ((ch === '"' || ch === "'" || ch === "`") && !isEscaped(line, i))
    scan.quote = ch;
  else if (ch === "(" || ch === "{")
    scan.groups.push({ isKept: isKept(line, i) || isInKept(scan), quote: "" });
  else if (ch === ")" || ch === "}")
    scan.quote = scan.groups.pop()?.quote ?? "";
  return scan.quote === "" && !isInKept(scan);
}
function stepsOf(command) {
  const line = withoutHeredocs(command);
  const scan = { quote: "", groups: [] };
  const steps = [[]];
  let word = "";
  const close = (isStepEnd) => {
    steps.at(-1)?.push(word.trim());
    word = "";
    if (isStepEnd)
      steps.push([]);
  };
  for (let i = 0;i < line.length; i += 1) {
    const ch = line[i] ?? "";
    const two = line.slice(i, i + 2);
    if (!isOpenAt(scan, line, i))
      word += ch;
    else if (ch === "\\") {
      word += two;
      i += 1;
    } else if (two === "&&" || two === "||") {
      close(true);
      i += 1;
    } else if (ch === ";" || ch === `
`)
      close(true);
    else if (ch === "|")
      close(false);
    else if (ch === "&" && line[i - 1] !== ">" && line[i + 1] !== ">")
      close(true);
    else
      word += ch;
  }
  close(false);
  return steps.map((pipe) => pipe.filter(Boolean)).filter((pipe) => pipe.length > 0);
}
function rawWordsOf(command) {
  const scan = { quote: "", groups: [] };
  const words = [];
  let word = "";
  for (let i = 0;i < command.length; i += 1) {
    const ch = command[i] ?? "";
    if (!isOpenAt(scan, command, i) || !/\s/.test(ch))
      word += ch;
    else if (word !== "") {
      words.push(word);
      word = "";
    }
  }
  return word === "" ? words : [...words, word];
}
const unquote = (word) => word.replace(/^(['"])([\s\S]*)\1$/, "$2");
const hostOf = (args) => /^[a-z]+:\/\/([^/?#]+)/i.exec(args.find((arg) => arg.includes("://")) ?? "")?.[1] ?? "";
function splitRedirects(words) {
  const kept = [];
  let out = "";
  let input = "";
  for (let i = 0;i < words.length; i += 1) {
    const word = words[i] ?? "";
    const match = /^\d?>>?(.*)$/.exec(word);
    if (match === null || word.includes(">&")) {
      const attached = /^\d?<([^<(&].*)$/.exec(word)?.[1];
      if (/^\d?<$/.test(word))
        input = words[i += 1] ?? "";
      else if (attached !== undefined)
        input = attached;
      else if (!/^\d?[<>](?!\()/.test(word))
        kept.push(word);
      continue;
    }
    const target = match[1] || words[i += 1] || "";
    if (target !== "" && !target.startsWith("/dev/") && !target.startsWith("&"))
      out = target;
  }
  const isXargs = kept.some((word) => base(word) === "xargs");
  if (input !== "" && !input.startsWith("/dev/") && !isXargs)
    kept.push(input);
  return { kept, out };
}
const GLUE = new Set(["", "!", "if", "then", "else", "elif", "do", "while", "until"]);
const ungroup = (word) => {
  const opened = word.replace(/^[({]+/, "");
  return /[({]/.test(opened) ? opened : opened.replace(/[)}]+$/, "");
};
function dropOptions(words, values) {
  while (isFlag(words[0] ?? ""))
    if (values.has(words.shift() ?? ""))
      words.shift();
}
function unwrap(words) {
  while (words.length > 0 && (WRAPPERS.has(words[0] ?? "") || /^\w+\+?=/.test(words[0] ?? ""))) {
    const wrapper = words.shift() ?? "";
    if (wrapper === "command" && /^-[vV]$/.test(words[0] ?? ""))
      words.splice(0, 1, "which");
    if (WRAPPERS.has(wrapper))
      dropOptions(words, own(WRAPPER_VALUES, wrapper) ?? NO_VALUES);
    if ((wrapper === "timeout" || wrapper === "nice") && DURATION.test(words[0] ?? ""))
      words.shift();
  }
}
const EXEC = new Set(["-exec", "-execdir", "-ok", "-okdir"]);
const FOUND = new Set(["{}", "+", ";", "\\;"]);
function realOf(name, args) {
  const rest = [...args];
  if (base(name) === "git")
    dropOptions(rest, GIT_VALUES);
  const at = base(name) === "find" ? rest.findIndex((arg) => EXEC.has(arg)) + 1 : 0;
  if (base(name) === "xargs")
    dropOptions(rest, XARGS_VALUES);
  else if (at === 0)
    return { name, args: rest };
  const [run, ...runArgs] = rest.slice(at);
  return run === undefined ? { name, args } : { name: run, args: runArgs.filter((arg) => !FOUND.has(arg)) };
}
const SHELLS = new Set(["bash", "sh", "zsh"]);
const FETCHED = /^[$<]\(\s*((?:curl|wget)\s[^)]*)\)$/;
function inlineOf(call) {
  if (base(call.name) === "eval")
    return call.args.length > 0 ? call.args.join(" ") : null;
  if (!SHELLS.has(base(call.name)))
    return null;
  const at = call.args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
  const script = at >= 0 ? call.args.slice(at + 1).find((arg) => arg !== "--") : call.args[0];
  const fetched = FETCHED.exec(script ?? "")?.[1];
  if (fetched !== undefined)
    return `${fetched} | ${base(call.name)}`;
  return at >= 0 && script !== undefined ? script : null;
}
function callOf(command) {
  const { kept, out } = splitRedirects(rawWordsOf(command));
  const words = kept.map((word) => unquote(ungroup(word)));
  while (words.length > 0 && GLUE.has(words[0] ?? ""))
    words.shift();
  unwrap(words);
  const [first, ...args] = words;
  if (first === undefined && out !== "")
    return { name: "echo", args: [], out: unquote(ungroup(out)) };
  return first === undefined || first.startsWith("#") ? null : { ...realOf(first, args), out: unquote(ungroup(out)) };
}

const SHELL = {
  newBranch: ["Starting a new line of work (branch)[: {x}]", "Yeni bir çalışma dalı (branch) açıyor[: {x}]"],
  hardReset: ["Throwing away the changes not saved yet", "Henüz kaydedilmemiş değişiklikleri siliyor"],
  hardResetBack: ["Throwing away the changes not saved yet and the last saved version(s)", "Henüz kaydedilmemiş değişiklikleri ve son kaydedilmiş sürüm(ler)i siliyor"],
  discard: DISCARD,
  unstage: UNSTAGE,
  undoCommit: ["Taking back the last saved version, keeping its changes", "Son kaydı geri alıyor, değişiklikler duruyor"],
  dropStash: ["Throwing away the changes that were set aside", "Kenara konmuş değişiklikleri siliyor"],
  stashBack: ["Bringing back the changes set aside", "Kenara konan değişiklikleri geri getiriyor"],
  stashList: ["Looking at the changes set aside", "Kenara konan değişikliklere bakıyor"],
  deleteBranch: ["Deleting a line of work (branch)[: {x}]", "Bir çalışma dalını (branch) siliyor[: {x}]"],
  renameBranch: ["Renaming a line of work (branch)", "Bir çalışma dalının (branch) adını değiştiriyor"],
  deleteRemoteBranch: ["Deleting a line of work (branch) from the shared copy[: {x}]", "Ortak kopyadan bir çalışma dalını (branch) siliyor[: {x}]"],
  forcePush: ["Overwriting the shared copy with its own versions", "Ortak kopyanın üzerine kendi kayıtlarını yazıyor"],
  deleteTag: ["Deleting a version’s name (tag)[: {x}]", "Bir sürümün adını (tag) siliyor[: {x}]"],
  listTags: ["Looking at the names of saved versions (tags)", "Kaydedilmiş sürümlerin adlarına (tag) bakıyor"],
  cleanDry: ["Looking at which unsaved files would be deleted", "Hangi kaydedilmemiş dosyaların silineceğine bakıyor"],
  gitRm: ["Deleting a file from the project[: {x}]", "Projeden bir dosyayı siliyor[: {x}]"],
  untrack: ["Stopping keeping a file’s history[: {x}]", "Bir dosyanın geçmişini tutmayı bırakıyor[: {x}]"],
  worktreeAdd: ["Making a separate copy of the project to work in", "Çalışmak için projenin ayrı bir kopyasını açıyor"],
  worktreeRemove: ["Deleting a separate copy of the project[: {x}]", "Projenin ayrı bir çalışma kopyasını siliyor[: {x}]"],
  worktreeList: ["Looking at the separate copies of the project", "Projenin ayrı çalışma kopyalarına bakıyor"],
  worktreePrune: ["Forgetting separate copies that are gone", "Artık olmayan çalışma kopyalarının kaydını temizliyor"],
  prCreate: ["Opening a change request (PR) on GitHub", "GitHub’da bir değişiklik isteği (PR) açıyor"],
  prMerge: ["Merging a change request (PR) into the main code", "Bir değişiklik isteğini (PR) ana koda birleştiriyor"],
  prClose: ["Closing a change request (PR)", "Bir değişiklik isteğini (PR) kapatıyor"],
  prReopen: ["Reopening a change request (PR)", "Bir değişiklik isteğini (PR) yeniden açıyor"],
  prComment: ["Writing a comment on a change request (PR)", "Bir değişiklik isteğine (PR) yorum yazıyor"],
  prReview: ["Writing a review of a change request (PR)", "Bir değişiklik isteğine (PR) görüş yazıyor"],
  prApprove: ["Approving a change request (PR)", "Bir değişiklik isteğini (PR) onaylıyor"],
  prRequestChanges: ["Asking for changes to a change request (PR)", "Bir değişiklik isteğinden (PR) düzeltme istiyor"],
  prEdit: ["Changing a change request’s (PR’s) details", "Bir değişiklik isteğinin (PR) bilgilerini değiştiriyor"],
  prCheckout: ["Switching to a change request’s (PR’s) code", "Bir değişiklik isteğinin (PR) koduna geçiyor"],
  prChecks: ["Checking a change request’s (PR’s) automatic checks", "Bir değişiklik isteğinin (PR) otomatik kontrollerine bakıyor"],
  prDiff: ["Looking over a change request’s (PR’s) changes", "Bir değişiklik isteğindeki (PR) değişiklikleri inceliyor"],
  prReady: ["Marking a change request (PR) ready for review", "Bir değişiklik isteğini (PR) incelemeye hazır diye işaretliyor"],
  issueCreate: ["Opening a new note (issue) on GitHub", "GitHub’da yeni bir kayıt (issue) açıyor"],
  issueClose: ["Closing a note (issue) on GitHub", "GitHub’daki bir kaydı (issue) kapatıyor"],
  issueComment: ["Writing a comment on a note (issue)", "Bir kayda (issue) yorum yazıyor"],
  runWatch: ["Waiting for GitHub’s automatic checks to finish", "GitHub’daki otomatik kontrollerin bitmesini bekliyor"],
  runRerun: ["Starting GitHub’s automatic checks again", "GitHub’daki otomatik kontrolleri yeniden başlatıyor"],
  releaseCreate: ["Publishing a new version on GitHub", "GitHub’da yeni bir sürüm yayımlıyor"],
  releaseDelete: ["Deleting a published version on GitHub", "GitHub’da yayımlanmış bir sürümü siliyor"],
  repoCreate: ["Making a new project on GitHub", "GitHub’da yeni bir proje oluşturuyor"],
  repoDelete: ["Deleting a project on GitHub", "GitHub’daki bir projeyi siliyor"],
  repoClone: ["Downloading a project", "Bir projeyi indiriyor"],
  apiChange: ["Changing something on GitHub", "GitHub’da bir şeyi değiştiriyor"],
  apiDelete: ["Deleting something on GitHub", "GitHub’da bir şeyi siliyor"],
  dockerPrune: ["Deleting the containers and images not in use", "Kullanılmayan kapsayıcıları ve kalıpları siliyor"],
  remoteSet: ["Setting where the shared copy lives", "Ortak kopyanın adresini ayarlıyor"],
  remoteDrop: ["Forgetting where a shared copy lives", "Bir ortak kopyanın adresini kaldırıyor"],
  abortMerge: ["Calling off the merge or rebase it had started", "Yarım kalan birleştirme ya da taşıma işini geri alıyor"],
  continueMerge: ["Carrying on with the merge or rebase it had started", "Yarım kalan birleştirme ya da taşıma işine devam ediyor"],
  ghWork: ["Working with GitHub", "GitHub ile çalışıyor"],
  claudeInstall: ["Installing or updating Claude Code itself", "Claude Code’un kendisini kuruyor ya da güncelliyor"],
  localFetch: ["Asking a program on this computer[: {x}]", "Bu bilgisayardaki bir programa soruyor[: {x}]"],
  runFetched: ["Running a script downloaded from the internet[: {x}]", "İnternetten indirdiği bir betiği çalıştırıyor[: {x}]"],
  deleteFolder: ["Deleting a folder and everything in it[: {x}]", "Bir klasörü içindekilerle birlikte siliyor[: {x}]"],
  findDelete: ["Finding files and deleting them", "Dosyaları bulup siliyor"],
  editInPlace: ["Changing a file by a rule[: {x}]", "Bir dosyayı kurala göre değiştiriyor[: {x}]"],
  writeFile: ["Writing into a file[: {x}]", "Bir dosyaya yazıyor[: {x}]"],
  inlineScript: ["Running a short script it just wrote", "O an yazdığı kısa bir betiği çalıştırıyor"],
  ownScript: ["Running the project’s own script[: {x}]", "Projenin kendi betiğini çalıştırıyor[: {x}]"],
  fetchedTool: ["Running the “{x}” tool", "“{x}” aracını çalıştırıyor"],
  unknown: ["Running the “{x}” command", "“{x}” komutunu çalıştırıyor"],
  any: ["Running a terminal command", "Bir terminal komutu çalıştırıyor"],
  then: [", then ", ", sonra "],
  more: [" (+{x} more)", " (+{x} adım daha)"]
};
const GIT_ACTS = {
  "stash pop": ["stashBack", "save"],
  "stash apply": ["stashBack", "save"],
  "stash drop": ["dropStash", "delete"],
  "stash clear": ["dropStash", "delete"],
  "stash list": ["stashList", "read"],
  "stash show": ["stashList", "read"],
  "remote add": ["remoteSet", "save"],
  "remote set-url": ["remoteSet", "save"],
  "remote remove": ["remoteDrop", "save"],
  "remote rm": ["remoteDrop", "save"],
  "worktree add": ["worktreeAdd", "save"],
  "worktree remove": ["worktreeRemove", "delete"],
  "worktree list": ["worktreeList", "read"],
  "worktree prune": ["worktreePrune", "save"]
};
const GH_ACTS = {
  "pr create": ["prCreate", "github"],
  "pr merge": ["prMerge", "github"],
  "pr close": ["prClose", "github"],
  "pr reopen": ["prReopen", "github"],
  "pr comment": ["prComment", "github"],
  "pr review": ["prReview", "github"],
  "pr edit": ["prEdit", "github"],
  "pr checkout": ["prCheckout", "github"],
  "pr checks": ["prChecks", "github"],
  "pr diff": ["prDiff", "github"],
  "pr ready": ["prReady", "github"],
  "issue create": ["issueCreate", "github"],
  "issue close": ["issueClose", "github"],
  "issue comment": ["issueComment", "github"],
  "run watch": ["runWatch", "github"],
  "run rerun": ["runRerun", "github"],
  "release create": ["releaseCreate", "github"],
  "release delete": ["releaseDelete", "delete"],
  "repo create": ["repoCreate", "github"],
  "repo delete": ["repoDelete", "delete"],
  "repo clone": ["repoClone", "github"]
};
const STOPPED = new Set(["merge", "rebase", "cherry-pick", "revert", "am"]);
const GH_NOUNS = new Set(["pr", "issue", "run", "workflow", "release", "repo"]);
const GH_LOOKS = new Set(["", "list", "view", "status", "checks", "diff"]);
const WRITERS = new Set(["echo", "printf", "cat", "tee"]);
const LOCAL = /^(?:https?:\/\/)?((?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])(?::\d+)?)(?:[/?#]|$)/i;
const lookOf = (args) => ({
  verb: args[0] ?? "",
  plain: args.filter((arg) => arg !== "" && !isFlag(arg)),
  has: (...flags) => args.some((arg) => flags.includes(arg)),
  letter: (letter) => args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))
});
const fileOf = (plain) => base(plain.filter((arg) => !/^\d+$/.test(arg)).at(-1) ?? "");
function gitSpecial({ verb, plain, has, letter }) {
  const act = own(GIT_ACTS, `${verb} ${plain[1] ?? ""}`);
  if (act !== undefined)
    return { say: act[0], kind: act[1], x: base(plain[2] ?? "") };
  if ((verb === "checkout" || verb === "switch") && has("-b", "-B", "-c", "-C"))
    return { say: "newBranch", kind: "save", x: plain[1] ?? "" };
  if (STOPPED.has(verb) && has("--abort", "--quit"))
    return { say: "abortMerge", kind: "save" };
  if (STOPPED.has(verb) && has("--continue", "--skip"))
    return { say: "continueMerge", kind: "save" };
  const isBack = plain[1] !== undefined && plain[1] !== "HEAD";
  if (verb === "reset" && has("--hard", "--merge", "--keep"))
    return { say: isBack ? "hardResetBack" : "hardReset", kind: "delete" };
  if (verb === "reset" && (has("--soft") || plain.some((arg) => /^HEAD[~^]/.test(arg))))
    return { say: "undoCommit", kind: "save" };
  if (verb === "checkout" && has("--", ".", "-f", "--force") || verb === "restore" && !has("--staged", "-S"))
    return { say: "discard", kind: "delete" };
  if (verb === "restore")
    return { say: "unstage", kind: "save" };
  if (verb === "clean")
    return has("--dry-run") || letter("n") ? { say: "cleanDry", kind: "read" } : { kind: "delete" };
  if (verb === "branch" && (has("--delete") || letter("d") || letter("D")))
    return { say: "deleteBranch", kind: "delete", x: plain[1] ?? "" };
  if (verb === "branch" && (has("--move") || letter("m") || letter("M")))
    return { say: "renameBranch", kind: "save" };
  if (verb === "push" && (has("--delete", "-d") || plain.slice(2).some((arg) => arg.startsWith(":"))))
    return { say: "deleteRemoteBranch", kind: "delete", x: (plain.at(-1) ?? "").replace(/^:/, "") };
  if (verb === "push" && (has("--force", "--force-with-lease") || letter("f")))
    return { say: "forcePush", kind: "save" };
  if (verb === "tag" && has("-d", "--delete"))
    return { say: "deleteTag", kind: "delete", x: plain[1] ?? "" };
  if (verb === "tag" && (plain.length === 1 || has("-l", "--list")))
    return { say: "listTags", kind: "read" };
  if (verb === "rm" && has("--cached"))
    return { say: "untrack", kind: "save", x: fileOf(plain.slice(1)) };
  return verb === "rm" ? { say: "gitRm", kind: "delete", x: fileOf(plain.slice(1)) } : null;
}
function apiSpecial(args) {
  const line = args.join(" ");
  const sends = /(^|\s)(-f|-F|--field|--raw-field|--input)(\s|=)/.test(line) ? "POST" : "GET";
  const method = (/(^|\s)(-X\s*|--method[=\s])(\w+)/.exec(line)?.[3] ?? sends).toUpperCase();
  if (method === "DELETE")
    return { say: "apiDelete", kind: "delete" };
  return method === "GET" ? null : { say: "apiChange", kind: "github" };
}
function ghSpecial(look, args) {
  const isReview = look.verb === "pr" && look.plain[1] === "review";
  if (isReview && look.has("--approve", "-a"))
    return { say: "prApprove", kind: "github" };
  if (isReview && look.has("--request-changes", "-r"))
    return { say: "prRequestChanges", kind: "github" };
  if (look.verb === "api")
    return apiSpecial(args);
  const act = own(GH_ACTS, `${look.verb} ${look.plain[1] ?? ""}`);
  if (act !== undefined)
    return { say: act[0], kind: act[1] };
  return GH_NOUNS.has(look.verb) && !GH_LOOKS.has(look.plain[1] ?? "") ? { say: "ghWork", kind: "github" } : null;
}
function specialOf(call) {
  const name = base(call.name);
  const look = lookOf(call.args);
  if (call.fetched !== undefined)
    return { say: "runFetched", kind: "run", x: call.fetched };
  const local = name === "curl" || name === "wget" ? call.args.map((arg) => LOCAL.exec(arg)?.[1]).find(Boolean) : undefined;
  if (local !== undefined)
    return { say: "localFetch", kind: "read", x: local };
  if (name === "git")
    return gitSpecial(look);
  if (name === "gh")
    return ghSpecial(look, call.args);
  if (name === "claude" && (look.verb === "install" || look.verb === "update"))
    return { say: "claudeInstall", kind: "install" };
  if (name === "rm" && (look.letter("r") || look.letter("R") || look.has("--recursive")))
    return { say: "deleteFolder", kind: "delete", x: fileOf(look.plain) };
  if (name === "docker" && look.plain.includes("prune"))
    return { say: "dockerPrune", kind: "delete" };
  if (name === "docker" && (look.verb === "rm" || look.verb === "rmi"))
    return { kind: "delete" };
  if (name === "find" && look.has("-delete"))
    return { say: "findDelete", kind: "delete" };
  if (name === "sed" && call.args.some((arg) => arg === "--in-place" || arg.startsWith("-i")))
    return { say: "editInPlace", kind: "edit", x: look.plain.length > 1 ? fileOf(look.plain) : "" };
  return call.out !== "" && WRITERS.has(name) ? { say: "writeFile", kind: "edit", x: base(call.out) } : null;
}

const LOOKS = new Set(["cat", "head", "tail", "less", "ls", "wc", "stat", "file", "tree", "du", "which", "pwd", "echo", "diff"]);
const SEARCHES = new Set(["grep", "rg", "find", "fd", "ag"]);
const GIT_LOOKS = new Set(["status", "log", "diff", "show", "branch", "ls-files", "remote", "blame", "worktree", "rev-parse", "fetch", "reflog", "config", "ls-remote", "for-each-ref"]);
const INSTALLERS = new Set(["npm", "pnpm", "yarn", "bun", "pip", "pip3", "uv", "brew", "cargo", "gem", "apt", "apt-get", "flutter", "dart", "claude"]);
const INSTALL_VERBS = new Set(["install", "add", "i", "ci", "get", "upgrade", "update", "reinstall", "uninstall", "remove", "rm"]);
const CHECK_WORD = /^(tests?|check|validate|lint|tsc|jest|vitest|pytest|typecheck|analyze)$/;
const WEIGHT = ["wait", "read", "search", "run", "edit", "web", "test", "install", "github", "save", "delete"];
function commandKind(call) {
  const special = specialOf(call);
  if (special !== null)
    return special.kind;
  const name = base(call.name);
  const verb = call.args.find((arg) => !arg.startsWith("-")) ?? "";
  if (name === "sleep")
    return "wait";
  if (name === "gh")
    return "github";
  if (name === "git")
    return GIT_LOOKS.has(verb) ? "read" : "save";
  if (name === "rm" || name === "rmdir")
    return "delete";
  if (name === "curl" || name === "wget")
    return "web";
  if (SEARCHES.has(name))
    return "search";
  if (LOOKS.has(name) || name === "sed")
    return "read";
  if ([name, ...call.args].some((word) => CHECK_WORD.test(base(word))))
    return "test";
  const isInstall = call.args.some((arg) => INSTALL_VERBS.has(arg)) || name === "yarn" && call.args.length === 0;
  return INSTALLERS.has(name) && isInstall ? "install" : "run";
}
const SILENT = new Set(["cd", "export", "set", "unset", "source", ".", "for", "done", "fi", "case", "esac", "true", "false", ":", "[", "[[", "test", "local", "shift", "wait", "break", "continue"]);
const FILTERS = new Set(["grep", "rg", "sed", "awk", "head", "tail", "sort", "uniq", "wc", "cut", "tr", "tee", "xargs", "jq", "column", "less", "cat"]);
const WAITS = new Set(["sleep"]);
const MARKERS = new Set(["echo", "printf"]);
const isWait = (call) => WAITS.has(base(call.name)) || MARKERS.has(base(call.name)) && call.out === "";
const HEAVY = new Set(["edit", "delete"]);
const FETCHES = new Set(["curl", "wget"]);
const INLINE_DEPTH = 3;
const isSilent = (call) => SILENT.has(base(call.name));
function fedOf(call, before) {
  const from = before.find((other) => FETCHES.has(base(other.name)));
  const isFed = own(COMMANDS, base(call.name)) === SCRIPT && call.args.every((arg) => arg.startsWith("-"));
  return from !== undefined && isFed ? { ...call, fetched: hostOf(from.args) } : call;
}
function teeOf(call, before) {
  const file = call.args.filter((arg) => !arg.startsWith("-") && !arg.startsWith("/dev/")).at(-1);
  const isFedText = before.every((other) => WRITERS.has(base(other.name)));
  return base(call.name) === "tee" && file !== undefined && call.out === "" && isFedText ? { ...call, out: file } : call;
}
const isShaping = (call) => FILTERS.has(base(call.name)) && !HEAVY.has(commandKind(call));
const weightOf = (call) => WEIGHT.indexOf(commandKind(call));
function leadOf$1(pipe) {
  const plain = pipe.map(callOf).filter((call) => call !== null);
  const calls = plain.map((call, i) => teeOf(fedOf(call, plain.slice(0, i)), plain.slice(0, i)));
  const working = calls.filter((call) => !isShaping(call) && !isSilent(call) && !(calls.length > 1 && isWait(call)));
  const heavy = working.filter((call) => call.fetched !== undefined || HEAVY.has(commandKind(call)));
  const heaviest = heavy.reduce((top, call) => top === undefined || weightOf(call) > weightOf(top) ? call : top, undefined);
  return heaviest ?? working[0] ?? calls[0] ?? null;
}
function leadsOf(command, depth = 0) {
  const leads = stepsOf(command).map((pipe) => leadOf$1(pipe)).filter((call) => call !== null).flatMap((call) => {
    const inline = depth < INLINE_DEPTH ? inlineOf(call) : null;
    return inline === null ? [call] : leadsOf(inline, depth + 1);
  });
  const hasWork = leads.some((call) => !isWait(call) && !isSilent(call));
  return hasWork ? leads.filter((call) => !isWait(call)) : leads;
}
function urgencyOf(call) {
  if (commandKind(call) === "delete")
    return 4;
  if (call.fetched !== undefined)
    return 3;
  if (specialOf(call)?.say === "forcePush")
    return 2;
  return INSTALLERS.has(base(call.name)) && call.args.includes("publish") ? 1 : 0;
}
function weightiestOf(leads) {
  return leads.reduce((top, call) => urgencyOf(call) > (top === undefined ? 0 : urgencyOf(top)) ? call : top, undefined);
}
const fieldOf = (input, name) => {
  const value = typeof input === "object" && input !== null ? input[name] : undefined;
  return typeof value === "string" ? value.trim() : "";
};
const PURPOSE_MAX = 96;
function purposeOf(input) {
  const text = (fieldOf(input, "description") || fieldOf(input, "action_summary")).split(`
`)[0]?.trim() ?? "";
  return text.length > PURPOSE_MAX ? `${text.slice(0, PURPOSE_MAX - 1)}…` : text;
}

const STEPS_SHOWN = 2;
const NAME_MAX$1 = 40;
const FETCHERS = new Set(["npx", "bunx", "uvx", "pipx"]);
const FETCH_VALUES = new Set(["-p", "--package", "--from"]);
const MANAGERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const MANAGER_FETCH = new Set(["x", "dlx", "exec"]);
const PASS_ON = new Set(["run", "run-script", "exec", "x", "dlx", "-m", "plugin"]);
const INLINE = new Set(["-c", "-e", "-"]);
const SCRIPT_FILE = /\.(m?[jt]sx?|cjs|py|sh|swift|dart|go|rb)$/;
const PROPER = /^(GitHub|Git\b|Docker|Claude|Flutter|Dart|JSON|Python|iOS|Mac)/;
const clip$1 = (text) => text.length > NAME_MAX$1 ? `${text.slice(0, NAME_MAX$1 - 1)}…` : text;
const namedOf$1 = (kind, args) => {
  const plain = args.filter((arg) => !isFlag(arg) && !/^\d+$/.test(arg));
  if (kind === "first")
    return clip$1(base(plain[0] ?? ""));
  if (kind === "host")
    return hostOf(plain);
  if (kind === "file")
    return clip$1(base(plain.at(-1) ?? ""));
  return kind === "arg" ? clip$1(plain[0] ?? "") : "";
};
const say = (entry, lang, x = "") => fill(textOf$1(entry, lang), x);
function familySay(family, args, lang) {
  const words = args.filter((arg) => !isFlag(arg) || arg === "-m");
  const at = words.findIndex((word) => !PASS_ON.has(word));
  if (words.length === 0 && args.some((arg) => /^(--version|-v|-V)$/.test(arg)))
    return say(VERSION, lang);
  const sub = words[at] ?? words[0] ?? (args.length === 0 ? "" : "-");
  if (SCRIPT_FILE.test(sub))
    return say(SCRIPT, lang, clip$1(base(sub)));
  const known = own(family.sub, sub) ?? own(family.sub, words[0] ?? "") ?? words.map((word) => own(family.sub, word)).find(Boolean);
  const entry = known ?? family.rest;
  return say(entry, lang, entry === family.rest ? clip$1(sub) : namedOf$1(entry[2], words.slice(at + 1)));
}
function scriptSay(call, lang) {
  const first = call.args[0] ?? "";
  const isRunner = own(COMMANDS, call.name) === SCRIPT;
  const isInline = call.args.length === 0 || INLINE.has(first) || first === "<<" || call.args.some((arg) => /^-[a-zA-Z]*[ce]$/.test(arg));
  if (isRunner && isInline)
    return say(SHELL.inlineScript, lang);
  if (isRunner && first === "-m")
    return callSay({ ...call, name: call.args[1] ?? "", args: call.args.slice(2) }, lang);
  const isFetched = FETCHERS.has(call.name) || MANAGERS.has(call.name) && MANAGER_FETCH.has(first);
  if (isFetched) {
    const rest = FETCHERS.has(call.name) ? [...call.args] : call.args.slice(1);
    dropOptions(rest, FETCH_VALUES);
    const [tool = "", ...args] = rest;
    const known = callSay({ name: tool, args, out: "" }, lang);
    return known === say(SHELL.unknown, lang, clip$1(base(tool))) ? say(SHELL.fetchedTool, lang, clip$1(tool)) : known;
  }
  return null;
}
function callSay(call, lang) {
  const name = base(call.name);
  if (isSilent(call))
    return null;
  const special = specialOf(call);
  if (special?.say !== undefined)
    return say(SHELL[special.say], lang, clip$1(special.x ?? ""));
  const script = scriptSay({ ...call, name }, lang);
  if (script !== null)
    return script;
  const family = own(FAMILIES, name);
  if (family !== undefined)
    return familySay(family, call.args, lang);
  const entry = own(COMMANDS, name);
  if (entry !== undefined)
    return say(entry, lang, entry === SERVICE ? name : namedOf$1(entry[2], call.args));
  if (call.name.includes("/"))
    return say(SHELL.ownScript, lang, clip$1([name, ...call.args.filter((arg) => !isFlag(arg)).slice(0, 1)].join(" ")));
  return name.startsWith("$") ? say(SHELL.any, lang) : say(SHELL.unknown, lang, clip$1(name));
}
const lowerFirst = (text, lang) => PROPER.test(text) ? text : text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
function plainShell(command, lang) {
  const steps = stepsOf(command);
  const leads = leadsOf(command);
  const said = leads.map((call) => callSay(call, lang) ?? "");
  const unique = said.filter((text, i) => text !== "" && said.indexOf(text) === i);
  if (unique.length === 0)
    return say(steps.some((pipe) => pipe.some((c) => /^cd\b/.test(c))) ? COMMANDS.cd : SHELL.any, lang);
  const weightiest = weightiestOf(leads);
  const heavy = weightiest === undefined ? "" : said[leads.indexOf(weightiest)] ?? "";
  const first = unique.slice(0, STEPS_SHOWN);
  const picked = heavy === "" || first.includes(heavy) ? first : [...first.slice(0, -1), heavy];
  const shown = picked.map((text, i) => i === 0 ? text : lowerFirst(text, lang));
  const more = unique.length - shown.length;
  return shown.join(textOf$1(SHELL.then, lang)) + (more > 0 ? say(SHELL.more, lang, String(more)) : "");
}

const TR$2 = {
  alıyor: "aldı",
  arıyor: "aradı",
  ayarlıyor: "ayarladı",
  açıyor: "açtı",
  bakıyor: "baktı",
  bağlanıyor: "bağlandı",
  başlatıyor: "başlattı",
  başlıyor: "başladı",
  bekliyor: "bekledi",
  birleştiriyor: "birleştirdi",
  denetliyor: "denetledi",
  derliyor: "derledi",
  değiştiriyor: "değiştirdi",
  durduruyor: "durdurdu",
  döndürüyor: "döndürdü",
  düzeltiyor: "düzeltti",
  düzenliyor: "düzenledi",
  düşünüyor: "düşündü",
  ediyor: "etti",
  getiriyor: "getirdi",
  geçiyor: "geçti",
  gönderiyor: "gönderdi",
  güncelliyor: "güncelledi",
  inceliyor: "inceledi",
  indiriyor: "indirdi",
  işliyor: "işledi",
  kaldırıyor: "kaldırdı",
  artırıyor: "artırdı",
  üretiyor: "üretti",
  kapatıyor: "kapattı",
  bırakıyor: "bıraktı",
  boyutlandırıyor: "boyutlandırdı",
  dönüştürüyor: "dönüştürdü",
  karşılaştırıyor: "karşılaştırdı",
  kaydediyor: "kaydetti",
  kopyalıyor: "kopyaladı",
  koyuyor: "koydu",
  kullanıyor: "kullandı",
  kuruyor: "kurdu",
  listeliyor: "listeledi",
  okuyor: "okudu",
  onaylıyor: "onayladı",
  istiyor: "istedi",
  işaretliyor: "işaretledi",
  duruyor: "kaldı",
  oluşturuyor: "oluşturdu",
  paketliyor: "paketledi",
  sayıyor: "saydı",
  seçiyor: "seçti",
  siliyor: "sildi",
  sorguluyor: "sorguladı",
  soruyor: "sordu",
  sunuyor: "sundu",
  taşıyor: "taşıdı",
  temizliyor: "temizledi",
  tıklıyor: "tıkladı",
  veriyor: "verdi",
  yapıyor: "yaptı",
  yayımlıyor: "yayımladı",
  yazdırıyor: "yazdırdı",
  yazıyor: "yazdı",
  yönetiyor: "yönetti",
  yüklüyor: "yükledi",
  çalıştırıyor: "çalıştırdı",
  çalışıyor: "çalıştı",
  çekiyor: "çekti"
};
const EN$2 = {
  asking: "asked",
  bringing: "brought",
  building: "built",
  changing: "changed",
  checking: "checked",
  clearing: "cleared",
  clicking: "clicked",
  converting: "converted",
  generating: "generated",
  raising: "raised",
  calling: "called",
  carrying: "carried",
  closing: "closed",
  reopening: "reopened",
  approving: "approved",
  marking: "marked",
  hunting: "hunted",
  forgetting: "forgot",
  resizing: "resized",
  comparing: "compared",
  connecting: "connected",
  copying: "copied",
  counting: "counted",
  deleting: "deleted",
  downloading: "downloaded",
  driving: "drove",
  fetching: "fetched",
  finding: "found",
  handing: "handed",
  installing: "installed",
  joining: "joined",
  listing: "listed",
  loading: "loaded",
  looking: "looked",
  making: "made",
  merging: "merged",
  moving: "moved",
  naming: "named",
  opening: "opened",
  overwriting: "overwrote",
  packing: "packed",
  picking: "picked",
  printing: "printed",
  processing: "processed",
  publishing: "published",
  putting: "put",
  querying: "queried",
  reading: "read",
  removing: "removed",
  renaming: "renamed",
  running: "ran",
  saving: "saved",
  searching: "searched",
  sending: "sent",
  setting: "set",
  showing: "showed",
  starting: "started",
  stopping: "stopped",
  switching: "switched",
  taking: "took",
  thinking: "thought",
  throwing: "threw",
  tidying: "tidied",
  typing: "typed",
  undoing: "undid",
  updating: "updated",
  using: "used",
  waiting: "waited",
  working: "worked",
  writing: "wrote"
};
const EN_LEAD = /(^|, then |\bor |\band )([A-Za-z]+ing)(?=$|[\s,)])/g;
const TR_VERB = /(?<![\p{L}\p{N}._/-])[\p{L}]+yor(?=$|[\s,)])/gu;
const NAMED = /(“[^”]*”|"[^"]*"|: .*?(?=, then |, sonra |$))/;
const withCase = (word, past) => word[0] === word[0]?.toUpperCase() ? past[0]?.toUpperCase() + past.slice(1) : past;
const STATES = { tr: [/\bsilinir\)/g, "silindi)"], en: [/\bare lost\)/g, "were lost)"] };
function pastOfPart(text, lang) {
  const [state, past] = STATES[lang];
  if (lang === "tr")
    return text.replace(TR_VERB, (word) => TR$2[word.toLocaleLowerCase("tr")] === undefined ? word : withCase(word, TR$2[word.toLocaleLowerCase("tr")])).replace(state, past);
  return text.replace(state, past).replace(EN_LEAD, (all, lead, word) => {
    const past = EN$2[word.toLowerCase()];
    return past === undefined ? all : lead + withCase(word, past);
  });
}
function doneOf(sentence, lang) {
  const at = sentence.search(NAMED);
  if (at < 0)
    return pastOfPart(sentence, lang);
  const named = NAMED.exec(sentence.slice(at))?.[0] ?? "";
  return pastOfPart(sentence.slice(0, at), lang) + named + doneOf(sentence.slice(at + named.length), lang);
}

const NAME_MAX = 48;
const EDIT = [["Changing the file {x}", "{x} dosyasını değiştiriyor"], "file_path", "file"];
const TASKS = [["Updating its to-do list", "Yapılacaklar listesini güncelliyor"]];
const HELPER = [["Handing a job to a helper agent[: {x}]", "Bir yardımcı ajana iş veriyor[: {x}]"], "description"];
const BACKGROUND = [["Checking on a command running in the background", "Arka planda çalışan komutun durumuna bakıyor"]];
const STOP = [["Stopping a command running in the background", "Arka planda çalışan komutu durduruyor"]];
const TIMER = [["Setting up work to run later", "Daha sonra çalışacak bir iş ayarlıyor"]];
const TOOLS = {
  Read: [["Reading the file {x}", "{x} dosyasını okuyor"], "file_path", "file"],
  Write: [["Writing the file {x}", "{x} dosyasını yazıyor"], "file_path", "file"],
  Edit: EDIT,
  MultiEdit: EDIT,
  NotebookEdit: [["Changing the notebook {x}", "{x} not defterini değiştiriyor"], "notebook_path", "file"],
  Glob: [["Looking for files named like “{x}”", "Adı “{x}” kalıbına uyan dosyaları arıyor"], "pattern"],
  Grep: [["Searching inside files for “{x}”", "Dosyaların içinde “{x}” arıyor"], "pattern"],
  LS: [["Listing the files in a folder", "Bir klasördeki dosyaları listeliyor"]],
  WebSearch: [["Searching the web for “{x}”", "İnternette “{x}” arıyor"], "query"],
  WebFetch: [["Reading a web page[: {x}]", "Bir internet sayfasını okuyor[: {x}]"], "url", "host"],
  Agent: HELPER,
  Task: HELPER,
  SubagentHandback: [["Handing its finished report back to the chat that started it", "Bitirdiği işin raporunu kendisini başlatan sohbete teslim ediyor"]],
  SendMessage: [["Sending a message to another agent", "Başka bir ajana mesaj gönderiyor"]],
  TodoWrite: TASKS,
  TaskCreate: TASKS,
  TaskUpdate: TASKS,
  TaskList: TASKS,
  TaskGet: TASKS,
  update_plan: TASKS,
  Skill: [["Loading a ready-made set of instructions[: {x}]", "Hazır bir talimat paketini (skill) yüklüyor[: {x}]"], "skill"],
  ToolSearch: [["Looking for a tool it needs[: {x}]", "İhtiyaç duyduğu aracı arıyor[: {x}]"], "query", "tools"],
  AskUserQuestion: [["Asking you a question", "Sana bir soru soruyor"]],
  EnterPlanMode: [["Starting to write a plan before it acts", "İşe başlamadan önce plan yazmaya geçiyor"]],
  ExitPlanMode: [["Showing you its plan for approval", "Hazırladığı planı onayına sunuyor"]],
  BashOutput: BACKGROUND,
  TaskOutput: BACKGROUND,
  Monitor: BACKGROUND,
  KillShell: STOP,
  TaskStop: STOP,
  Artifact: [["Publishing a page you can open", "Açabileceğin bir sayfa yayımlıyor"]],
  SendUserFile: [["Sending you a file", "Sana bir dosya gönderiyor"]],
  ScheduleWakeup: TIMER,
  CronCreate: TIMER,
  EnterWorktree: [["Making a separate copy of the project to work in", "Çalışmak için projenin ayrı bir kopyasını açıyor"]]
};
const BROWSER = ["Using the browser", "Tarayıcıyı kullanıyor"];
const SERVERS = [
  [/brows|chrome|playwright/i, BROWSER],
  [/computer/i, ["Using the mouse and keyboard on this computer", "Bu bilgisayarda fareyi ve klavyeyi kullanıyor"]],
  [/github/i, ["Working on GitHub", "GitHub üzerinde çalışıyor"]],
  [/context7/i, ["Reading a library’s up-to-date manual", "Bir kütüphanenin güncel kılavuzunu okuyor"]],
  [/\brea\b/i, ["Taking an app apart to see how it works", "Bir uygulamanın içini açıp nasıl çalıştığına bakıyor"]],
  [/simulator/i, ["Using the iPhone simulator", "iPhone simülatörünü kullanıyor"]],
  [/terminal/i, ["Looking at your terminal", "Terminaline bakıyor"]],
  [/ccd_(session|sidebar|window)/i, ["Working with your chats", "Sohbetlerinle çalışıyor"]],
  [/ccd_|savvy|modz|skins|transceiver/i, ["Updating what the app shows you", "Uygulamanın sana gösterdiklerini güncelliyor"]]
];
const BROWSER_ACTS = [
  [/navigate|open_url|preview_start/, ["Opening a page in the browser", "Tarayıcıda bir sayfa açıyor"]],
  [/screenshot/, ["Taking a picture of the page", "Sayfanın görüntüsünü alıyor"]],
  [/read_page|get_page|page_text|snapshot|find/, ["Reading the page in the browser", "Tarayıcıdaki sayfayı okuyor"]],
  [/click|press|hover|drag/, ["Clicking on the page", "Sayfada bir yere tıklıyor"]],
  [/type|fill|form_input|select/, ["Typing into the page", "Sayfaya yazı yazıyor"]],
  [/console|network|javascript|evaluate/, ["Checking how the page runs", "Sayfanın nasıl çalıştığını denetliyor"]]
];
const AIMED = {
  browserOpen: ["Opening {x} in the browser", "Tarayıcıda {x} sayfasını açıyor"],
  browserAsk: ["Searching for “{x}” in the browser", "Tarayıcıda “{x}” arıyor"],
  serviceOpen: ["Opening {x} through the connected “{s}” service", "Bağlı “{s}” servisiyle {x} adresini açıyor"],
  serviceAsk: ["Searching for “{x}” through the connected “{s}” service", "Bağlı “{s}” servisiyle “{x}” arıyor"]
};
const OTHER = {
  service: ["Using the connected “{x}” service", "Bağlı “{x}” servisini kullanıyor"],
  tool: ["Using the “{x}” tool", "“{x}” aracını kullanıyor"],
  command: ["Running a terminal command", "Bir terminal komutu çalıştırıyor"]
};
const fieldsOf$1 = (input) => typeof input === "object" && input !== null ? input : {};
const clip = (text) => text.length > NAME_MAX ? `${text.slice(0, NAME_MAX - 1)}…` : text;
const firstLine = (text) => text.split(`
`)[0]?.trim() ?? "";
function namedOf(value, as) {
  const text = typeof value === "string" ? firstLine(value) : "";
  if (as === "file")
    return text.split("/").filter(Boolean).at(-1) ?? "";
  if (as === "host")
    return /^[a-z]+:\/\/([^/?#]+)/i.exec(text)?.[1] ?? "";
  if (as === "tools")
    return clip(text.replace(/^select:/, "").split(",").map((name) => (name.split("__").at(-1) ?? name).replace(/_+/g, " ").trim()).join(", "));
  return clip(text);
}
const URL_FIELDS = ["url", "uri", "href", "page_url"];
const ASK_FIELDS = ["query", "q", "search", "search_query"];
const GOTO = /\bgoto\(\s*['"`]([^'"`]+)/;
const SQL = /^\s*(select|insert|update|delete|with|create|alter|drop)\b/i;
function aimOf(fields) {
  const texts = Object.values(fields).filter((value) => typeof value === "string");
  const url = URL_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string") ?? texts.map((text) => GOTO.exec(text)?.[1]).find(Boolean);
  const host = namedOf(url, "host").replace(/^www\./, "");
  if (host !== "")
    return { open: host };
  const ask = ASK_FIELDS.map((key) => fields[key]).find((value) => typeof value === "string" && value.trim() !== "" && !SQL.test(value));
  return typeof ask === "string" ? { ask: namedOf(ask, undefined) } : undefined;
}
function aimedSay(aim, server, lang) {
  const isBrowser = server === "";
  const entry = "open" in aim ? isBrowser ? AIMED.browserOpen : AIMED.serviceOpen : isBrowser ? AIMED.browserAsk : AIMED.serviceAsk;
  return fill(textOf$1(entry, lang).replace("{s}", server), "open" in aim ? aim.open : aim.ask);
}
function serviceSay(tool, fields, lang) {
  const [, server = "", ...rest] = tool.split("__");
  const name = rest.join(" ");
  if (own(TOOLS, rest.join("__")) !== undefined)
    return plainCall(rest.join("__"), fields, lang);
  const known = SERVERS.find(([pattern]) => pattern.test(server))?.[1];
  const aim = aimOf(fields);
  const act = BROWSER_ACTS.find(([pattern]) => pattern.test(name))?.[1];
  if (known === BROWSER)
    return aim !== undefined && (act === undefined || act === BROWSER_ACTS[0]?.[1]) ? aimedSay(aim, "", lang) : textOf$1(act ?? BROWSER, lang);
  if (known !== undefined)
    return textOf$1(known, lang);
  const isId = /^[0-9a-f-]{20,}$/i.test(server);
  if (aim !== undefined)
    return aimedSay(aim, (isId ? name : server).replace(/[_-]+/g, " "), lang);
  return fill(textOf$1(isId ? OTHER.tool : OTHER.service, lang), clip((isId ? name : server).replace(/[_-]+/g, " ")));
}
function plainCall(tool, input, lang) {
  const fields = fieldsOf$1(input);
  if (tool === "Bash" || tool === "PowerShell") {
    const command = typeof fields.command === "string" ? fields.command : "";
    return command.trim() === "" ? textOf$1(OTHER.command, lang) : plainShell(command, lang);
  }
  if (tool.startsWith("mcp__"))
    return serviceSay(tool, fields, lang);
  const known = own(TOOLS, tool);
  if (known === undefined)
    return fill(textOf$1(OTHER.tool, lang), clip(tool));
  const [entry, field, as] = known;
  const named = field === undefined ? "" : namedOf(fields[field], as);
  const template = textOf$1(entry, lang);
  return named === "" && /(^|[^[])\{x\}/.test(template.replace(/\[[^\]]*\]/g, "")) ? fill(textOf$1(OTHER.tool, lang), tool) : fill(template, named);
}
[
  ...Object.values(TOOLS).map(([entry]) => entry),
  ...SERVERS.map(([, entry]) => entry),
  ...BROWSER_ACTS.map(([, entry]) => entry),
  ...Object.values(AIMED),
  ...Object.values(OTHER),
  VERSION,
  ...Object.values(COMMANDS),
  ...Object.values(FAMILIES).flatMap((family) => [family.rest, ...Object.values(family.sub)]),
  ...Object.entries(SHELL).filter(([name]) => name !== "then" && name !== "more").map(([, entry]) => entry)
];

const BUILTIN = {
  Bash: "run",
  PowerShell: "run",
  Read: "read",
  Edit: "write",
  MultiEdit: "write",
  Write: "write",
  NotebookEdit: "write",
  Glob: "search",
  Grep: "search",
  WebFetch: "web",
  WebSearch: "web"
};
const MAX_TARGET = 120;
function kindOf(tool) {
  return BUILTIN[tool] ?? null;
}
const groupKindOf = (tool) => kindOf(tool) ?? (tool.startsWith("mcp__") ? "mcp" : "other");
const mcpServer = (tool) => tool.split("__")[1] ?? "";
function toolLabel(tool) {
  if (!tool.startsWith("mcp__")) {
    return tool;
  }
  const [, server = "", ...name] = tool.split("__");
  return `${server}:${name.join("__")}`;
}
const fieldsOf = (input) => typeof input === "object" && input !== null ? input : {};
const textOf = (value) => typeof value === "string" ? value : "";
const firstString = (fields) => Object.values(fields).map(textOf).find((value) => value !== "") ?? "";
function summarize(tool, input, cwd) {
  const fields = fieldsOf(input);
  const summary = (() => {
    switch (tool) {
      case "Bash":
      case "PowerShell":
        return textOf(fields.command);
      case "Read":
      case "Edit":
      case "MultiEdit":
      case "Write":
        return shortenPath(textOf(fields.file_path), cwd);
      case "NotebookEdit":
        return shortenPath(textOf(fields.notebook_path), cwd);
      case "Glob":
        return textOf(fields.pattern);
      case "Grep": {
        const where = textOf(fields.path);
        return where === "" ? textOf(fields.pattern) : say$1().inPlace(textOf(fields.pattern), shortenPath(where, cwd));
      }
      case "WebFetch":
        return textOf(fields.url).replace(/^https?:\/\//, "");
      case "WebSearch":
        return textOf(fields.query);
      default:
        return firstString(fields);
    }
  })();
  return oneLine(summary).slice(0, MAX_TARGET);
}

function status({ skin, icons }, calls) {
  if (calls.some((call) => call.isInterrupted)) {
    return { glyph: icons.interrupted, color: skin.palette.warn };
  }
  if (calls.some((call) => call.isErrored)) {
    return { glyph: icons.err, color: skin.palette.err };
  }
  if (calls.some((call) => call.isRunning)) {
    return { glyph: icons.running, color: skin.palette.muted };
  }
  return { glyph: icons.ok, color: skin.palette.ok };
}
function railLine(look) {
  const { Text } = look.ui;
  return h(Text, {
    color: look.skin.palette.user
  }, look.icons.rail);
}
function node(look, calls) {
  const { Text } = look.ui;
  const { glyph, color } = status(look, calls);
  const branch = look.prefs.rail && look.surface === "terminal" ? look.icons.branch : "";
  return h(Text, {
    color
  }, `${glyph}`, h(Text, {
    color: look.skin.palette.muted
  }, `${branch} `));
}
function metaSpans(look, meta) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  const spans = [];
  if (meta.added !== undefined && meta.removed !== undefined && meta.added + meta.removed > 0) {
    spans.push(h(Text, {
      color: palette.ok
    }, `+${meta.added}`));
    spans.push(h(Text, {
      color: palette.err
    }, ` −${meta.removed}`));
  }
  if (meta.ms !== undefined) {
    spans.push(h(Text, {
      color: palette.muted
    }, `${spans.length > 0 ? "  " : ""}${formatMs(meta.ms)}`));
  }
  return spans;
}
function withMeta(look, main, meta) {
  const { Box, Text } = look.ui;
  const spans = metaSpans(look, meta);
  if (spans.length === 0) {
    return main;
  }
  if (look.surface !== "terminal") {
    return h(Text, {
      wrap: "wrap"
    }, main, "   ", spans);
  }
  return h(Box, {
    flexDirection: "row"
  }, h(Box, {
    flexGrow: 1,
    flexShrink: 1
  }, main), h(Box, {
    flexShrink: 0,
    paddingLeft: 2
  }, h(Text, null, spans)));
}
function stack(look, line) {
  const { Box } = look.ui;
  return look.prefs.rail && look.surface === "terminal" ? h(Box, {
    flexDirection: "column"
  }, railLine(look), line) : line;
}
function iconRow(look, { Svg, kind, calls, line }) {
  const { Box } = look.ui;
  const { color } = status(look, calls);
  const source = toolIcon(kind, color, calls.some((call) => call.isRunning));
  return h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "flex-start"
  }, h(Svg, {
    source,
    alt: kind,
    width: 16,
    height: 16
  }), h(Box, {
    flexShrink: 1,
    minWidth: 0
  }, line));
}
function outcomeWord(look, call) {
  const { Text } = look.ui;
  if (call.isInterrupted)
    return h(Text, {
      color: look.skin.palette.warn
    }, `  · ${say$1().stopped}`);
  if (call.isErrored)
    return h(Text, {
      color: look.skin.palette.err
    }, `  · ${say$1().failed}`);
  return null;
}
const DETAIL_MAX = 60;
function leadOf(call) {
  const why = purposeOf(call.input);
  if (why !== "")
    return why;
  const sentence = plainCall(call.tool, call.input, lang());
  return call.isRunning || call.isErrored || call.isInterrupted ? sentence : doneOf(sentence, lang());
}
function detailOf(call, target) {
  const detail = target === "" ? toolLabel(call.tool) : `${toolLabel(call.tool)} · ${target}`;
  return detail.length > DETAIL_MAX ? `${detail.slice(0, DETAIL_MAX - 1)}…` : detail;
}
function linkedLine(look, { call, target, meta, linked }) {
  const { Box, Markdown, Text } = look.ui;
  const outcome = outcomeWord(look, call);
  const rest = h(Text, {
    wrap: "wrap"
  }, outcome, h(Text, {
    color: look.skin.palette.muted
  }, `${outcome === null ? "" : "   "}${detailOf(call, target)}`));
  return h(Box, {
    flexDirection: "column"
  }, h(Markdown, {
    key: fileLinksKey(linked),
    text: `**${linked}**`,
    ...look.open && look.cwd !== undefined ? fileLinkProps(`**${linked}**`, { cwd: look.cwd, open: look.open }) : {}
  }), withMeta(look, rest, meta));
}
function toolRow(look, tool) {
  const { call, kind, target, meta } = tool;
  const { Text } = look.ui;
  const { palette } = look.skin;
  if (look.svg !== undefined && typeof tool.linked === "string") {
    return iconRow(look, { Svg: look.svg, kind, calls: [call], line: linkedLine(look, { ...tool, linked: tool.linked }) });
  }
  if (look.svg !== undefined) {
    const line = h(Text, {
      wrap: "wrap"
    }, h(Text, {
      color: palette.fg,
      bold: true
    }, leadOf(call)), outcomeWord(look, call), h(Text, {
      color: palette.muted
    }, `   ${detailOf(call, target)}`));
    return iconRow(look, { Svg: look.svg, kind, calls: [call], line: withMeta(look, line, meta) });
  }
  const main = h(Text, {
    wrap: "truncate-end"
  }, node(look, [call]), h(Text, {
    color: palette[kind]
  }, toolLabel(call.tool)), h(Text, {
    color: call.isErrored ? palette.err : palette.muted
  }, `  ${target}`));
  return stack(look, withMeta(look, main, meta));
}
function groupRow(look, calls) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  const counts = new Map;
  for (const call of calls) {
    const kind = groupKindOf(call.tool);
    const label = kind === "mcp" ? `${say$1().kinds.mcp} ${mcpServer(call.tool)}` : say$1().kinds[kind];
    const seen = counts.get(label);
    counts.set(label, { kind, count: (seen?.count ?? 0) + 1 });
  }
  const parts = [...counts].flatMap(([label, { kind, count }], i) => [
    ...i === 0 ? [] : [h(Text, {
      color: palette.muted
    }, " · ")],
    h(Text, {
      color: palette[kind]
    }, label),
    h(Text, {
      color: palette.muted
    }, ` ${count}`)
  ]);
  return stack(look, h(Text, {
    wrap: "truncate-end"
  }, node(look, calls), parts));
}

const EN$1 = {
  back: "← Looks",
  prompt: "Your message",
  tools: "Tool rows: done, running, failed",
  group: "Folded group of reads and searches",
  diff: "Card for a file’s changes",
  diffNote: "Desktop only; the terminal keeps Claude Code’s own view of the changes.",
  shell: "Command output card",
  shellNote: "Desktop only.",
  shellStates: "Command output card: passed, failed",
  code: "Code block card",
  codeNote: "Desktop only; the terminal keeps Claude Code’s own formatting (markdown).",
  table: "Table",
  tableHeader: ["Look", "Accent", "Time"],
  spinner: "Busy words (spinner)",
  spinnerModes: "Busy words: thinking, running a tool, writing, waiting",
  busy: { thinking: "Thinking", tool: "Running pnpm test", responding: "Writing the reply", requesting: "Waiting for the model" },
  band: "Band above your message box: normal, then a nudge to summarize the chat",
  ask: "Band above a question",
  footer: "Line under each turn (terminal)"
};
const TR$1 = {
  back: "← Görünüm",
  prompt: "Senin mesajın",
  tools: "Araç satırları: bitti, çalışıyor, başarısız",
  group: "Okuma ve aramaların katlanmış grubu",
  diff: "Dosya değişiklikleri kartı",
  diffNote: "Yalnızca masaüstü; terminal Claude Code'un kendi değişiklik görünümünü korur.",
  shell: "Komut çıktısı kartı",
  shellNote: "Yalnızca masaüstü.",
  shellStates: "Komut çıktısı kartı: başarılı, başarısız",
  code: "Kod bloğu kartı",
  codeNote: "Yalnızca masaüstü; terminal Claude Code'un kendi biçimlendirmesini (markdown) korur.",
  table: "Tablo",
  tableHeader: ["Görünüm", "Vurgu", "Süre"],
  spinner: "Meşgul sözcükleri (spinner)",
  spinnerModes: "Meşgul sözcükleri: düşünüyor, araç çalışıyor, yazıyor, bekliyor",
  busy: { thinking: "Düşünüyor", tool: "pnpm test çalışıyor", responding: "Yanıtı yazıyor", requesting: "Modeli bekliyor" },
  band: "Mesaj kutusu üstü bant: normal, sonra sohbeti özetleme önerisi",
  ask: "Soru üstü bant",
  footer: "Tur altı satırı (terminal)"
};
const galleryWords = () => pick$2({ en: EN$1, tr: TR$1 });

const done = { isRunning: false, isErrored: false, isInterrupted: false };
const table = () => ({
  kind: "table",
  header: galleryWords().tableHeader,
  align: ["left", "left", "right"],
  rows: [
    ["noir", "#f5f5f5", "41s"],
    ["tokyo-night", "#7aa2f7", "2.1s"],
    ["dracula", "#bd93f9", "340ms"]
  ]
});
const CODE = ["// Rate limit per route, keyed by user", "export function limit(route: string, perMinute = 60) {", "  return (used: number) => used < perMinute", "}"].join(`
`);
const DIFF = {
  path: "/work/apps/hub/src/server.ts",
  isNewFile: false,
  hunks: [{ oldStart: 12, newStart: 12, lines: [" const app = fastify()", "-app.listen(7447)", "+app.register(rateLimit, { max: 60 })", "+app.listen(7447)"] }]
};
function rowSections(look) {
  const words = galleryWords();
  return [
    [words.prompt, promptRow(look, say$1().samplePrompt)],
    [
      words.tools,
      toolRow(look, { call: { tool: "Bash", input: { command: "pnpm test --filter hub" }, ...done }, kind: "run", target: "pnpm test --filter hub", meta: { ms: 2140 } }),
      toolRow(look, { call: { tool: "Read", input: { file_path: "/work/docs/protocols.md" }, ...done, isRunning: true }, kind: "read", target: "docs/protocols.md", meta: {} }),
      toolRow(look, { call: { tool: "Edit", input: { file_path: "/work/apps/hub/src/server.ts" }, ...done, isErrored: true }, kind: "write", target: "apps/hub/src/server.ts", meta: {} })
    ],
    ...look.svg === undefined ? [[words.group, groupRow(look, [{ tool: "Read", input: {}, ...done }, { tool: "Read", input: {}, ...done }, { tool: "Grep", input: {}, ...done }])]] : []
  ];
}
function terminalSections(look, width) {
  const { Text } = look.ui;
  const { palette } = look.skin;
  const words = galleryWords();
  return [
    [words.diff, h(Text, {
      color: palette.muted
    }, words.diffNote)],
    [words.shell, h(Text, {
      color: palette.muted
    }, words.shellNote)],
    [words.code, h(Text, {
      color: palette.muted
    }, words.codeNote)],
    [words.table, replyRows(look, { segments: [table()], maxWidth: width })],
    [words.spinner, spinnerRow(look, { word: look.skin.spinner[0] ?? "Working", frame: 3, elapsedMs: 12000 })]
  ];
}
function desktopSections(look, svg, width) {
  const words = galleryWords();
  return [
    [words.diff, diffCard(look, { Svg: svg, input: DIFF, shownPath: "apps/hub/src/server.ts", columns: width })],
    [
      words.shellStates,
      terminalCard(look, { Svg: svg, output: { stdout: `Test Files  12 passed (12)
     Tests  148 passed (148)`, stderr: "", interrupted: false }, isErrored: false, columns: width }),
      terminalCard(look, { Svg: svg, output: { stdout: "", stderr: "error TS2322: Type string is not assignable to number", interrupted: false }, isErrored: true, columns: width })
    ],
    [words.code, codeCard(look, { lang: "ts", code: CODE, Svg: svg, columns: width })],
    [words.table, replyRows(look, { segments: [table()], maxWidth: width, Svg: svg })],
    [
      words.spinnerModes,
      desktopSpinnerRow(look, { Svg: svg, mode: "thinking", text: words.busy.thinking }),
      desktopSpinnerRow(look, { Svg: svg, mode: "tool-use", text: words.busy.tool }),
      desktopSpinnerRow(look, { Svg: svg, mode: "responding", text: words.busy.responding }),
      desktopSpinnerRow(look, { Svg: svg, mode: "requesting", text: words.busy.requesting })
    ]
  ];
}
function bandSections(look) {
  const words = galleryWords();
  return [
    [
      words.band,
      usageBand(look, { meters: [{ label: contextLabel(), percent: 42 }, { label: say$1().fiveHour, percent: 18 }], canCompact: true, compact: () => {
        return;
      } }),
      usageBand(look, { meters: [{ label: contextLabel(), percent: 85 }, { label: say$1().fiveHour, percent: 61 }], canCompact: true, compact: () => {
        return;
      } })
    ],
    [words.ask, askBand(look, ["Approach", "Store"])],
    [words.footer, footerRow(look, { word: look.skin.done[0] ?? "Done", durationMs: 41000, stats: { tools: 6, added: 18, removed: 3 } })]
  ];
}
function galleryPane(look, { columns, back }) {
  const { Box, Button, Text } = look.ui;
  const width = Math.max(40, columns - 4);
  const cards = look.svg === undefined ? terminalSections(look, width) : desktopSections(look, look.svg, width);
  return h(Box, {
    flexDirection: "column"
  }, h(Box, {
    key: "back",
    flexDirection: "row",
    marginBottom: 1
  }, h(Button, {
    key: "gallery-back",
    label: galleryWords().back,
    plain: true,
    dimColor: true,
    onPress: back
  })), [...rowSections(look), ...cards, ...bandSections(look)].map(([title, ...items], i) => h(Box, {
    flexDirection: "column",
    marginBottom: 1
  }, h(Text, {
    dimColor: true,
    bold: true
  }, `${i + 1}  ${title}`), items)));
}

const FILL = /<rect\b[^>]*\bdata-m-fill\b[^>]*>/g;
const DONE = /<path\b[^>]*\bdata-m-done\b[^>]*>/g;
const WIDTH = /\swidth="([\d.]+)"/;
const CLASS = /\sclass="([^"]*)"/;
const STYLE = /\sstyle="([^"]*)"/;
const MIN_RATIO_STEP = 0.02;
const RATIO_DIGITS = 3;
const widthOf = (tag) => Number(WIDTH.exec(tag)?.[1] ?? 0);
function withClass(tag, name, extra = "") {
  const tagged = CLASS.test(tag) ? tag.replace(CLASS, (_, classes) => ` class="${classes} ${name}"`) : tag.replace(/\s*\/?>$/, ` class="${name}"$&`);
  return tagged.replace(/\s*\/?>$/, `${extra}$&`);
}
function slideFills(before, now) {
  const old = before.match(FILL) ?? [];
  if (old.length !== (now.match(FILL) ?? []).length)
    return now;
  let index = 0;
  return now.replace(FILL, (tag) => {
    const was = old[index++];
    const from = was === undefined ? 0 : widthOf(was);
    const to = widthOf(tag);
    if (from <= 0 || to <= 0 || Math.abs(from - to) / to < MIN_RATIO_STEP)
      return tag;
    const slide = `--m-from:${(from / to).toFixed(RATIO_DIGITS)}`;
    const styled = STYLE.test(tag) ? tag.replace(STYLE, (_, rules) => ` style="${slide};${rules}"`) : tag.replace(/\s*\/?>$/, ` style="${slide}"$&`);
    return withClass(styled, "m-from");
  });
}
function drawDone(before, now) {
  const had = (before.match(DONE) ?? []).length;
  let index = 0;
  return now.replace(DONE, (tag) => index++ < had ? tag : withClass(tag, "m-draw", ' pathLength="1"'));
}
function markChanges(before, now) {
  return drawDone(before, slideFills(before, now));
}

const STAGGER_MS = 45;
const EASE = "cubic-bezier(.2,.8,.2,1)";
const INK = (cls) => `.${cls}{fill:#fff}@media (prefers-color-scheme: light){.${cls}{fill:#000}}`;
const RULES = {
  "m-in": `.m-in{animation:m-in .2s ${EASE} both}@keyframes m-in{from{opacity:0;transform:translateY(4px)}}`,
  "m-fade": `.m-fade{animation:m-fade .5s ${EASE} both}@keyframes m-fade{from{opacity:0}}`,
  "m-grow": `.m-grow{transform-box:fill-box;transform-origin:left center;animation:m-grow .7s ${EASE} both}@keyframes m-grow{from{transform:scaleX(0)}}`,
  "m-px": `.m-px{transform-box:fill-box;transform-origin:center;animation:m-px .34s ${EASE} both}@keyframes m-px{from{opacity:0;transform:translateY(-10px) scale(.6)}}`,
  "m-pop": `.m-pop{transform-box:fill-box;transform-origin:center;animation:m-pop .32s ${EASE}}@keyframes m-pop{40%{transform:scale(1.14)}}`,
  "m-flash": `${INK("m-flash")}.m-flash{opacity:0;animation:m-flash 1.6s ease-out both}@keyframes m-flash{from{opacity:.14}to{opacity:0}}`,
  "m-from": `.m-from{transform-box:fill-box;transform-origin:left center;animation:m-from .32s ${EASE} both}@keyframes m-from{from{transform:scaleX(var(--m-from))}}`,
  "m-draw": `.m-draw{stroke-dasharray:1;animation:m-draw .32s ${EASE} .12s both}@keyframes m-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`,
  "m-breathe": ".m-breathe{animation:m-breathe 1.8s steps(9,end) infinite}@keyframes m-breathe{50%{opacity:.4}}",
  "m-ring": ".m-ring{transform-box:fill-box;transform-origin:center;animation:m-ring 1.8s steps(18,end) infinite}@keyframes m-ring{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(2.8)}}",
  "m-scan": `.m-scan{animation:m-scan 1.6s steps(4,end) infinite}@keyframes m-scan{0%{opacity:0}20%,70%{opacity:1}to{opacity:0;transform:translateY(var(--m-scan,8px))}}`,
  "m-write": `.m-write{stroke-dasharray:1;animation:m-write 1.4s steps(8,end) infinite}@keyframes m-write{from{stroke-dashoffset:1}60%,to{stroke-dashoffset:0}}`,
  "m-caret": ".m-caret{animation:m-caret 1s steps(1) infinite}@keyframes m-caret{50%{opacity:0}}",
  "m-sweep": ".m-sweep{transform-box:fill-box;transform-origin:center;animation:m-sweep 1.6s steps(5,end) infinite}@keyframes m-sweep{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}",
  "m-ticks": `.m-ticks>*{animation:m-ticks 1.8s steps(3,end) infinite}.m-ticks>:nth-child(2){animation-delay:.288s}.m-ticks>:nth-child(3){animation-delay:.576s}@keyframes m-ticks{0%,8%{opacity:0;transform:translateY(2px)}24%,84%{opacity:1;transform:none}to{opacity:0}}`,
  "m-wash": `${INK("m-wash")}.m-wash{opacity:0;transition:opacity .12s ${EASE}}svg:hover .m-wash{opacity:.06}`,
  "m-tile": `.m-tile{transform-box:fill-box;transform-origin:center;transition:transform .12s ${EASE}}svg:hover .m-tile{transform:translateY(-1px) scale(1.06)}`
};
const REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}";
function motionRules(body) {
  const isNew = (name) => !body.includes(`@keyframes ${name}{`) && !body.includes(`.${name}{`);
  return Object.keys(RULES).filter((name) => new RegExp(`\\b${name}\\b`).test(body) && isNew(name)).map((name) => RULES[name]).join("");
}
function motionCss(body) {
  const rules = motionRules(body);
  return rules === "" ? "" : `${rules}${REDUCED}`;
}
Object.values(RULES).join("");
const isEntering = (cue) => cue.phase === "enter";
function entering(body, cue, kind = "in") {
  if (!isEntering(cue))
    return body;
  return `<g class="m-${kind}" style="animation-delay:${cue.order * STAGGER_MS}ms">${body}</g>`;
}
const FLASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-flash"/>';
const WASH = '<rect x="0" y="0" width="100%" height="100%" rx="10" class="m-wash"/>';

function stableDrawings() {
  const kept = new Map;
  return {
    reset: () => kept.clear(),
    draw: (key, what, build) => {
      const signature = typeof what === "string" ? what : JSON.stringify(what);
      const before = kept.get(key);
      if (before !== undefined && before.what === signature)
        return before.drawing;
      const drawing = build(before === undefined ? "enter" : "change");
      kept.set(key, { what: signature, drawing });
      return drawing;
    }
  };
}

const TAG_WIDTH = /^[\s\S]*?<svg\b[^>]*?\swidth="([\d.]+)"/;
const SVG = /^([\s\S]*?<svg\b[^>]*>)([\s\S]*)(<\/svg>\s*)$/;
const SCHEME = "<style>:root{color-scheme:light dark}</style>";
const SAYS_SCHEME = /(^|[^-\w])color-scheme\s*:/;
const PASS_MS = 120;
const MAX_ORDER = 12;
const LIVE_MS = 30000;
function animate(source, spec) {
  const moved = spec.cue.phase === "change" && spec.before !== undefined ? markChanges(spec.before, source) : source;
  const parts = SVG.exec(moved);
  if (parts === null)
    return source;
  const [, open, inner = "", close] = parts;
  const scheme = SAYS_SCHEME.test(inner) ? "" : SCHEME;
  const lit = `${spec.isRow === true ? WASH : ""}${spec.cue.phase === "change" && spec.isLive !== true ? FLASH : ""}${inner}`;
  const body = entering(lit, spec.cue);
  const css = motionCss(body);
  return `${open}${scheme}${css === "" ? "" : `<style>${css}</style>`}${body}${close}`;
}
function paneMotion() {
  const drawings = stableDrawings();
  const shown = new Map;
  const pass = { at: Number.NEGATIVE_INFINITY, entered: 0 };
  const begin = () => {
    const now = Date.now();
    if (now - pass.at > PASS_MS)
      pass.entered = 0;
    pass.at = now;
  };
  return {
    reset: () => {
      drawings.reset();
      shown.clear();
    },
    pic: (key, pic, opts = {}) => {
      begin();
      const what = `${opts.isRow === true ? "row:" : ""}${pic.source}`;
      const now = { shows: opts.shows === undefined ? what : JSON.stringify(opts.shows), width: String(pic.width ?? TAG_WIDTH.exec(pic.source)?.[1]), source: pic.source };
      const source = drawings.draw(key, what, (built) => {
        const order = built === "enter" ? Math.min(MAX_ORDER, pass.entered++) : 0;
        const before = shown.get(key);
        const isQuiet = before !== undefined && (before.shows === now.shows || before.width !== now.width);
        const phase = built === "change" && isQuiet ? "still" : built;
        const lastChange = before?.changedAt ?? Number.NEGATIVE_INFINITY;
        const isLive = phase === "change" && pass.at - lastChange < LIVE_MS;
        shown.set(key, { ...now, changedAt: phase === "change" ? pass.at : lastChange });
        return animate(pic.source, { cue: { phase, order }, isRow: opts.isRow, before: before?.source, isLive });
      });
      return { ...pic, source, isInteractive: true };
    }
  };
}

const LOOK_PICTURE = { width: 150, height: 60 };
const BACKDROP_PICTURE = { width: 96, height: 60 };
const RADIUS = 8;
const DARK_PAGE = 0.5;
const LIGHT_PAGE = 0.06;
const BUBBLE = 0.32;
const STRONG = 0.85;
const SOFT = 0.5;
const UNDERLINE = 0.6;
const HAIRLINE = 0.22;
const VEIL = 0.85;
const BOX_LINE = 0.35;
const APP = {
  dark: { ground: "#1f1e1d", fg: "#c3c0b6", muted: "#7d7a72", link: "#d97757" },
  light: { ground: "#faf9f5", fg: "#3d3d3a", muted: "#8f8c84", link: "#c6613f" }
};
const appOf = (isLight) => isLight ? APP.light : APP.dark;
function groundOf(skin, isLight) {
  if (isLight)
    return skin.app?.light["surface-0"] ?? deepen((skin.light ?? toLight(skin.palette)).surface, LIGHT_PAGE);
  return skin.app?.dark["surface-0"] ?? deepen(skin.palette.surface, DARK_PAGE);
}
const bar = (x, y, width, fill, opacity = 1) => `<rect x="${x}" y="${y}" width="${width}" height="3" rx="1.5" fill="${fill}" fill-opacity="${opacity}"/>`;
const svg = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">${body}</svg>`;
const tickPath = (x, y, color, width = 2) => `<path d="M${x} ${y}l3 3 6-6" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
function edge(size, ink, isOn) {
  const { width, height } = size;
  if (!isOn)
    return `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${RADIUS}" fill="none" stroke="${ink.fg}" stroke-opacity="${HAIRLINE}"/>`;
  return [
    `<rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="${RADIUS - 1}" fill="none" stroke="${ink.accent}" stroke-width="3"/>`,
    `<circle cx="14" cy="14" r="8" fill="${ink.accent}"/>`,
    tickPath(10, 14, ink.ground)
  ].join("");
}
function chat$1(ink, isOn) {
  const { width, height } = LOOK_PICTURE;
  return svg(LOOK_PICTURE, [
    `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${ink.ground}"/>`,
    `<rect x="${width - 96}" y="6" width="86" height="16" rx="8" fill="${ink.accent}" fill-opacity="${BUBBLE}"/>`,
    `<rect x="${width - 91}" y="10" width="3" height="8" rx="1.5" fill="${ink.accent}"/>`,
    bar(width - 83, 12.5, 60, ink.fg, STRONG),
    `<circle cx="14" cy="31" r="4.5" fill="${ink.run}"/>`,
    bar(25, 29.5, 58, ink.fg, STRONG),
    bar(89, 29.5, 30, ink.muted),
    `<circle cx="14" cy="42" r="4.5" fill="${ink.edit}"/>`,
    bar(25, 40.5, 46, ink.link),
    `<rect x="25" y="45" width="46" height="1" fill="${ink.link}" fill-opacity="${UNDERLINE}"/>`,
    bar(77, 40.5, 36, ink.fg, SOFT),
    tickPath(9, 52, ink.ok, 2.5),
    bar(25, 51.5, 34, ink.muted),
    edge(LOOK_PICTURE, ink, isOn)
  ].join(""));
}
function lookPicture(shot) {
  const { palette } = shot;
  const app = appOf(shot.isLight);
  const ground = shot.isPainted ? shot.ground : app.ground;
  const link = shot.isLinked ? palette.write : app.link;
  return chat$1({ ground, fg: palette.fg, muted: palette.muted, accent: palette.user, run: palette.run, edit: palette.write, link, ok: palette.ok }, shot.isOn);
}
function offPicture({ isOn, isLight }) {
  const app = appOf(isLight);
  return chat$1({ ground: app.ground, fg: app.fg, muted: app.muted, accent: app.fg, run: app.muted, edit: app.muted, link: app.link, ok: app.muted }, isOn);
}
const SHORE = {
  dark: { sky: ["#3d2a63", "#93504a"], sun: "#d99a5a", far: "#4a3560", town: "#6b4a62", lamp: "#f2c27a", sea: "#43315f", lawn: "#36503a", tree: "#22372c" },
  light: { sky: ["#9ccdf6", "#d3eef8"], sun: "#ffdf8a", far: "#b4d3dd", town: "#f4e3d0", lamp: "#8fb4c8", sea: "#86c8e0", lawn: "#9fd08a", tree: "#5f9f6a" }
};
const CRAB = "#e2663f";
function crab(x, y) {
  return `<g fill="${CRAB}"><ellipse cx="${x}" cy="${y}" rx="4" ry="2.6"/><circle cx="${x - 5}" cy="${y - 2.5}" r="1.4"/><circle cx="${x + 5}" cy="${y - 2.5}" r="1.4"/></g>`;
}
function scenery(kind, scheme) {
  const { width, height } = BACKDROP_PICTURE;
  if (kind === "none")
    return `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="${APP[scheme].ground}"/>`;
  const { sky, sun, far, town, lamp, sea, lawn, tree } = SHORE[scheme];
  const foot = `V${height - RADIUS} Q${width} ${height} ${width - RADIUS} ${height} H${RADIUS} Q0 ${height} 0 ${height - RADIUS}Z`;
  return [
    `<defs><linearGradient id="sky-${scheme}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".5" stop-color="${sky[1]}"/></linearGradient></defs>`,
    `<rect width="${width}" height="${height}" rx="${RADIUS}" fill="url(#sky-${scheme})"/>`,
    `<circle cx="38" cy="${scheme === "dark" ? 19 : 12}" r="5" fill="${sun}"/>`,
    `<path d="M0 27 V21 Q14 15 30 21 T62 20 T${width} 18 V27Z" fill="${far}"/>`,
    `<path d="${TOWN}" fill="${town}"/><path d="${WINDOWS}" stroke="${lamp}" stroke-width="1" fill="none"/>`,
    `<path d="M0 27 H${width} ${foot}" fill="${sea}"/>`,
    `<path d="M0 37 Q30 35 60 37 T${width} 36 ${foot}" fill="${lawn}"/>`,
    `<g fill="${tree}"><path d="M84.3 40V30h1.4v10z"/><circle cx="85" cy="25" r="5.5"/><circle cx="81" cy="29" r="4"/><circle cx="89" cy="29" r="4"/></g>`
  ].join("");
}
const TOWN = "M44 27v-7h4v-3h4v5h2v-2a5 5 0 0 1 10 0v2h2v-11l1.5-4 1.5 4v11h3v-5h4v3h3v7z";
const WINDOWS = "M49.5 19.5h1M46 23h1M58.5 23h1M67 14h1M73.5 20h1M77 23.5h1";
function backdropPicture(kind, opts) {
  const scheme = opts.isLight ? "light" : "dark";
  const app = APP[scheme];
  const { width } = BACKDROP_PICTURE;
  const box = `<rect x="12" y="42" width="${width - 24}" height="11" rx="5.5" fill="${app.ground}" fill-opacity="${VEIL}" stroke="${app.fg}" stroke-opacity="${BOX_LINE}"/>`;
  const crabs = kind === "world" ? `${crab(30, 39)}${crab(66, 39)}` : "";
  return svg(BACKDROP_PICTURE, `${scenery(kind, scheme)}${box}${crabs}${edge(BACKDROP_PICTURE, { fg: app.fg, accent: opts.accent, ground: app.ground }, opts.isOn)}`);
}

const HOME_LABEL = "‹ modz";
function HomeButton(ui, onPress, title) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    key: "modz-home-row",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 1
  }, h(Button, {
    key: "modz-home",
    label: HOME_LABEL,
    plain: true,
    dimColor: true,
    onPress
  }), title === undefined || title === "" ? null : h(Text, {
    key: "modz-page-title",
    weight: "semibold"
  }, title));
}

const CITIES = {
  istanbul: { lat: 41.02, lon: 28.97, km: 70, name: "Istanbul", tr: "İstanbul", zone: "Europe/Istanbul" },
  ankara: { lat: 39.92, lon: 32.85, km: 45, name: "Ankara" },
  izmir: { lat: 38.42, lon: 27.14, km: 45, name: "Izmir", tr: "İzmir" },
  london: { lat: 51.51, lon: -0.13, km: 45, name: "London", tr: "Londra", zone: "Europe/London" },
  paris: { lat: 48.86, lon: 2.35, km: 40, name: "Paris", zone: "Europe/Paris" },
  berlin: { lat: 52.52, lon: 13.4, km: 40, name: "Berlin", zone: "Europe/Berlin" },
  newyork: { lat: 40.71, lon: -74.01, km: 45, name: "New York", zone: "America/New_York", also: ["nyc", "new york city"] },
  sanfrancisco: { lat: 37.77, lon: -122.42, km: 60, name: "San Francisco", also: ["sf"] },
  tokyo: { lat: 35.68, lon: 139.75, km: 50, name: "Tokyo", zone: "Asia/Tokyo", also: ["tokio"] }
};
const plainName = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i").toLowerCase().replace(/\s+/g, " ").trim();
const cityNamed = (text) => Object.values(CITIES).find(({ name, tr, also = [] }) => [name, tr ?? name, ...also].some((known) => plainName(known) === plainName(text)));

function cityOfZone(zone) {
  const parts = zone.split("/");
  const city = parts.at(-1)?.replaceAll("_", " ").trim();
  if (parts.length < 2 || parts[0] === "Etc" || city === undefined || !/^[\p{L} .'-]+$/u.test(city))
    return;
  return city;
}

async function findPlace(host, asked, lang) {
  const known = cityNamed(asked);
  if (known !== undefined)
    return { name: nameIn(known, lang), lat: known.lat, lon: known.lon };
  const [city = "", ...region] = asked.split(",").map((part) => part.trim());
  return city === "" ? null : placeIn(await host.lookUp(placeUrl(city, lang)), region.join(" "));
}
const nameIn = ({ name, tr }, lang) => lang === "tr" ? tr ?? name : name;
function cityHere(lang, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const city = cityOfZone(zone);
  const known = city === undefined ? undefined : cityNamed(city);
  return known === undefined ? city : nameIn(known, lang);
}
async function runPlace(host, asked) {
  const words = say$1();
  if (asked === null) {
    await keepPlace(host, null);
    return { isDone: true, text: words.placeAuto(cityHere(lang())) };
  }
  try {
    const place = await findPlace(host, asked, lang());
    if (place === null)
      return { isDone: false, text: words.placeUnknown(asked) };
    await keepPlace(host, place);
    return { isDone: true, text: words.placeSet(place.name) };
  } catch {
    return { isDone: false, text: words.placeUnreached };
  }
}

const EN = {
  presets: "Ready looks",
  presetsHint: "press its name to apply it at once",
  inUse: "✓",
  backdrop: "Background",
  backdropHint: "Desktop only; the sky needs the Agents mod",
  backdropNeeds: "the sky and the crabs come with the Agents mod",
  backdrops: { none: "Plain", sky: "Sky", world: "With crabs" },
  backdropAlt: { none: "The chat on a plain page", sky: "The chat with a sky and land behind it", world: "The chat with a sky, land and crabs on the message box" },
  lookAlt: (name) => `How the chat looks in ${name}`,
  customise: "Customise",
  customiseShut: "▸",
  customiseWhat: "Chat, app, place, weather and colours, one by one",
  customiseOpen: "▾",
  chat: "Chat",
  app: "App",
  weather: "Place and weather",
  colors: "Colours",
  terminal: "Terminal",
  on: "On",
  off: "Off",
  names: { links: "Links in colour", tables: "Tables as cards", clip: "Shorten long output", band: "Usage line", scene: "Scene", app: "Colour the app", place: "Place", weather: "Real weather", rail: "Line joining the steps", shimmer: "Shimmering wait word", icons: "Icons" },
  hints: {
    links: "A link takes the colour of where it goes: code, docs, video…",
    tables: "Drawn as a picture: a table card cannot be selected or copied",
    clip: "Only the first and last lines of a long output; a failed one stays whole",
    band: "Above the message box: how full the chat's memory is and how much allowance is used",
    scene: "A small living picture above the message box; press for the next one",
    app: "The desktop app itself takes this look's colours",
    weather: "The sky follows the weather of that place. Only its position, rounded to a town's width, leaves the computer, to Open-Meteo: no account, nothing else.",
    place: "The land, the sun and the season behind the chat; press to type another city",
    placing: "A large city has its own skyline, any other place its own kind of land. The name you type is looked up at Open-Meteo.",
    icons: "The marks of the steps and the turn; plain letters suit older terminals"
  },
  iconStyles: { unicode: "Symbols", ascii: "Plain letters" },
  sceneOff: "Turn the scene off",
  placeAuto: "Automatic",
  placeBack: "Back to automatic",
  city: "City",
  cityExample: "e.g. London",
  placeGo: "Go there",
  terminalElsewhere: "Two settings matter only in the terminal (the line joining the steps, the shimmering wait word): open this page there with /skin.",
  colorsHint: "Press a colour, then type its new code",
  colorNow: (name, hex) => `${name}: ${hex}`,
  colorChanged: "changed",
  colorCode: "Colour code",
  colorExample: "e.g. #E58A5F",
  paint: "Paint",
  reset: "Back to default",
  askClaude: "Or ask Claude: ",
  askExample: "“make a look that feels like a sunset”",
  openGallery: "Open the gallery"
};
const TR = {
  presets: "Hazır görünümler",
  presetsHint: "adına bas, hemen uygulanır",
  inUse: "✓",
  backdrop: "Arka plan",
  backdropHint: "Yalnız masaüstü; gökyüzü için Ajanlar modu gerekir",
  backdropNeeds: "gökyüzü ve yengeçler Ajanlar moduyla gelir",
  backdrops: { none: "Sade", sky: "Gökyüzü", world: "Yengeçli" },
  backdropAlt: { none: "Sade bir sayfada sohbet", sky: "Arkasında gökyüzü ve arazi olan sohbet", world: "Arkasında gökyüzü, arazi ve mesaj kutusunda yengeçler olan sohbet" },
  lookAlt: (name) => `Sohbetin ${name} görünümündeki hali`,
  customise: "Özelleştir",
  customiseShut: "▸",
  customiseWhat: "Sohbet, uygulama, yer, hava ve renkler, tek tek",
  customiseOpen: "▾",
  chat: "Sohbet",
  app: "Uygulama",
  weather: "Yer ve hava",
  colors: "Renkler",
  terminal: "Terminal",
  on: "Açık",
  off: "Kapalı",
  names: { links: "Renkli bağlantılar", tables: "Tablolar kart olarak", clip: "Uzun çıktıyı kısalt", band: "Kullanım satırı", scene: "Sahne", app: "Uygulamayı boya", place: "Yer", weather: "Gerçek hava", rail: "Adımları birleştiren çizgi", shimmer: "Işıldayan bekleme sözü", icons: "İkonlar" },
  hints: {
    links: "Bağlantı gittiği yerin rengini alır: kod, belge, video…",
    tables: "Resim olarak çizilir: kart halindeki tablo seçilip kopyalanamaz",
    clip: "Uzun çıktının yalnız ilk ve son satırları; hata veren çıktı tam kalır",
    band: "Mesaj kutusunun üstünde: sohbet hafızası ne kadar dolu, kullanım hakkının ne kadarı gitti",
    scene: "Mesaj kutusunun üstünde küçük, canlı bir resim; bas, sıradakine geç",
    app: "Masaüstü uygulamasının kendisi de bu görünümün renklerini alır",
    weather: "Gökyüzü o yerdeki havayı izler. Bilgisayardan yalnız o yerin konumu (bir kasaba genişliğine yuvarlanmış) Open-Meteo'ya gider: hesap yok, başka bilgi yok.",
    place: "Sohbetin arkasındaki manzara, güneş ve mevsim; başka şehir yazmak için bas",
    placing: "Büyük şehirlerin kendi silueti var, öteki yerler kendi doğasıyla çizilir. Yazdığın ad Open-Meteo'da aranır.",
    icons: "Adımların ve turun işaretleri; düz harfler eski terminallere uyar"
  },
  iconStyles: { unicode: "Simgeler", ascii: "Düz harfler" },
  sceneOff: "Sahneyi kapat",
  placeAuto: "Otomatik",
  placeBack: "Otomatiğe dön",
  city: "Şehir",
  cityExample: "örn. İzmir",
  placeGo: "Oraya geç",
  terminalElsewhere: "İki ayar yalnız terminalde işe yarar (adımları birleştiren çizgi, ışıldayan bekleme sözü): bu sayfayı orada /skin ile aç.",
  colorsHint: "Bir renge bas, sonra yeni kodunu yaz",
  colorNow: (name, hex) => `${name}: ${hex}`,
  colorChanged: "değiştirildi",
  colorCode: "Renk kodu",
  colorExample: "örn. #E58A5F",
  paint: "Boya",
  reset: "Varsayılana dön",
  askClaude: "Ya da Claude'a sor: ",
  askExample: "“gün batımı gibi hissettiren bir görünüm yap”",
  openGallery: "Galeriyi aç"
};
const pageWords = () => pick$2({ en: EN, tr: TR });

const hotkeyOf = (look, key) => look.surface === "terminal" && key !== undefined ? { hotkey: key } : {};
function heading(ui, head) {
  const { Box, Text } = ui;
  return h(Box, {
    key: `heading-${head.title}`,
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2
  }, h(Text, {
    dimColor: true,
    bold: true
  }, head.title), head.hint === undefined ? null : h(Text, {
    dimColor: true
  }, head.hint));
}
function option({ look, ui }, o) {
  const { Box, Button, Text } = ui;
  return h(Box, {
    key: `option-${o.key}`,
    flexDirection: "column"
  }, h(Box, {
    key: `row-${o.key}`,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 2
  }, h(Button, {
    key: o.button ?? `toggle-${o.key}`,
    label: o.name,
    plain: true,
    ...hotkeyOf(look, o.hotkey),
    onPress: o.onPress
  }), h(Text, {
    dimColor: !o.isOn
  }, o.state)), o.hint === undefined ? null : h(Text, {
    dimColor: true
  }, o.hint));
}
function group(parts, title, body) {
  const { Box } = parts.ui;
  return h(Box, {
    key: `group-${title}`,
    flexDirection: "column",
    rowGap: 1
  }, heading(parts.ui, { title }), body);
}
const onOff = (isOn) => isOn ? pageWords().on : pageWords().off;
function toggle(parts, word, o) {
  const words = pageWords();
  const isOn = parts.look.prefs[TOGGLES[word]];
  const hints = words.hints;
  const hint = o.hasHint === true ? hints[word] : undefined;
  return option(parts, { key: word, name: words.names[word], state: onOff(isOn), isOn, hint, hotkey: o.hotkey, onPress: () => parts.actions.toggle(word) });
}
function chat(parts) {
  const { look, ui, actions } = parts;
  const words = pageWords();
  const scene = look.prefs.scene;
  return group(parts, words.chat, [
    toggle(parts, "links", { hotkey: "l", hasHint: true }),
    toggle(parts, "tables", { hotkey: "t", hasHint: true }),
    toggle(parts, "clip", { hotkey: "c", hasHint: true }),
    toggle(parts, "band", { hotkey: "b", hasHint: true }),
    option(parts, { key: "scene", button: "scene", name: words.names.scene, state: sceneNamed(scene)?.label ?? words.off, isOn: scene !== "off", hint: words.hints.scene, hotkey: "w", onPress: actions.scene }),
    scene === "off" ? null : h(ui.Button, {
      key: "scene-off",
      label: words.sceneOff,
      plain: true,
      dimColor: true,
      onPress: actions.sceneOff
    }),
    option(parts, { key: "icons", button: "icons", name: words.names.icons, state: words.iconStyles[look.prefs.icons], isOn: true, hint: words.hints.icons, hotkey: "i", onPress: actions.icons })
  ]);
}
function place({ look, ui, model, actions }) {
  const { Box, Button, Input, Text } = ui;
  const words = pageWords();
  const here = cityHere(lang());
  const state = model.place?.name ?? (here === undefined ? words.placeAuto : `${words.placeAuto} · ${here}`);
  return h(Box, {
    key: "option-place",
    flexDirection: "column",
    alignItems: "flex-start",
    rowGap: model.isPlacing ? 1 : 0
  }, h(Box, {
    key: "row-place",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 2
  }, h(Button, {
    key: "place",
    label: words.names.place,
    plain: true,
    ...hotkeyOf(look, "y"),
    onPress: () => actions.placing(!model.isPlacing)
  }), h(Text, {
    dimColor: model.place === null
  }, state), model.place === null ? null : h(Button, {
    key: "place-auto",
    label: words.placeBack,
    plain: true,
    dimColor: true,
    onPress: () => actions.place(null)
  })), h(Text, {
    dimColor: true
  }, model.isPlacing ? words.hints.placing : words.hints.place), model.isPlacing ? h(Input, {
    key: "city",
    label: words.city,
    placeholder: words.cityExample,
    value: "",
    submitLabel: words.placeGo,
    onSubmit: (value) => actions.place(value.trim())
  }) : null);
}
function weather(parts) {
  const words = pageWords();
  const answer = parts.model.weather;
  const state = onOff(answer === "on");
  return group(parts, words.weather, [
    place(parts),
    option(parts, { key: "weather", name: words.names.weather, state, isOn: answer === "on", hint: words.hints.weather, hotkey: "h", onPress: () => parts.actions.weather(answer !== "on") })
  ]);
}
function square({ look, ui }, hex) {
  const { Box, Text } = ui;
  const fill = h(Text, {
    backgroundColor: hex
  }, "  ");
  return look.surface === "terminal" ? fill : h(Box, {
    borderStyle: "single",
    borderColor: "subtle"
  }, fill);
}
function swatches(parts) {
  const { look, ui, model, actions } = parts;
  const { Box, Button } = ui;
  return h(Box, {
    key: "swatches",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 2,
    rowGap: look.surface === "terminal" ? 0 : 1
  }, SLOTS.map((slot) => h(Box, {
    key: `swatch-${slot}`,
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center",
    width: SWATCH_COLUMNS
  }, square(parts, look.skin.palette[slot]), h(Button, {
    key: `paint-${slot}`,
    label: say$1().slots[slot],
    plain: true,
    dimColor: slot !== model.editing,
    onPress: () => actions.edit(slot)
  }))));
}
function colors(parts) {
  const { look, ui, model, actions } = parts;
  const { Box, Button, Input, Text } = ui;
  const { palette } = look.skin;
  const words = pageWords();
  const name = (slot) => say$1().slots[slot];
  const isChanged = model.changed.includes(model.editing);
  return group(parts, words.colors, [
    h(Text, {
      key: "colors-hint",
      dimColor: true
    }, words.colorsHint),
    swatches(parts),
    h(Box, {
      key: "paint-row",
      flexDirection: "column",
      alignItems: "flex-start",
      rowGap: 1
    }, h(Box, {
      key: "color-now",
      flexDirection: "row",
      columnGap: 1,
      alignItems: "center"
    }, square(parts, palette[model.editing]), h(Text, null, words.colorNow(name(model.editing), palette[model.editing])), isChanged ? h(Text, {
      dimColor: true
    }, `· ${words.colorChanged}`) : null), look.surface === "terminal" || model.isTyping ? h(Input, {
      key: "hex",
      label: words.colorCode,
      placeholder: words.colorExample,
      value: "",
      submitLabel: words.paint,
      onSubmit: (value) => actions.paint(value.trim())
    }) : null, isChanged ? h(Button, {
      key: "reset-color",
      label: words.reset,
      plain: true,
      dimColor: true,
      onPress: actions.reset
    }) : null),
    h(Box, {
      key: "ask",
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: 2,
      alignItems: "center"
    }, h(Text, {
      dimColor: true
    }, words.askClaude, h(Text, null, words.askExample)), h(Button, {
      key: "gallery",
      label: words.openGallery,
      plain: true,
      dimColor: true,
      ...hotkeyOf(look, "g"),
      onPress: actions.gallery
    }))
  ]);
}
const SWATCH_COLUMNS = 18;
function terminal(parts) {
  const words = pageWords();
  const { look, ui } = parts;
  if (look.surface !== "terminal")
    return h(ui.Text, {
      key: "terminal-elsewhere",
      dimColor: true
    }, words.terminalElsewhere);
  return group(parts, words.terminal, [
    toggle(parts, "rail", { hotkey: "r" }),
    toggle(parts, "shimmer", { hotkey: "s" })
  ]);
}
function customise(parts) {
  const { Box } = parts.ui;
  const words = pageWords();
  return h(Box, {
    key: "customise-body",
    flexDirection: "column",
    rowGap: 2
  }, chat(parts), group(parts, words.app, [toggle(parts, "app", { hotkey: "a", hasHint: true })]), weather(parts), colors(parts), terminal(parts));
}

const OFF = "off";
const HOTKEYS = 9;
const PX_PER_COLUMN = 9;
const LOOK_COLUMNS = Math.ceil(LOOK_PICTURE.width / PX_PER_COLUMN);
const BACKDROP_COLUMNS = Math.ceil(BACKDROP_PICTURE.width / PX_PER_COLUMN);
const GAP = 2;
const BACKDROPS = ["none", "sky", "world"];
const BACKDROP_KEYS = { none: "p", sky: "k", world: "d" };
const perRow = (width, columns) => Math.max(1, Math.floor((width + GAP) / (columns + GAP)));
const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
function choice({ look, ui }, c) {
  const { Box, Button, Text } = ui;
  const Svg = look.svg;
  const button = h(Button, {
    key: c.key,
    label: c.label,
    ...Svg === undefined ? { plain: true } : { variant: "secondary" },
    dimColor: !c.isOn,
    ...hotkeyOf(look, c.hotkey),
    onPress: c.onPress
  });
  if (Svg !== undefined) {
    return h(Box, {
      key: `tile-${c.key}`,
      flexDirection: "column",
      alignItems: "stretch"
    }, h(Svg, {
      source: c.picture.source,
      alt: c.picture.alt,
      width: c.picture.width,
      height: c.picture.height
    }), button);
  }
  return h(Box, {
    key: `tile-${c.key}`,
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, c.dots, button, c.isOn ? h(Text, null, pageWords().inUse) : null);
}
function grid(parts, tiles) {
  const { Box } = parts.ui;
  const fits = parts.look.svg === undefined ? 1 : perRow(parts.model.width, tiles.columns);
  const size = tiles.isWhole === true && fits < tiles.items.length ? 1 : fits;
  return h(Box, {
    flexDirection: "column",
    rowGap: parts.look.svg === undefined ? 0 : 1
  }, chunk(tiles.items, size).map((row, i) => h(Box, {
    key: `row-${tiles.columns}-${i}`,
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: GAP
  }, row)));
}
const dotsOf = (ui, palette) => palette === undefined ? h(ui.Text, {
  dimColor: true
}, "○○○") : h(ui.Box, {
  flexDirection: "row"
}, [palette.user, palette.ok, palette.err].map((hex, k) => h(ui.Text, {
  key: `dot-${k}`,
  color: hex
}, "●")));
function presets(parts) {
  const { look, model, actions } = parts;
  const { isLight } = model;
  const words = pageWords();
  const isUsed = (name) => look.prefs.skin === name;
  const tiles = model.looks.map((card, i) => choice(parts, {
    key: `skin-${card.name}`,
    label: card.name,
    isOn: isUsed(card.name),
    hotkey: i < HOTKEYS ? String(i + 1) : undefined,
    picture: { source: lookPicture({ palette: card.palette, ground: card.ground, isLinked: look.prefs.links, isPainted: look.prefs.app, isOn: isUsed(card.name), isLight }), alt: words.lookAlt(card.name), ...LOOK_PICTURE },
    dots: dotsOf(parts.ui, card.palette),
    onPress: () => actions.pick(card.name)
  }));
  const off = choice(parts, {
    key: "skin-off",
    label: say$1().off,
    isOn: isUsed(OFF),
    hotkey: "0",
    picture: { source: offPicture({ isOn: isUsed(OFF), isLight }), alt: words.lookAlt(say$1().off), ...LOOK_PICTURE },
    dots: dotsOf(parts.ui, undefined),
    onPress: () => actions.pick(OFF)
  });
  return grid(parts, { columns: LOOK_COLUMNS, items: [...tiles, off] });
}
function chosenBackdrop(prefs) {
  if (prefs.world)
    return "world";
  return prefs.sky ? "sky" : "none";
}
function backdrops(parts) {
  const { look, model, actions } = parts;
  const words = pageWords();
  const now = chosenBackdrop(look.prefs);
  const accent = model.looks.find((card) => card.name === look.prefs.skin)?.palette.user ?? look.skin.palette.user;
  const tiles = BACKDROPS.map((kind) => choice(parts, {
    key: `backdrop-${kind}`,
    label: words.backdrops[kind],
    isOn: now === kind,
    hotkey: BACKDROP_KEYS[kind],
    picture: { source: backdropPicture(kind, { isOn: now === kind, isLight: model.isLight, accent }), alt: words.backdropAlt[kind], ...BACKDROP_PICTURE },
    onPress: () => actions.backdrop(kind)
  }));
  return grid(parts, { columns: BACKDROP_COLUMNS, items: tiles, isWhole: true });
}
function foldRow({ ui, model, actions }) {
  const { Box, Button, Text } = ui;
  const words = pageWords();
  return h(Box, {
    key: "customise-row",
    flexDirection: "column",
    alignItems: "flex-start"
  }, h(Box, {
    flexDirection: "row",
    columnGap: 1,
    alignItems: "center"
  }, h(Button, {
    key: "customise",
    label: words.customise,
    plain: true,
    onPress: () => actions.fold(!model.isOpen)
  }), h(Text, {
    dimColor: true
  }, model.isOpen ? words.customiseOpen : words.customiseShut)), model.isOpen ? null : h(Text, {
    dimColor: true
  }, words.customiseWhat));
}
function settingsPane(parts) {
  const { ui, home, look, model } = parts;
  const { Box } = ui;
  const words = pageWords();
  const isTerminal = look.surface === "terminal";
  const looks = h(Box, {
    key: "presets",
    flexDirection: "column",
    rowGap: 1
  }, heading(ui, { title: words.presets, hint: words.presetsHint }), presets(parts));
  const backdrop = h(Box, {
    key: "backdrop",
    flexDirection: "column",
    rowGap: 1
  }, heading(ui, { title: words.backdrop, hint: isTerminal ? words.backdropHint : words.backdropNeeds }), backdrops(parts));
  return h(Box, {
    flexDirection: "column",
    rowGap: 1
  }, home === undefined ? null : HomeButton(ui, home, say$1().settingsTitle), isTerminal ? [looks, backdrop] : [backdrop, looks], isTerminal ? null : foldRow(parts), isTerminal || model.isOpen ? customise(parts) : null);
}

const BACKDROP_PREFS = { none: { sky: false, world: false }, sky: { sky: true, world: false }, world: { sky: false, world: true } };
function settingsActions({ prefs, custom, editing }, ports) {
  const state = { prefs, custom };
  return {
    gallery: ports.gallery,
    weather: ports.weather,
    placing: ports.placing,
    place: (city) => city === "" ? undefined : ports.place(city),
    fold: ports.fold,
    backdrop: (kind) => ports.commit({ ...state, prefs: { ...prefs, ...BACKDROP_PREFS[kind] } }),
    pick: (name) => ports.commit({ ...state, prefs: { ...prefs, skin: name } }),
    toggle: (word) => ports.commit({ ...state, prefs: { ...prefs, [TOGGLES[word]]: !prefs[TOGGLES[word]] } }),
    icons: () => ports.commit({ ...state, prefs: { ...prefs, icons: prefs.icons === "unicode" ? "ascii" : "unicode" } }),
    scene: () => ports.commit({ ...state, prefs: { ...prefs, scene: nextScene(prefs.scene) } }),
    sceneOff: () => ports.commit({ ...state, prefs: { ...prefs, scene: "off" } }),
    edit: ports.edit,
    paint: (hex) => {
      const made = withSlot(prefs.skin === "off" ? DEFAULT_PREFS.skin : prefs.skin, custom, { slot: editing, hex });
      if (typeof made === "string") {
        ports.toast(made);
        return;
      }
      return ports.commit({ prefs: { ...prefs, skin: made.name }, custom: { ...custom, [made.name]: made.skin } });
    },
    reset: () => {
      const made = custom[prefs.skin];
      if (made === undefined)
        return;
      const { [editing]: _dropped, ...palette } = made.palette;
      return ports.commit({ ...state, custom: { ...custom, [prefs.skin]: { ...made, palette } } });
    }
  };
}

const settingsMotion = paneMotion();
const galleryMotion = paneMotion();
const settingsTitle = () => say$1().settingsTitle;
async function galleryView({ view, e, back }) {
  const active = await view.active();
  if (active === null) {
    const { Text } = view.ui();
    return h(Text, null, say$1().galleryEmpty);
  }
  const look = movingLook(view.look(active), galleryMotion);
  return pinned(e, galleryPane(look, { columns: e.props.bodyColumns, back }));
}
async function settingsView(host, e) {
  const prefs = await host.prefs();
  const custom = await host.custom();
  const editing = await host.editing();
  const base = resolveSkin(prefs.skin, custom) ?? resolveSkin(DEFAULT_PREFS.skin, custom);
  const skin = base === undefined ? undefined : forTheme(base, await host.isLight());
  const ui = host.ui();
  if (skin === undefined || e.surface === "mobile" || !("Input" in ui)) {
    return h(ui.Text, null, say$1().settingsElsewhere);
  }
  const look = movingLook(lookOf$1({ ui, active: { prefs, custom, skin }, surface: e.surface }), settingsMotion);
  const isLight = await host.isLight();
  const looks = skinNames(custom).flatMap((name) => resolveSkin(name, custom) ?? []).map((one) => ({ name: one.name, palette: forTheme(one, isLight).palette, ground: groundOf(one, isLight) }));
  const changed = Object.keys(custom[prefs.skin]?.palette ?? {});
  const model = { looks, editing, isTyping: await host.isTyping(), width: e.props.bodyColumns, weather: await host.weather(), place: await host.place(), isPlacing: await host.isPlacing(), isOpen: await host.isCustomOpen(), isLight, changed };
  const home = await host.isHubOn() ? host.ports.home : undefined;
  return pinned(e, settingsPane({ look, ui, model, home, actions: settingsActions({ prefs, custom, editing }, host.ports) }));
}

const EDITS = new Set(["Edit", "MultiEdit", "Write"]);
const CLIP_HEAD = 8;
const CLIP_TAIL = 4;
async function resultCard(look, Svg, { props, columns, cwd }) {
  if (EDITS.has(props.tool) && !props.isErrored) {
    const diff = hunksOf(props.output);
    if (diff !== null && diffLines(diff.hunks).length <= MAX_LINES) {
      return diffCard(look, { Svg, input: diff, shownPath: shortenPath(diff.path, await cwd()), columns });
    }
  }
  if (props.tool === "Bash") {
    const shell = shellOutputOf(props.output);
    if (shell !== null && fitsCard(shell)) {
      return terminalCard(look, { Svg, output: shell, isErrored: props.isErrored, columns });
    }
  }
  return null;
}
function clippedOutput(props, isClipping) {
  const output = props.output;
  if (!isClipping || props.isErrored || props.tool !== "Bash" || typeof output?.stdout !== "string") {
    return;
  }
  const stdout = clipLines(output.stdout, CLIP_HEAD, CLIP_TAIL);
  return stdout === output.stdout ? undefined : { ...output, stdout };
}
const metaOf = (props, ms) => ({
  ...ms >= 0 && !props.isRunning ? { ms } : {},
  ...diffstat(props.output) ?? {}
});

async function toolUseView({ view, e, pass }) {
  const kind = kindOf(e.props.tool);
  const active = await view.active();
  if (kind === null || active === null) {
    return pass(e);
  }
  const ms = await view.duration();
  const cwd = await view.cwd();
  const target = summarize(e.props.tool, e.props.input, cwd);
  const look = { ...view.look(active), cwd };
  const beneath = await pass(e);
  const line = { call: e.props, kind, target, meta: metaOf(e.props, ms) };
  if (look.svg === undefined)
    return withBeneath(look, toolRow(look, line), beneath);
  const said = saidBeneath(beneath, leadOf(e.props));
  const row = toolRow(look, { ...line, linked: said.linked });
  return withBeneath(look, said.icon === undefined ? row : withIcon(row, said.icon), said.beneath, said.card);
}
function withIcon(row, icon) {
  let isSwapped = false;
  const swap = (node) => {
    const el = node;
    if (isSwapped || typeof el !== "object" || el === null)
      return node;
    if (el.type === "Svg") {
      isSwapped = true;
      return { ...el, props: { ...el.props, ...icon.props } };
    }
    return el.children === undefined ? node : { ...el, children: el.children.map(swap) };
  };
  return swap(row);
}
async function toolGroupView({ view, e, pass }) {
  const active = await view.active();
  if (active === null || e.props.isExpanded) {
    return pass(e);
  }
  const look = view.look(active);
  if (look.svg !== undefined) {
    return pass(e);
  }
  return withBeneath(look, groupRow(look, e.props.calls), await pass(e));
}
async function toolResultView({ view, e, pass }) {
  const active = await view.active();
  const look = active === null ? undefined : view.look(active, true);
  if (look?.svg !== undefined) {
    const card = await resultCard(look, look.svg, { props: e.props, columns: e.viewport?.columns ?? DEFAULT_COLUMNS, cwd: view.cwd });
    if (card !== null) {
      return withBeneath(look, pinned(e, card), await pass(e));
    }
  }
  const output = clippedOutput(e.props, active?.prefs.clipOutput === true);
  return output === undefined ? pass(e) : pass({ ...e, props: { ...e.props, output } });
}

const skinCommand = () => ({
  name: "skin",
  description: say$1().command,
  argumentHint: "[gallery | name | list | off | pin | unpin | share | rail | tables | links | shimmer | band | clip | app | sky | world | weather | place | icons | scene]",
  immediate: true
});
async function runSkinWord(host, word) {
  if (word === "") {
    await host.openSettings();
  } else if (word === "gallery") {
    await host.openGallery();
  } else if (isFolderWord(word)) {
    host.toast(await runFolderCommand(host, word));
  }
  return word === "" || word === "gallery" || isFolderWord(word);
}
async function runSkin(host, args) {
  if (await runSkinWord(host, args.trim().toLowerCase())) {
    return {};
  }
  const weather = weatherWord(args);
  if (weather === "usage")
    return { text: say$1().usage("weather") };
  if (weather !== undefined) {
    await answerWeather(host, weather);
    host.toast(say$1().weatherSet(weather));
    return {};
  }
  const place = placeWord(args);
  if (place === "usage")
    return { text: say$1().placeUsage };
  if (place !== undefined) {
    host.toast((await runPlace(host, place)).text);
    return {};
  }
  const current = await host.prefs();
  const custom = await host.custom();
  const outcome = runSkinCommand(args, current, skinNames(custom));
  if (outcome.prefs !== current) {
    await commit(host, { prefs: outcome.prefs, custom });
  }
  if (outcome.channel === "row") {
    return { text: rowReply(outcome.message, { args, isPinned: await host.isPinned(), columns: host.columns() }) };
  }
  host.toast(outcome.message);
  return {};
}

const messageOf = (error) => error instanceof Error ? error.message : String(error);
function sessionLoad() {
  let loadedFor;
  let isThemePending = false;
  async function retryTheme(host) {
    if (!isThemePending)
      return;
    isThemePending = false;
    await host.theme().catch((error) => {
      isThemePending = true;
      host.log(`skins: theme not read yet: ${messageOf(error)}`);
    });
  }
  async function loadFor(host, id) {
    loadedFor = id;
    try {
      await host.load();
    } catch (error) {
      if (loadedFor === id)
        loadedFor = undefined;
      host.log(`skins: not loaded yet: ${messageOf(error)}`);
      return;
    }
    isThemePending = true;
    await retryTheme(host);
  }
  return {
    start: async (host, known) => loadFor(host, known ?? await host.id()),
    turn: async (host) => {
      const id = await host.id();
      if (id !== undefined && id !== loadedFor)
        return loadFor(host, id);
      await retryTheme(host);
    }
  };
}
const DESIGN_WAIT_MS = 1000;
function waitAtMost(work, ms, after) {
  return new Promise((resolve) => {
    const cap = after(ms, resolve);
    work.then(() => {
      cap.cancel();
      resolve();
    });
  });
}

const PROBE_MS = 2000;
async function systemDark(host) {
  try {
    return macDark(await host.probe(["defaults", "read", "-g", "AppleInterfaceStyle"]));
  } catch {}
  try {
    return gnomeDark(await host.probe(["gsettings", "get", "org.gnome.desktop.interface", "color-scheme"]));
  } catch {
    return;
  }
}
async function refreshTheme(host) {
  const hints = await host.hints();
  const needsSystem = resolveLight(hints) !== resolveLight({ ...hints, systemDark: false });
  const isLight = resolveLight({ ...hints, systemDark: needsSystem ? await systemDark(host) : undefined });
  await host.setLight(isLight);
}

const KEPT_TURNS = 40;
const NO_STATS = { tools: 0, added: 0, removed: 0 };
const addCall = (stats, diff) => ({
  tools: stats.tools + 1,
  added: stats.added + (diff?.added ?? 0),
  removed: stats.removed + (diff?.removed ?? 0)
});
const withTurn = (turns, durationMs, stats) => Object.fromEntries([...Object.entries(turns), [String(durationMs), stats]].slice(-KEPT_TURNS));

const durationAtom$1 = atom({ plugin: "skins", key: "duration" }, -1);
const imagesAtom$1 = atom({ plugin: "skins", key: "images" }, false);
function onCalls(on, live) {
  on("session.append", async ($, e, next) => {
    const stored = await next(e);
    const hasImage = e.door === "prompt" && e.message.content.some((block) => block.type === "image");
    if (hasImage && stored.uuid !== undefined)
      await update($, memberOf(imagesAtom$1, { requestId: stored.uuid }), () => true);
    return stored;
  });
  on("tool.call", async ($, e, next) => {
    const startedAt = await $.clock.now();
    const ran = await next(e);
    const ms = await $.clock.now() - startedAt;
    await update($, memberOf(durationAtom$1, { requestId: e.tool_use_id }), () => ms);
    if (e.agentId === undefined && e.tool !== DESIGN && ran.deny === undefined)
      live.stats = addCall(live.stats, diffstat(ran.result));
    return ran;
  });
}

let current = "en";
const langOf = (value) => typeof value === "string" && /^tr/i.test(value.trim()) ? "tr" : "en";
function setLang(value) {
  current = langOf(value);
  return current;
}
const pick = (table) => table[current];

const paneOf$1 = (value) => {
  if (typeof value !== "object" || value === null)
    return null;
  const pane = value.pane;
  return typeof pane === "string" && pane !== "" ? pane : null;
};
function isOffStage(value, pane) {
  const staged = paneOf$1(value);
  return staged !== null && staged !== pane;
}
const shownOf = (pane, at) => ({ pane, at });

const EDITORS = ["Antigravity IDE", "Antigravity", "Cursor", "Visual Studio Code", "Zed", "TextEdit"];
const FILE_ONLY = new Set(["TextEdit"]);
const XCODE_NAME = /^xcode/i;
const XCODE_ID = "com.apple.dt.Xcode";
const BUNDLE = /\.(app|prefPane|saver|xcodeproj|xcworkspace|playground|xcassets|xcdatamodeld|docc)\/?$/i;
const PICTURE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|pdf|ico|icns|psd)$/i;
const MEDIA = /\.(mp4|mov|m4v|webm|mp3|m4a|wav|aiff?|flac|ogg)$/i;
const INSTALLER = /\.(pkg|mpkg|dmg)$/i;
const ARCHIVE = /\.(zip|gz|tgz|bz2|xz|7z|rar|tar)$/i;
const OWN_APP = /\.(woff2?|ttf|otf|docx?|xlsx?|pptx?|numbers|pages|key|sketch|fig|flp)$/i;
const PLIST_BUDDY = "/usr/libexec/PlistBuddy";
const PLIST_MS = 3000;
const APP_DIRS = ["/Applications", "/System/Applications"];
function openerKind(path) {
  if (PICTURE.test(path))
    return "picture";
  if (MEDIA.test(path))
    return "media";
  if (INSTALLER.test(path))
    return "installer";
  if (ARCHIVE.test(path))
    return "archive";
  return OWN_APP.test(path) ? "own" : "editor";
}
const isXcodeName = (name) => XCODE_NAME.test(name);
const isBundle = (path) => BUNDLE.test(path);
function editorOrder(chosen, isDir) {
  const order = [chosen, ...EDITORS].filter((app, i, all) => all.indexOf(app) === i && !isXcodeName(app));
  return isDir ? order.filter((app) => !FILE_ONLY.has(app)) : order;
}
const ableApps = new Map;
function opensFiles(io, app) {
  const known = ableApps.get(app);
  if (known)
    return known;
  const plist = `${app}/Contents/Info.plist`;
  const ask = (key) => io.run([PLIST_BUDDY, "-c", `Print :${key}`, plist], { timeoutMs: PLIST_MS }).catch(() => ({ exitCode: 1, stdout: "", stderr: "" }));
  const able = Promise.all([ask("CFBundleDocumentTypes"), ask("CFBundleIdentifier")]).then(([types, id]) => types.exitCode === 0 && (id.stdout ?? "").trim() !== XCODE_ID);
  ableApps.set(app, able);
  return able;
}
async function appPath(io, name) {
  const dirs = [...APP_DIRS, ...io.home ? [`${io.home}/Applications`] : []];
  for (const dir of dirs) {
    const path = `${dir}/${name}.app`;
    if (await io.stat(path).then(() => true, () => false))
      return path;
  }
  return null;
}
async function editorFor(io, order) {
  for (const name of order) {
    const path = await appPath(io, name);
    if (path !== null && await opensFiles(io, path))
      return name;
  }
  return null;
}
const reveal = (path) => ["open", "-R", "--", path];
async function macArgv(io, req) {
  const { path } = req;
  if (isBundle(path))
    return { argv: reveal(path) };
  const kind = req.isDir ? "editor" : openerKind(path);
  if (kind === "installer")
    return { refused: "installer" };
  if (kind === "archive")
    return { argv: reveal(path) };
  if (kind === "picture")
    return { argv: ["open", "-a", "Preview", "--", path] };
  if (kind === "media")
    return { argv: ["open", "-a", "QuickTime Player", "--", path] };
  if (kind === "own")
    return { argv: ["open", "--", path] };
  const app = await editorFor(io, editorOrder(req.chosen, req.isDir));
  return app === null ? { argv: reveal(path), isShownOnly: true } : { argv: ["open", "-a", app, "--", path] };
}

const DEFAULT_EDITOR = "Antigravity IDE";
const WEB = /^https?:\/\//i;
const OPEN_MS = 1e4;
const LINUX_LAUNCH = 'setsid -f -w "$@" </dev/null >/dev/null 2>&1 & p=$!; sleep 1; kill -0 "$p" 2>/dev/null && exit 0; wait "$p"';
const LINUX_OPEN = [
  "set -f",
  "f=$1",
  "if command -v gio >/dev/null; then",
  '  if [ -f "$f" ] && command -v file >/dev/null && encoding=$(file -b --mime-encoding -- "$f") && [ -n "$encoding" ] && [ "$encoding" != binary ]; then',
  `    case $(gio info -a standard::content-type -- "$f" | sed -n 's/.*standard::content-type: //p') in`,
  "      video/* | audio/*)",
  "        app=$(xdg-mime query default text/plain)",
  "        IFS=:",
  '        for dir in "${XDG_DATA_HOME:-$HOME/.local/share}" ${XDG_DATA_DIRS:-/usr/local/share:/usr/share}; do',
  '          [ -n "$app" ] && [ -f "$dir/applications/$app" ] && exec gio launch "$dir/applications/$app" "$f"',
  "        done",
  '        echo "No text/plain desktop application found for $f" >&2',
  "        exit 1",
  "        ;;",
  "    esac",
  "  fi",
  '  if (exec gio open "$f"); then exit 0; fi',
  "fi",
  'exec xdg-open "$f"'
].join(`
`);
const WIN_OPEN = "$ErrorActionPreference = 'Stop'; [Diagnostics.Process]::Start([Diagnostics.ProcessStartInfo]@{ FileName = $env:PANE_OPEN_TARGET; UseShellExecute = $true }) | Out-Null";
function openCommand(os, target) {
  if (os === "linux")
    return { argv: ["sh", "-c", LINUX_LAUNCH, "sh", "sh", "-c", LINUX_OPEN, "sh", target], init: { timeoutMs: OPEN_MS } };
  if (os === "darwin")
    return { argv: ["open", "--", target], init: { timeoutMs: OPEN_MS } };
  const env = { PANE_OPEN_TARGET: /^[a-z][a-z0-9+.-]*:\/\//i.test(target) ? target : target.replace(/\//g, "\\") };
  return { argv: ["powershell", "-NoProfile", "-NonInteractive", "-Command", WIN_OPEN], init: { timeoutMs: OPEN_MS, env } };
}
const RUNNERS = /^(terminal|iterm2?|script editor|automator)$/i;
function chosenEditor(setting) {
  const name = typeof setting === "string" ? setting.trim().replace(/\.app$/i, "") : "";
  return name === "" || isXcodeName(name) || RUNNERS.test(name) || /[/\0]/.test(name) ? DEFAULT_EDITOR : name;
}
const NOTES = {
  en: {
    shown: "No installed editor opens this file, so Finder shows it. Set MODZ_OPEN_WITH to the app you want.",
    refused: "Installers (.pkg, .dmg) are never opened from here. Open it from Finder if you trust it.",
    busy: "The editor did not answer in 3 seconds. The file may have opened; nothing else was tried."
  },
  tr: {
    shown: "Bu dosyayı açan bir düzenleyici yüklü değil, Finder gösteriyor. İstediğin uygulamayı MODZ_OPEN_WITH ile seç.",
    refused: "Kurulum dosyaları (.pkg, .dmg) buradan hiç açılmaz. Güveniyorsan Finder’dan kendin aç.",
    busy: "Düzenleyici 3 saniyede yanıt vermedi. Dosya açılmış olabilir; başka bir şey denenmedi."
  }
};
const noteOf = (why) => pick(NOTES)[why];
async function openArgv(io, req) {
  const { target } = req;
  if (WEB.test(target))
    return openCommand(io.os, target);
  if (!/^([A-Za-z]:)?[/\\]/.test(target))
    return { ok: false, why: "relative" };
  const stat = await io.stat(target).catch(() => null);
  if (stat === null)
    return { ok: false, why: "missing" };
  if (io.os !== "darwin")
    return openCommand(io.os, target);
  const plan = await macArgv(io, { path: target, chosen: chosenEditor(req.setting), isDir: stat.kind === "dir" });
  if ("refused" in plan)
    return { ok: false, why: "refused", note: noteOf("refused") };
  return { argv: plan.argv, init: { timeoutMs: OPEN_MS }, ..."isShownOnly" in plan ? { isShownOnly: true } : {} };
}
async function openPath(io, req) {
  const cmd = await openArgv(io, req);
  if ("ok" in cmd)
    return cmd;
  try {
    const run = await io.run(cmd.argv, cmd.init);
    if (run.exitCode === 0)
      return cmd.isShownOnly ? { ok: false, why: "shown", note: noteOf("shown") } : { ok: true };
    const detail = run.stderr.trim().split(`
`)[0] ?? "";
    return { ok: false, why: "failed", exitCode: run.exitCode, ...detail === "" ? {} : { detail } };
  } catch (error) {
    return { ok: false, why: "failed", detail: error instanceof Error ? error.message : String(error) };
  }
}

const RUN_MS = 5000;
async function osOf($) {
  if (await $.env.get("OS") === "Windows_NT")
    return "win32";
  const out = await $.process.run(["uname", "-s"], { timeoutMs: RUN_MS }).catch(() => null);
  return out?.stdout.trim() === "Darwin" ? "darwin" : "linux";
}
async function openFileOf($, path) {
  const home = await $.env.get("HOME") || await $.env.get("USERPROFILE");
  const io = { os: await osOf($), run: (argv, init) => $.process.run(argv, init), stat: (p) => $.fs.stat(p), ...home ? { home } : {} };
  const done = await openPath(io, { target: path, setting: await $.env.get("MODZ_OPEN_WITH") });
  if (!done.ok)
    $.ui.toast(done.why === "missing" ? say$1().fileGone(path) : done.note ?? say$1().fileNotOpened(path));
}

const resolved = new Set;
async function learnReal($, cwd) {
  const real = (await $.fs.stat(cwd, { resolve: true }).catch(() => null))?.realPath;
  if (real !== undefined)
    learnRealFolder(cwd, real);
}
const ENGINE_RULES = { plugin: "engine", key: "rules" };
const known = new Set;
async function learnKnown($) {
  const rules = (await $.state.get(ENGINE_RULES).catch(() => null))?.value;
  const dirs = Array.isArray(rules?.directories) ? rules.directories : [];
  for (const { path } of dirs) {
    if (typeof path !== "string" || known.has(path))
      continue;
    known.add(path);
    await learnAdded($, path);
  }
}
async function readSessionCwd($) {
  const cwd = await $.session.cwd().catch(() => "");
  await learnKnown($);
  if (cwd !== "" && !resolved.has(cwd)) {
    resolved.add(cwd);
    learnReal($, cwd);
  }
  return cwd;
}
async function learnAdded($, dir) {
  learnAddedFolder(dir);
  const real = (await $.fs.stat(dir, { resolve: true }).catch(() => null))?.realPath;
  if (real !== undefined && real !== dir)
    learnAddedFolder(real);
}
function learnAddedFolders(on) {
  on("classic.DirectoryAdded", async ($, e, next) => {
    const done = await next(e);
    await learnAdded($, e.directory);
    return done;
  });
}

const SETTINGS = "skins-settings";
const GALLERY = "skins-gallery";
const DESIGN_MATCH = /^mcp__skins__design$/;
const NEXT_TICK_MS = 1;
const NUDGE_MS = 15000;
const prefsAtom = atom({ plugin: "skins", key: "prefs" }, DEFAULT_PREFS);
const customAtom = atom({ plugin: "skins", key: "custom" }, {});
const startedAtom = atom({ plugin: "skins", key: "startedAt" }, 0);
const frameAtom = atom({ plugin: "skins", key: "frame" }, 0);
const turnsAtom = atom({ plugin: "skins", key: "turns" }, {});
const durationAtom = atom({ plugin: "skins", key: "duration" }, -1);
const editingAtom = atom({ plugin: "skins", key: "editing" }, "user");
const typingAtom = atom({ plugin: "skins", key: "typing" }, false);
const lightAtom = atom({ plugin: "skins", key: "isLight" }, false);
const imagesAtom = atom({ plugin: "skins", key: "images" }, false);
const usageAtom = atom({ plugin: "skins", key: "usage" }, { context: null, limits: [] });
const compactingAtom = atom({ plugin: "skins", key: "compacting" }, false);
const pinnedAtom = atom({ plugin: "skins", key: "pinned" }, false);
const hubAtom = atom({ plugin: "skins", key: "hub" }, EMPTY_HUB);
const customOpenAtom = atom({ plugin: "skins", key: "customOpen" }, false);
const weatherAtom = atom({ plugin: "skins", key: "weather" }, "unasked");
const placeAtom = atom({ plugin: "skins", key: "place" }, null);
const placingAtom = atom({ plugin: "skins", key: "placing" }, false);
function storeOf($) {
  return {
    storeGet: (key) => $.store.get(key),
    storeSet: (key, value) => $.store.set(key, value),
    cwd: () => readSessionCwd($),
    now: () => $.clock.now(),
    prefs: () => read$1($, prefsAtom),
    setPrefs: async (prefs) => {
      const { band } = await read$1($, prefsAtom);
      await update($, prefsAtom, () => prefs);
      if (prefs.band && !band)
        await refreshUsage($);
    },
    custom: () => read$1($, customAtom),
    setCustom: (custom) => update($, customAtom, () => custom),
    isPinned: () => read$1($, pinnedAtom),
    setPinned: (isPinned) => update($, pinnedAtom, () => isPinned),
    isLight: () => read$1($, lightAtom),
    hub: () => read$1($, hubAtom),
    setHub: (card) => update($, hubAtom, () => card),
    weather: () => read$1($, weatherAtom),
    setWeather: (answer) => update($, weatherAtom, () => answer),
    place: () => read$1($, placeAtom),
    setPlace: (place) => update($, placeAtom, () => place),
    lookUp: async (url) => (await $.http.fetch(url)).text
  };
}
function themeOf($) {
  return {
    hints: async () => {
      const rows = await $.config.list();
      return { override: await $.env.get("SKINS_THEME"), theme: rows.find((row) => row.key === "theme")?.value, colorfgbg: await $.env.get("COLORFGBG") };
    },
    probe: (argv) => $.process.run(argv, { timeoutMs: PROBE_MS }),
    setLight: (isLight) => update($, lightAtom, () => isLight)
  };
}
async function refreshUsage($) {
  if (!(await read$1($, prefsAtom)).band)
    return;
  const snap = usageSnap(await $.session.usage({ breakdown: "summary" }));
  if (JSON.stringify(await read$1($, usageAtom)) !== JSON.stringify(snap))
    await update($, usageAtom, () => snap);
}
async function tickSpinner($, live) {
  const surfaces = live.isWorking ? await $.session.surfaces().catch(() => ["terminal"]) : [];
  const isTicking = live.isWorking && surfaces.includes("terminal");
  if (isTicking === (live.ticker !== undefined))
    return;
  live.ticker?.cancel();
  live.ticker = isTicking ? $.clock.every(FRAME_MS, () => void update($, frameAtom, (frame) => frame + 1)) : undefined;
}
async function openSettings($, isAsked) {
  const opened = await opening(settingsMotion, () => $.ui.open({ id: SETTINGS, title: settingsTitle(), closeOnEscape: true, ...{ focus: true }  }));
  await $.ui.close({ id: GALLERY });
  if (opened.isPlaced)
    await reportShown($);
}
async function reportShown($) {
  try {
    if ((await $.state.get({ plugin: "modz", key: "isOn" })).value !== true)
      return;
    await $.state.set({ plugin: "skins", key: "shown" }, shownOf(HUB_PANE, await $.clock.now()));
  } catch {
    $.ui.log("skins: could not tell the hub the settings are shown", { to: "debug" });
  }
}
async function openGallery($) {
  await opening(galleryMotion, () => $.ui.open({ id: GALLERY, title: say$1().galleryTitle, focus: true, closeOnEscape: true }));
  await $.ui.close({ id: SETTINGS });
}
function compact($) {
  update($, compactingAtom, () => true);
  $.clock.after(NEXT_TICK_MS, () => $.command.run({ command: "compact" }).catch((error) => $.ui.toast(say$1().compactFailed(error instanceof Error ? error.message : String(error)))).finally(() => update($, compactingAtom, () => false)));
}
function viewOf($, e, live) {
  const copy = (text) => void $.ui.copy({ text, surface: e.surface }).then((result) => $.ui.toast(result.isCopied ? say$1().copied : say$1().notCopied));
  return {
    active: () => cachedActive(() => activeSkin(storeOf($))),
    ui: () => $.ui.resolve(e),
    look: (active, isCopying = false) => lookOf$1({ ui: $.ui.resolve(e), active, surface: e.surface, open: (path) => void openFileOf($, path), ...isCopying ? { copy } : {} }),
    cwd: () => readSessionCwd($),
    now: () => $.clock.now(),
    duration: () => read$1($, memberOf(durationAtom, e)),
    hasImages: () => read$1($, memberOf(imagesAtom, e)),
    frame: () => read$1($, frameAtom),
    startedAt: () => read$1($, startedAtom),
    turns: () => read$1($, turnsAtom),
    usage: () => read$1($, usageAtom),
    isCompacting: () => read$1($, compactingAtom),
    compact: () => compact($),
    drewAt: (columns) => {
      live.lastColumns = columns;
    }
  };
}
function goHome($) {
  $.clock.now().then((at) => $.state.set({ plugin: "skins", key: "home" }, { at })).catch(() => $.ui.log("skins: could not go back to the hub", { to: "debug" }));
}
async function typed($, isTyping, isPlacing = false) {
  if (await read$1($, typingAtom) !== isTyping)
    await update($, typingAtom, () => isTyping);
  if (await read$1($, placingAtom) !== isPlacing)
    await update($, placingAtom, () => isPlacing);
}
function paneOf($, e) {
  return {
    ...storeOf($),
    ui: () => $.ui.resolve(e),
    editing: () => read$1($, editingAtom),
    isTyping: () => read$1($, typingAtom),
    isPlacing: () => read$1($, placingAtom),
    isCustomOpen: () => read$1($, customOpenAtom),
    isHubOn: async () => (await $.state.get({ plugin: "modz", key: "isOn" })).value === true,
    ports: {
      home: () => goHome($),
      commit: (state) => commit(storeOf($), state).then(() => afterPress($)).then(() => typed($, false)),
      edit: (slot) => void update($, editingAtom, () => slot).then(() => typed($, true)),
      fold: (isOpen) => void update($, customOpenAtom, () => isOpen).then(() => typed($, false)),
      toast: (text) => $.ui.toast(text),
      gallery: () => void openGallery($),
      placing: (isOpen) => void typed($, false, isOpen),
      place: async (city) => {
        const { isDone, text } = await runPlace(storeOf($), city);
        $.ui.toast(text);
        if (isDone)
          await typed($, false);
      },
      weather: (isOn) => void answerWeather(storeOf($), isOn).catch((error) => $.ui.log(`skins: weather answer not kept: ${String(error)}`, { to: "debug" }))
    }
  };
}
const sessionOf = ($) => ({
  id: () => $.session.id().catch(() => {
    return;
  }),
  load: () => load(storeOf($)),
  theme: () => refreshTheme(themeOf($)).then(() => syncHub(storeOf($))),
  log: (text) => $.ui.log(text, { to: "debug" })
});
async function nudgeWeather($) {
  const surfaces = await $.session.surfaces().catch(() => []);
  if (!isNudgeDue(await read$1($, weatherAtom), { isNudged: await $.store.get(NUDGED_KEY) === true, surfaces }))
    return;
  await $.store.set(NUDGED_KEY, true);
  $.ui.toast(say$1().weatherNudge, { timeoutMs: NUDGE_MS });
}
function onSession(on, live, loaded) {
  on("session.start", async ($, e, next) => {
    setLang(setLang$1(await $.env.get("MODZ_LANG").catch(() => {
      return;
    })));
    await $.command.register(skinCommand());
    const design = $.tool.register(DESIGN_TOOL);
    await waitAtMost(design.catch((error) => $.ui.log(`skins: design tool: ${String(error)}`, { to: "debug" })), DESIGN_WAIT_MS, (ms, fn) => $.clock.after(ms, fn));
    await loaded.start(sessionOf($));
    await repaint($);
    await refreshUsage($);
    await nudgeWeather($);
    return next(e);
  });
  on("session.attach", async ($, e, next) => {
    const done = await next(e);
    await tickSpinner($, live);
    return done;
  }).catch(($, e, next) => next(e));
  on("classic.SessionStart", { source: ["clear", "resume", "fork"] }, async ($, e, next) => {
    await loaded.start(sessionOf($), typeof e.session_id === "string" && e.session_id !== "" ? e.session_id : undefined);
    await repaint($);
    return next(e);
  });
}
function onTurnStart(on, live, loaded) {
  on("turn.start", async ($, e, next) => {
    await loaded.turn(sessionOf($));
    await repaint($);
    live.stats = NO_STATS;
    live.isWorking = true;
    await tickSpinner($, live);
    const now = await $.clock.now();
    await update($, startedAtom, () => now);
    return next(e);
  });
  on("config.set", async ($, e, next) => {
    const result = await next(e);
    if (e.key === "theme")
      await sessionOf($).theme();
    return result;
  });
}
function onTurnEnd(on, live) {
  on("session.measure", async ($, e, next) => {
    await refreshUsage($);
    return next(e);
  });
  on("turn.complete", async ($, e, next) => {
    if (e.agentId === undefined) {
      await refreshUsage($);
      live.isWorking = false;
      await tickSpinner($, live);
      const finished = live.stats;
      await update($, turnsAtom, (turns) => withTurn(turns, e.durationMs, finished));
    }
    return next(e);
  });
  onCalls(on, live);
}
function onCommands(on, live) {
  on("tool.call", { tool: DESIGN_MATCH }, async ($, e) => {
    const outcome = runDesign(e, { prefs: await read$1($, prefsAtom), custom: await read$1($, customAtom) });
    if (outcome.isError)
      return { deny: outcome.text };
    await commit(storeOf($), outcome.state);
    return { result: outcome.text };
  });
  on("state.set", { plugin: "modz", key: "open" }, async ($, e, next) => {
    const done = await next(e);
    if (isOwnOpen(e.value))
      await openSettings($);
    return done;
  }).catch(($, e, next) => next(e));
  on("state.set", { plugin: "modz", key: "stage" }, async ($, e, next) => {
    const done = await next(e);
    if (isOffStage(e.value, HUB_PANE))
      for (const id of [SETTINGS, GALLERY])
        await $.ui.close({ id });
    return done;
  }).catch(($, e, next) => next(e));
  on("command.run", { command: "skin" }, ($, e) => runSkin({ ...storeOf($), openSettings: () => openSettings($), openGallery: () => openGallery($), toast: (text) => $.ui.toast(text), columns: () => live.lastColumns }, e.args));
}
function onRenders(on, live) {
  on("ui.render", { component: "Pane", requestId: SETTINGS }, ($, e, next) => guarded(next.signal, () => settingsView(paneOf($, e), e), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "Pane", requestId: GALLERY }, ($, e, next) => guarded(next.signal, () => galleryView({ view: viewOf($, e, live), e, back: () => void openSettings($) }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "ToolUse" }, ($, e, next) => guarded(next.signal, () => toolUseView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "ToolGroup" }, ($, e, next) => guarded(next.signal, () => toolGroupView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "ToolResult" }, ($, e, next) => guarded(next.signal, () => toolResultView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "UserMessage" }, ($, e, next) => guarded(next.signal, () => userMessageView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "AssistantMessage" }, ($, e, next) => guarded(next.signal, () => replyView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "Spinner" }, ($, e, next) => guarded(next.signal, () => spinnerView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "TurnDuration" }, ($, e, next) => guarded(next.signal, () => turnDurationView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "AbovePrompt" }, ($, e, next) => guarded(next.signal, () => abovePromptView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
  on("ui.render", { component: "AskUserQuestion" }, ($, e, next) => guarded(next.signal, () => askView({ view: viewOf($, e, live), e, pass: next }), () => emptyOf($, e))).catch(passOn);
}
const register = (on) => {
  learnAddedFolders(on);
  const live = { stats: NO_STATS, isWorking: false };
  const loaded = sessionLoad();
  onSession(on, live, loaded);
  onTurnStart(on, live, loaded);
  onTurnEnd(on, live);
  onCommands(on, live);
  onRenders(on, live);
  onAppLook(on);
  onActiveCache(on);
};

export { register };
