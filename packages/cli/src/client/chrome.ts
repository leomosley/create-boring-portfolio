import { get, insert, type Json, move, parsePath, type Path, set } from "../json.ts"
import { selectAll } from "./caret.ts"
import { h } from "./dom.ts"
import { drag } from "./drag.ts"
import { keepDraft } from "./drafts.ts"
import { refresh } from "./page.ts"
import { type Field, fieldsOf, type JsonSchema, schemaAt } from "./fields.ts"
import { host, layer } from "./shell.ts"
import type { Store } from "./store.ts"
import { toast } from "./toast.ts"

export type Context = {
  readonly state: Store
  readonly schema: JsonSchema
  // An example entry for each list an Item owns, e.g. a job for work
  readonly examples: { readonly [list: string]: Json }
  // Opens the picker of Items to add, on a Portfolio that has any left
  readonly addItems: (() => void) | undefined
}

type Target = { readonly entry: HTMLElement | undefined; readonly list: HTMLElement | undefined; readonly section: HTMLElement | undefined }

const nothing: Target = { entry: undefined, list: undefined, section: undefined }

const parent = (path: string) => path.split(".").slice(0, -1).join(".")

// What one entry of a list is called, e.g. "job" for work; a list named after one is its own
const nouns: { readonly [list: string]: string } = { work: "job", by: "site" }

const singular = (path: string) => {
  const list = path.split(".").at(-1) ?? ""
  return nouns[list] ?? list.replace(/s$/, "")
}

const entriesOf = (list: string) =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-bp-entry]")).filter((entry) => parent(entry.dataset.bpEntry ?? "") === list)

const targetOf = (el: Element | null): Target => {
  const entry = el?.closest<HTMLElement>("[data-bp-entry]") ?? undefined
  const section = el?.closest<HTMLElement>("[data-bp-section]") ?? undefined
  const list = entry
    ? (entry.closest<HTMLElement>(`[data-bp-list="${CSS.escape(parent(entry.dataset.bpEntry ?? ""))}"]`) ?? undefined)
    : (el?.closest<HTMLElement>("[data-bp-list]") ?? section?.querySelector<HTMLElement>("[data-bp-list]") ?? undefined)
  return { entry, list, section }
}

// A new entry's placeholder text, from the Item's example or else from the schema
const example = (ctx: Context, list: string): Json => {
  const known = ctx.examples[list]
  if (known !== undefined) return known
  const fields = fieldsOf(schemaAt(ctx.schema, [...parsePath(list), 0]) ?? {}, singular(list))
  const text = (field: Field) => (field.hint ? "example.com" : field.label)
  const [only] = fields
  if (only?.key === undefined) return only ? text(only) : ""
  return Object.fromEntries(fields.filter((f) => f.required).map((f) => [f.key, text(f)]))
}

const commit = async (ctx: Context, next: Json, after?: () => void) => {
  const error = await ctx.state.commit(next)
  if (error) return toast(error)
  after?.()
}

// Shows a change on the page before it is saved; if the save is refused, the page is rendered again as it was
const optimistic = async (ctx: Context, show: () => void, next: Json, after?: () => void) => {
  show()
  const error = await ctx.state.commit(next)
  if (error === undefined) return after?.()
  toast(error)
  await refresh()
}

// Puts items[from] where it will be once moved to index to
const place = (items: ReadonlyArray<HTMLElement>, from: number, to: number) => {
  const moved = items[from]
  const rest = items.filter((_, i) => i !== from)
  const before = rest[to]
  if (!moved) return
  if (before) before.before(moved)
  else rest.at(-1)?.after(moved)
}

const textChip = (ctx: Context, path: Path, field: Field) => {
  const initial = get(ctx.state.config(), path)
  const shown = typeof initial === "string" ? initial : ""
  const value = h("span", { class: "value", contenteditable: "plaintext-only", spellcheck: "false", "data-placeholder": field.hint ?? "none" }, shown)
  value.addEventListener("keydown", (event) => {
    if (event.key === "Escape") value.textContent = shown
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault()
      value.blur()
    }
  })
  value.addEventListener("focusout", () => {
    const text = (value.textContent ?? "").trim()
    if (text === shown) return
    commit(ctx, set(ctx.state.config(), path, text === "" && !field.required ? undefined : text)).then(() => (value.textContent = shown))
  })
  return h("span", { class: "field" }, h("span", { class: "key" }, field.label), value)
}

// A value from a fixed set, such as a thumbnail's size, steps to the next one when clicked
const choiceChip = (ctx: Context, path: Path, field: Field) => {
  const current = get(ctx.state.config(), path)
  const options: ReadonlyArray<string | undefined> = [...(field.required ? [] : [undefined]), ...field.choices]
  const next = options[(options.indexOf(typeof current === "string" ? current : undefined) + 1) % options.length]
  return h(
    "span",
    { class: "field" },
    h("span", { class: "key" }, field.label),
    h("button", { type: "button", class: "choice", onclick: () => commit(ctx, set(ctx.state.config(), path, next)) }, typeof current === "string" ? current : "none"),
  )
}

// Values the entry does not show as text on the page, such as a job's URL
const hidden = (ctx: Context, entry: HTMLElement) => {
  const at = entry.dataset.bpEntry ?? ""
  const shown = new Set([entry.dataset.bpField, ...Array.from(entry.querySelectorAll<HTMLElement>("[data-bp-field]"), (el) => el.dataset.bpField)])
  return fieldsOf(schemaAt(ctx.schema, parsePath(at)) ?? {}, singular(parent(at)))
    .map((field) => ({ field, path: field.key === undefined ? at : `${at}.${field.key}` }))
    .filter(({ path }) => !shown.has(path))
}

const entryBar = (ctx: Context, entry: HTMLElement) => {
  const at = entry.dataset.bpEntry ?? ""
  const list = parent(at)
  const items = entriesOf(list)
  const index = items.indexOf(entry)
  const chips = hidden(ctx, entry).map(({ field, path }) =>
    field.input === "choice" ? choiceChip(ctx, parsePath(path), field) : textChip(ctx, parsePath(path), field),
  )
  return h(
    "div",
    { class: "panel bar" },
    h("button", {
      type: "button",
      class: "handle",
      title: "Drag to move",
      onpointerdown: (event: PointerEvent) =>
        drag(event, items, index, (to) => optimistic(ctx, () => place(items, index, to), move(ctx.state.config(), parsePath(list), index, to))),
    }, "⠿"),
    ...chips,
    h("button", {
      type: "button",
      class: "remove",
      title: `Remove this ${singular(list)}`,
      onclick: () =>
        optimistic(ctx, () => entry.remove(), set(ctx.state.config(), parsePath(at), undefined), () => toast(`Removed the ${singular(list)}`, "info")),
    }, "×"),
  )
}

const addButton = (ctx: Context, list: HTMLElement) => {
  const at = list.dataset.bpList ?? ""
  const count = entriesOf(at).length
  return h("button", {
    type: "button",
    class: "panel add",
    onclick: () => {
      keepDraft({ path: `${at}.${count}` })
      commit(ctx, insert(ctx.state.config(), parsePath(at), count, example(ctx, at)))
    },
  }, `+ Add ${singular(at)}`)
}

const sectionBar = (ctx: Context, section: HTMLElement) => {
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-bp-section]"))
  const index = items.indexOf(section)
  const names = items.map((el) => el.dataset.bpSection ?? "")
  return h(
    "div",
    { class: "panel bar section" },
    h("button", {
      type: "button",
      class: "handle",
      title: "Drag to move this Section",
      onpointerdown: (event: PointerEvent) =>
        drag(event, items, index, (to) => {
          const order = names.filter((_, i) => i !== index)
          optimistic(ctx, () => place(items, index, to), set(ctx.state.config(), ["sections"], [...order.slice(0, to), names[index]!, ...order.slice(to)]))
        }),
    }, "⠿"),
    h("span", { class: "key" }, section.dataset.bpSection ?? ""),
    ...(ctx.addItems ? [h("button", { type: "button", class: "plus", title: "Add a Section", onclick: ctx.addItems }, "+")] : []),
  )
}

const clamp = (value: number, max: number) => Math.max(4, Math.min(value, max - 4))

// In the gutter beside the entry when it fits, otherwise just above it, overlapping its top edge so the pointer reaches it without crossing anything else
const placeEntry = (el: HTMLElement, rect: DOMRect) => {
  const gutter = rect.left - el.offsetWidth - 8
  if (gutter >= 4) {
    el.style.top = `${rect.top + Math.min(rect.height, 32) / 2 - el.offsetHeight / 2}px`
    el.style.left = `${gutter}px`
    return
  }
  const height = el.offsetHeight
  el.style.top = `${rect.top - height + 2 < 4 ? rect.bottom - 2 : rect.top - height + 2}px`
  el.style.left = `${clamp(rect.left, innerWidth - el.offsetWidth)}px`
}

// In the gutter beside the Section, or inside its top right when there is no gutter
const placeBeside = (el: HTMLElement, rect: DOMRect) => {
  const left = rect.left - el.offsetWidth - 8
  el.style.top = `${Math.max(4, rect.top)}px`
  el.style.left = `${left >= 4 ? left : rect.right - el.offsetWidth}px`
}

const placeAfter = (el: HTMLElement, list: HTMLElement) => {
  const rect = list.getBoundingClientRect()
  const entries = entriesOf(list.dataset.bpList ?? "").map((entry) => entry.getBoundingClientRect())
  const across = entries.length > 1 && entries.every((r) => Math.abs(r.top - entries[0]!.top) < 4)
  const top = across ? rect.top + (rect.height - el.offsetHeight) / 2 : rect.bottom + 4
  el.style.top = `${top}px`
  el.style.left = `${clamp(across ? rect.right + 8 : rect.left, innerWidth - el.offsetWidth)}px`
}

export const chrome = (ctx: Context, editing: () => boolean) => {
  const root = h("div", { class: "chrome" })
  layer.append(root)
  let current: Target = nothing
  let pending: ReturnType<typeof setTimeout> | undefined

  const place = () => {
    const [bar, add, section] = ["bar:not(.section)", "add", "bar.section"].map((c) => root.querySelector<HTMLElement>(`.${c}`))
    if (bar && current.entry) placeEntry(bar, current.entry.getBoundingClientRect())
    if (add && current.list) placeAfter(add, current.list)
    if (section && current.section) placeBeside(section, current.section.getBoundingClientRect())
  }

  const show = (target: Target) => {
    current = target
    root.replaceChildren(
      ...(target.section ? [sectionBar(ctx, target.section)] : []),
      ...(target.entry ? [entryBar(ctx, target.entry)] : []),
      ...(target.list ? [addButton(ctx, target.list)] : []),
    )
    place()
  }

  const busy = () => document.activeElement === host && layer.activeElement !== null

  // Waits a moment before following the pointer, so it can travel from an entry to its bar
  const follow = (event: PointerEvent) => {
    if (!editing() || busy() || event.buttons !== 0) return
    if (event.composedPath().includes(root)) return clearTimeout(pending)
    const target = targetOf(event.target instanceof Element ? event.target : null)
    if (target.entry === current.entry && target.list === current.list && target.section === current.section) return clearTimeout(pending)
    clearTimeout(pending)
    pending = setTimeout(() => show(target), current.entry || current.section ? 180 : 0)
  }

  addEventListener("pointermove", follow, { passive: true })
  addEventListener("scroll", place, { passive: true, capture: true })
  addEventListener("resize", place)

  return {
    hide: () => show(nothing),
    // Shows an entry's bar with its first value ready to type over, for a new entry with no text on the page
    focusEntry: (entry: HTMLElement) => {
      show(targetOf(entry))
      const value = root.querySelector<HTMLElement>(".bar:not(.section) .value")
      value?.focus()
      if (value) selectAll(value)
    },
  }
}
