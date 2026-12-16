import { api, type Items, type Offered } from "./api.ts"
import { h } from "./dom.ts"
import { logo } from "./logo.ts"
import { editing, layer, setEditing } from "./shell.ts"
import type { Store } from "./store.ts"
import { toast } from "./toast.ts"

const stored = (key: string) => {
  try {
    return localStorage.getItem(key) ?? undefined
  } catch {
    return undefined
  }
}

const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

// Editing is on unless it was switched off in this browser
export const remembered = () => stored("boring-portfolio:editing") !== "off"

// The Item this tab asked for, remembered across the reloads adding it causes
const pendingKey = "boring-portfolio:adding"

const pending = {
  get: () => {
    try {
      return sessionStorage.getItem(pendingKey) ?? undefined
    } catch {
      return undefined
    }
  },
  set: (name: string | undefined) => {
    try {
      if (name === undefined) sessionStorage.removeItem(pendingKey)
      else sessionStorage.setItem(pendingKey, name)
    } catch {}
  },
}

const title = (name: string) => `${name[0]?.toUpperCase()}${name.slice(1).replaceAll("-", " ")}`

// The order and names the picker groups Items under
const groups: ReadonlyArray<readonly [Offered["kind"], string]> = [
  ["Section", "Sections"],
  ["Widget", "Widgets"],
  ["Source", "Sources"],
  ["Artefact", "Artefacts"],
  ["Analytics", "Analytics"],
  ["Host", "Hosting"],
]

const typing = () => {
  const active = document.activeElement
  return active instanceof HTMLElement && (active.isContentEditable || active.matches("input, textarea, select") || active === layer.host)
}

const mark = (className: string) => {
  const el = h("span", { class: className })
  el.innerHTML = logo
  return el
}

// adding marks an Item as on its way; added runs once its files are in and the page shows them
const picker = (items: ReadonlyArray<Offered>, adding: (name: string) => void, added: (names: ReadonlyArray<string>) => Promise<void>) => {
  let offered = items
  const search = h("input", { type: "search", placeholder: "Search Sections, feeds, analytics…", spellcheck: "false", "aria-label": "Search Items to add" })
  const options = h("div", { class: "options", role: "listbox" })
  const add = async (item: Offered, row: HTMLButtonElement) => {
    options.querySelectorAll("button").forEach((b) => (b.disabled = true))
    row.classList.add("busy")
    adding(item.name)
    const result = await api.addItem(item.name)
    if (result.ok) {
      offered = offered.filter((other) => !result.body.added.includes(other.name))
      render()
      return added(result.body.added)
    }
    pending.set(undefined)
    options.querySelectorAll("button").forEach((b) => (b.disabled = false))
    row.classList.remove("busy")
    toast(result.error)
  }
  const option = (item: Offered) => {
    const row: HTMLButtonElement = h(
      "button",
      { type: "button", class: "option", role: "option", onclick: () => add(item, row) },
      h("span", { class: "name" }, title(item.name)),
      h("span", { class: "desc" }, item.description),
      h("span", { class: "plus", "aria-hidden": "true" }, "+"),
    )
    return row
  }
  const render = () => {
    const query = search.value.trim().toLowerCase()
    const matches = offered.filter((item) => `${item.name} ${item.description} ${item.kind}`.toLowerCase().includes(query))
    options.replaceChildren(
      ...groups.flatMap(([kind, label]) => {
        const found = matches.filter((item) => item.kind === kind)
        return found.length === 0 ? [] : [h("p", { class: "group" }, label), ...found.map(option)]
      }),
      ...(matches.length === 0 ? [h("p", { class: "empty" }, "Nothing matches")] : []),
    )
  }
  search.addEventListener("input", render)
  search.addEventListener("keydown", (event) => event.key === "Enter" && options.querySelector<HTMLButtonElement>(".option")?.click())
  render()
  return { el: h("div", { class: "picker" }, h("p", { class: "heading" }, "Add to your Portfolio"), search, options), focus: () => search.focus() }
}

// After a reload mid-add, waits for the Item to land, then reloads so it is on the page
const watch = async (name: string) => {
  const items = await api.items()
  if (items.ok && items.body.adding === name) return setTimeout(() => watch(name), 700)
  location.reload()
}

// Says how adding went once the page has the result
const settle = (items: Items) => {
  const name = pending.get()
  if (name === undefined || items.adding === name) return
  pending.set(undefined)
  if (items.failed?.name === name) return toast(`Could not add ${title(name)}: ${items.failed.error}`)
  toast(`Added ${title(name)}`, "info")
}

const shortcut = (keys: string, what: string) => h("span", { class: "shortcut" }, h("kbd", {}, keys), what)

// The corner launcher: switches editing on and off, undoes and adds Items from the Registry
// shown updates the page in place after a change, such as an Item's files arriving
export const island = (state: Store, items: Items, onToggle: (on: boolean) => void, shown: () => Promise<void>) => {
  const mod = /Mac|iP/.test(navigator.platform) ? "⌘" : "Ctrl+"
  const toggle = h("input", { type: "checkbox", role: "switch", checked: editing(), "aria-label": "Edit on the page" })
  const undo = h("button", { type: "button", class: "undo", disabled: !state.canUndo() }, "Undo")
  const list = items.offered.length > 0 ? picker(items.offered, (name) => progress(name), (names) => arrived(names)) : undefined
  const panel = h(
    "div",
    { class: "panel island", hidden: true },
    h(
      "div",
      { class: "head" },
      mark("badge"),
      h("span", { class: "titles" }, h("span", { class: "brand" }, "boring portfolio"), h("span", { class: "sub" }, "Editor · only while dev runs")),
      toggle,
    ),
    list?.el,
    h("div", { class: "foot" }, shortcut(`${mod}B`, "Bold"), shortcut(`${mod}K`, "Link"), shortcut(`${mod}Z`, "Undo"), undo),
  )
  const label = h("span", { class: "label" })
  const dot = h("span", { class: "dot" })
  const launcher = h("button", { type: "button", class: "launcher", "aria-expanded": "false", "aria-label": "Open the Editor" }, mark("mark"), label, dot)

  const show = (on: boolean) => {
    label.textContent = on ? "Editing" : "Viewing"
    launcher.classList.toggle("on", on)
  }
  const open = (on: boolean) => {
    panel.hidden = !on
    launcher.setAttribute("aria-expanded", String(on))
    if (!on) return
    list?.focus()
    store("boring-portfolio:opened", "yes")
    layer.querySelector(".toast")?.remove()
  }
  const progress = (name: string) => {
    pending.set(name)
    label.textContent = `Adding ${title(name)}…`
    launcher.classList.add("busy")
  }
  const arrived = async (names: ReadonlyArray<string>) => {
    pending.set(undefined)
    await shown()
    launcher.classList.remove("busy")
    show(editing())
    toast(`Added ${names.map(title).join(", ")}`, "info")
  }
  const runUndo = async () => {
    const error = await state.undo()
    if (error) toast(error, "info")
    undo.disabled = !state.canUndo()
  }

  toggle.addEventListener("change", () => {
    setEditing(toggle.checked)
    store("boring-portfolio:editing", toggle.checked ? "on" : "off")
    show(toggle.checked)
    onToggle(toggle.checked)
  })
  undo.addEventListener("click", runUndo)
  launcher.addEventListener("click", () => open(panel.hidden))
  addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && !panel.hidden) open(false)
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z" && editing() && !typing()) {
      event.preventDefault()
      runUndo()
    }
  })
  addEventListener("pointerdown", (event) => !panel.hidden && !event.composedPath().some((el) => el === panel || el === launcher) && open(false))
  show(editing())
  layer.append(panel, launcher)
  settle(items)
  if (items.adding) {
    progress(items.adding)
    watch(items.adding)
  }
  // Once per browser, point at where adding things lives
  if (stored("boring-portfolio:opened") === undefined && list) toast("Click any text to edit it. Open the Editor in the corner to add Sections.", "info")
  return {
    // Opens straight to the picker, e.g. from a Section's "+"
    add: () => open(true),
    refreshed: () => (undo.disabled = !state.canUndo()),
  }
}
