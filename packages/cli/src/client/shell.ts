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
:host { all: initial; --sans: "Geist Variable", "Geist", "Inter Variable", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; --mono: "Geist Mono Variable", "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; --land: cubic-bezier(0.16, 1, 0.3, 1); }
* { box-sizing: border-box; }
.panel {
  position: fixed; z-index: 2147483646;
  font: 13px/1.45 var(--sans);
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
.launcher {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483646;
  display: flex; align-items: center; gap: 0.55rem; height: 40px; padding: 0 0.95rem 0 0.7rem;
  font: 500 13px/1 var(--sans); letter-spacing: 0.01em; color: #f5f5f5;
  background: linear-gradient(180deg, #232323, #0d0d0d); border: 0; border-radius: 999px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.09), 0 0 0 1px rgb(255 255 255 / 0.07), 0 10px 28px rgb(0 0 0 / 0.35), 0 2px 6px rgb(0 0 0 / 0.25);
  transition: transform 220ms var(--land), box-shadow 220ms var(--land);
}
.launcher:hover { background: linear-gradient(180deg, #2a2a2a, #111); transform: translateY(-1px); }
.launcher:active { transform: translateY(0) scale(0.98); }
.launcher .mark { width: 18px; height: 18px; display: block; transition: transform 400ms var(--land); }
.launcher:hover .mark { transform: scale(1.12); }
.mark svg, .badge svg { width: 100%; height: 100%; display: block; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #6b6b6b; }
.launcher.on .dot { background: #4ade80; animation: live 2.4s ease-out infinite; }
.launcher.busy .dot { background: #f5f5f5; animation: pulse 800ms ease-in-out infinite alternate; }
@keyframes live { 0% { box-shadow: 0 0 0 0 rgb(74 222 128 / 0.55); } 70%, 100% { box-shadow: 0 0 0 7px rgb(74 222 128 / 0); } }
@keyframes pulse { from { opacity: 0.3; } to { opacity: 1; } }
.island {
  right: 16px; bottom: 66px; width: min(23rem, calc(100vw - 32px)); max-height: calc(100vh - 90px);
  display: flex; flex-direction: column; padding: 0; overflow: hidden; border-radius: 16px;
  background: #121212; border-color: rgb(255 255 255 / 0.08);
  box-shadow: 0 24px 60px rgb(0 0 0 / 0.45), 0 2px 8px rgb(0 0 0 / 0.3);
  transform-origin: bottom right; animation: rise 260ms var(--land);
}
@keyframes toast { from { opacity: 0; transform: translate(-50%, 8px); } }
@keyframes rise { from { opacity: 0; transform: translateY(8px) scale(0.96); } }
.head { display: flex; align-items: center; gap: 0.7rem; padding: 0.85rem 0.9rem; border-bottom: 1px solid rgb(255 255 255 / 0.06); }
.badge { width: 32px; height: 32px; padding: 7px; flex: none; border-radius: 9px; color: #0c0c0c; background: #f5f5f5; box-shadow: inset 0 -1px 0 rgb(0 0 0 / 0.15); }
.titles { display: flex; flex-direction: column; gap: 0.2rem; flex: 1; min-width: 0; }
.brand { font-weight: 600; font-size: 14px; letter-spacing: -0.01em; }
.sub { font: 11px/1.2 var(--mono); color: #8a8a8a; }
input[role=switch] { appearance: none; flex: none; width: 34px; height: 20px; border-radius: 999px; background: #333; position: relative; cursor: pointer; margin: 0; transition: background 200ms var(--land); }
input[role=switch]::after { content: ""; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #f5f5f5; transition: transform 260ms var(--land); box-shadow: 0 1px 2px rgb(0 0 0 / 0.4); }
input[role=switch]:checked { background: #4ade80; }
input[role=switch]:checked::after { transform: translateX(14px); background: #0c0c0c; }
.picker { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.8rem 0.6rem 0.4rem; min-height: 0; }
.heading { margin: 0 0.3rem; font-size: 12px; color: #8a8a8a; }
.picker input { font: inherit; color: inherit; background: rgb(255 255 255 / 0.05); border: 1px solid rgb(255 255 255 / 0.08); border-radius: 10px; padding: 0.55rem 0.7rem; outline: none; transition: border-color 160ms, background 160ms; }
.picker input:focus { border-color: rgb(255 255 255 / 0.25); background: rgb(255 255 255 / 0.07); }
.picker input::-webkit-search-cancel-button { display: none; }
.options { max-height: 18rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1px; scrollbar-width: thin; }
.group { margin: 0.55rem 0.4rem 0.2rem; font: 10px/1 var(--mono); color: #6b6b6b; letter-spacing: 0.04em; }
.option { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 0.1rem 0.75rem; text-align: left; border: 0; border-radius: 10px; padding: 0.5rem 0.6rem; transition: background 140ms; }
.option:hover, .option:focus-visible { background: rgb(255 255 255 / 0.06); outline: none; }
.option .name { font-weight: 500; }
.option .desc { grid-column: 1; color: #8a8a8a; font-size: 12px; }
.option .plus { grid-column: 2; grid-row: 1 / span 2; align-self: center; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; font-size: 16px; color: #0c0c0c; background: #f5f5f5; opacity: 0; transform: scale(0.8); transition: opacity 160ms, transform 220ms var(--land); }
.option:hover .plus, .option:focus-visible .plus { opacity: 1; transform: scale(1); }
.option.busy .plus { opacity: 1; transform: scale(1); background: transparent; border: 2px solid #f5f5f5; border-top-color: transparent; color: transparent; animation: spin 700ms linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.option:disabled { cursor: default; }
.empty { margin: 0; padding: 0.75rem 0.4rem; color: #6b6b6b; font-size: 12px; }
.foot { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem 0.9rem; border-top: 1px solid rgb(255 255 255 / 0.06); font-size: 11px; color: #8a8a8a; }
.shortcut { display: inline-flex; align-items: center; gap: 0.3rem; }
kbd { font: 10px/1.5 var(--mono); color: #bdbdbd; background: rgb(255 255 255 / 0.06); border: 1px solid rgb(255 255 255 / 0.08); border-radius: 5px; padding: 0 0.3rem; }
.foot .undo { margin-left: auto; padding: 0.25rem 0.65rem; border-radius: 999px; border-color: rgb(255 255 255 / 0.12); font-size: 12px; color: #ededed; }
.foot .undo:disabled { opacity: 0.35; cursor: default; background: none; }
.bar.section .plus { color: #ededed; }
.toast { left: 50%; bottom: 1.25rem; transform: translateX(-50%); padding: 0.55rem 0.85rem; border-radius: 999px; animation: toast 260ms var(--land); max-width: min(32rem, calc(100vw - 2rem)); white-space: pre-wrap; }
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
