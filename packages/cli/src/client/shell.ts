import { h } from "./dom.ts"

// Styles for the Site's own elements while they are editable; currentColor keeps them readable on any theme
const page = `
html[data-bp-editing] [data-bp-field] { cursor: text; border-radius: 2px; outline: 1px dashed transparent; outline-offset: 3px; transition: outline-color 120ms; }
html[data-bp-editing] [data-bp-field]:hover { outline-color: color-mix(in srgb, currentColor 40%, transparent); }
html[data-bp-editing] [data-bp-field][contenteditable] { outline: 1px solid color-mix(in srgb, currentColor 70%, transparent); }
html[data-bp-editing] [data-bp-field]:empty { display: inline-block; min-width: 1ch; }
html[data-bp-editing] [data-bp-field]:empty::before { content: attr(data-bp-placeholder); opacity: 0.35; }
html:not([data-bp-editing]) [data-bp-field]:empty { display: none; }
`

const chrome = `
:host { all: initial; }
* { box-sizing: border-box; }
.panel {
  position: fixed; z-index: 2147483646;
  font: 13px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #ededed; background: #141414; border: 1px solid #2b2b2b; border-radius: 10px;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.35), 0 1px 2px rgb(0 0 0 / 0.2);
}
.panel[hidden] { display: none; }
button {
  font: inherit; color: inherit; background: transparent; border: 1px solid #2b2b2b; border-radius: 6px;
  padding: 0.3rem 0.65rem; cursor: pointer;
}
button:hover { background: #222; }
.chip { display: flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.25rem 0.2rem 0.55rem; border-radius: 8px; max-width: calc(100vw - 1rem); }
.chip .value { outline: none; min-width: 4ch; font: 12px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: nowrap; }
.chip .value:empty::before { content: attr(data-placeholder); color: #6b6b6b; }
.chip button { padding: 0.1rem 0.45rem; font-size: 12px; border-color: transparent; color: #a1a1a1; }
.key { color: #8a8a8a; font-size: 11px; }
.bar { display: flex; align-items: center; gap: 0.1rem; padding: 0.15rem; border-radius: 8px; max-width: calc(100vw - 8px); overflow-x: auto; }
.bar button { border-color: transparent; color: #8a8a8a; padding: 0.05rem 0.45rem; }
.bar .handle { cursor: grab; touch-action: none; }
.bar .handle:active { cursor: grabbing; }
.bar .remove:hover { color: #f87171; }
.bar.section .key { padding-right: 0.5rem; font-size: 12px; }
.field { display: inline-flex; align-items: baseline; gap: 0.35rem; padding: 0.1rem 0.45rem; border-left: 1px solid #2b2b2b; }
.field .value { outline: none; min-width: 3ch; max-width: 18rem; overflow: hidden; font: 12px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: nowrap; color: #d4d4d4; }
.field .value:focus { color: #fff; }
.field .value:empty::before { content: attr(data-placeholder); color: #5c5c5c; }
.bar .choice { font: 12px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; color: #d4d4d4; border-color: #2b2b2b; padding: 0 0.4rem; }
.add { padding: 0.15rem 0.65rem; font-size: 12px; color: #a1a1a1; border-radius: 999px; }
.add:hover { color: #ededed; background: #1c1c1c; }
.line { position: fixed; z-index: 2147483647; background: #ededed; border-radius: 1px; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.4); pointer-events: none; }
.toast { left: 50%; bottom: 1rem; transform: translateX(-50%); padding: 0.5rem 0.75rem; max-width: min(32rem, calc(100vw - 2rem)); white-space: pre-wrap; }
.toast.error { border-color: #7f1d1d; }
`

export const host = document.createElement("boring-portfolio-editor")
export const layer = host.attachShadow({ mode: "open" })

export const mount = () => {
  layer.append(h("style", {}, chrome))
  document.head.append(h("style", { "data-bp": "" }, page))
  document.body.append(host)
}

export const setEditing = (on: boolean) => document.documentElement.toggleAttribute("data-bp-editing", on)

export const editing = () => document.documentElement.hasAttribute("data-bp-editing")
