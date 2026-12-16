import { api, type Offered, type Sections } from "./api.ts"
import { h } from "./dom.ts"
import { editing, layer, setEditing } from "./shell.ts"
import type { Store } from "./store.ts"
import { toast } from "./toast.ts"

const key = "boring-portfolio:editing"

// Editing is on unless it was switched off in this browser
export const remembered = () => {
  try {
    return localStorage.getItem(key) !== "off"
  } catch {
    return true
  }
}

const remember = (on: boolean) => {
  try {
    localStorage.setItem(key, on ? "on" : "off")
  } catch {}
}

// The Section this tab asked for, remembered across the reloads adding it causes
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

const typing = () => {
  const active = document.activeElement
  return active instanceof HTMLElement && (active.isContentEditable || active.matches("input, textarea, select") || active === layer.host)
}

const sectionPicker = (sections: ReadonlyArray<Offered>, adding: (name: string) => void) => {
  const search = h("input", { type: "search", placeholder: "Add a Section…", spellcheck: "false", "aria-label": "Search Sections" })
  const options = h("div", { class: "options", role: "listbox" })
  const add = async (section: Offered, desc: HTMLElement) => {
    options.querySelectorAll("button").forEach((b) => (b.disabled = true))
    desc.textContent = "Adding…"
    adding(section.name)
    const added = await api.addSection(section.name)
    if (added.ok) return location.reload()
    pending.set(undefined)
    options.querySelectorAll("button").forEach((b) => (b.disabled = false))
    desc.textContent = section.description
    toast(added.error)
  }
  const render = () => {
    const query = search.value.trim().toLowerCase()
    const matches = sections.filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(query))
    options.replaceChildren(
      ...matches.map((section) => {
        const desc = h("span", { class: "desc" }, section.description)
        return h("button", { type: "button", class: "option", role: "option", onclick: () => add(section, desc) }, h("span", {}, title(section.name)), desc)
      }),
      ...(matches.length === 0 ? [h("p", { class: "empty" }, "No Section matches")] : []),
    )
  }
  search.addEventListener("input", render)
  search.addEventListener("keydown", (event) => event.key === "Enter" && options.querySelector<HTMLButtonElement>(".option")?.click())
  render()
  return { el: h("div", { class: "picker" }, search, options), focus: () => search.focus() }
}

// The corner button that switches editing on and off, undoes and adds Sections
// After a reload mid-add, waits for the Section to land, then reloads so it is on the page
const watch = async (name: string) => {
  const sections = await api.sections()
  if (sections.ok && sections.body.adding === name) return setTimeout(() => watch(name), 700)
  location.reload()
}

// Says how adding went once the page has the result
const settle = (sections: Sections) => {
  const name = pending.get()
  if (name === undefined || sections.adding === name) return
  pending.set(undefined)
  if (sections.failed?.name === name) return toast(`Could not add ${title(name)}: ${sections.failed.error}`)
  toast(`Added ${title(name)}`, "info")
}

export const island = (state: Store, sections: Sections, onToggle: (on: boolean) => void) => {
  const mod = /Mac|iP/.test(navigator.platform) ? "⌘" : "Ctrl "
  const toggle = h("input", { type: "checkbox", role: "switch", checked: editing() })
  const undo = h("button", { type: "button", class: "undo", disabled: !state.canUndo() }, "Undo", h("kbd", {}, `${mod}Z`))
  const progress = (name: string) => {
    pending.set(name)
    label.textContent = `Adding ${title(name)}…`
    dot.classList.add("busy")
  }
  const picker = sections.offered.length > 0 ? sectionPicker(sections.offered, progress) : undefined
  const panel = h(
    "div",
    { class: "panel island", hidden: true },
    h("label", { class: "row" }, h("span", {}, "Edit on the page"), toggle),
    h("div", { class: "row" }, undo),
    picker?.el,
  )
  const dot = h("span", { class: "dot" })
  const label = h("span", {})
  const pill = h("button", { type: "button", class: "panel pill", "aria-expanded": "false" }, dot, label)

  const show = (on: boolean) => {
    label.textContent = on ? "Editing" : "Edit"
    dot.classList.toggle("on", on)
  }
  const open = (on: boolean) => {
    panel.hidden = !on
    pill.setAttribute("aria-expanded", String(on))
    if (on) picker?.focus()
  }
  const runUndo = async () => {
    const error = await state.undo()
    if (error) toast(error, "info")
  }

  toggle.addEventListener("change", () => {
    setEditing(toggle.checked)
    remember(toggle.checked)
    show(toggle.checked)
    onToggle(toggle.checked)
  })
  undo.addEventListener("click", runUndo)
  pill.addEventListener("click", () => open(panel.hidden))
  addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && !panel.hidden) open(false)
    if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z" && editing() && !typing()) {
      event.preventDefault()
      runUndo()
    }
  })
  addEventListener("pointerdown", (event) => !panel.hidden && !event.composedPath().some((el) => el === panel || el === pill) && open(false))
  show(editing())
  layer.append(panel, pill)
  settle(sections)
  if (sections.adding) {
    progress(sections.adding)
    watch(sections.adding)
  }
}
