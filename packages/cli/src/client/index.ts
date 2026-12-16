import { get, parsePath, type Path, set } from "../json.ts"
import { api } from "./api.ts"
import { placeCaret, selectAll } from "./caret.ts"
import { chrome } from "./chrome.ts"
import { island, remembered } from "./island.ts"
import { takeDraft } from "./drafts.ts"
import { refresh } from "./page.ts"
import { type JsonSchema, schemaAt } from "./fields.ts"
import { begin } from "./session.ts"
import { editing, mount, setEditing } from "./shell.ts"
import { type Store, store } from "./store.ts"
import { toast } from "./toast.ts"

const fieldAt = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>("[data-bp-field]") : null)

// Clearing an optional value removes it from the Config; a required one stays, empty
const optional = (schema: JsonSchema, path: Path) => {
  const key = path.at(-1)
  return typeof key === "string" && !(schemaAt(schema, path.slice(0, -1))?.required ?? []).includes(key)
}

const name = (path: Path) => String([...path].reverse().find((key) => typeof key === "string") ?? "")

const start = (state: Store, schema: JsonSchema, el: HTMLElement) => {
  const path = parsePath(el.dataset.bpField ?? "")
  begin({
    el,
    rich: el.dataset.bpMarkdown !== undefined,
    commit: (text) => state.commit(set(state.config(), path, text === "" && optional(schema, path) ? undefined : text)),
  })
}

const first = (path: string) =>
  document.querySelector<HTMLElement>(`[data-bp-field="${CSS.escape(path)}"]`) ??
  document.querySelector(`[data-bp-entry="${CSS.escape(path)}"]`)?.querySelector<HTMLElement>("[data-bp-field]") ??
  undefined

// Back in the field that was being typed in before the save reloaded the page, or in a new entry's first value
const resume = (state: Store, schema: JsonSchema, bars: ReturnType<typeof chrome>) => {
  const draft = takeDraft()
  if (!draft) return
  const el = first(draft.path)
  const entry = document.querySelector<HTMLElement>(`[data-bp-entry="${CSS.escape(draft.path)}"]`)
  if (!el) return entry && bars.focusEntry(entry)
  start(state, schema, el)
  el.focus()
  if (draft.html === undefined) return selectAll(el)
  el.innerHTML = draft.html
  placeCaret(el, draft.caret ?? 0)
}

// Each field shows what it is called while it is empty
const label = () =>
  document.querySelectorAll<HTMLElement>("[data-bp-field]").forEach((el) => (el.dataset.bpPlaceholder = name(parsePath(el.dataset.bpField ?? ""))))

const boot = async () => {
  const [config, schema, examples, items] = await Promise.all([api.config(), api.schema(), api.examples(), api.items()])
  mount()
  const errors = [config, schema, examples, items].flatMap((reply) => (reply.ok ? [] : [reply.error]))
  if (!config.ok || !schema.ok || !examples.ok || !items.ok) return toast(`The Editor could not start: ${errors.join("; ")}`)
  // A save updates the page in place, then picks up where typing was, e.g. in a new entry
  const shown = async () => {
    await refresh()
    label()
    bars.hide()
    corner.refreshed()
    resume(state, schema.body, bars)
  }
  const state = store(config.body, shown)
  const addItems = items.body.offered.length > 0 ? () => corner.add() : undefined
  const bars = chrome({ state, schema: schema.body, examples: examples.body, addItems }, editing)
  label()
  setEditing(remembered())
  const corner = island(state, items.body, (on) => !on && bars.hide(), shown)
  // Before the browser handles the press, so the caret lands where it was clicked
  addEventListener(
    "pointerdown",
    (event) => {
      const el = fieldAt(event.target)
      if (editing() && el && !el.isContentEditable) start(state, schema.body, el)
    },
    true,
  )
  addEventListener(
    "click",
    (event) => {
      const el = fieldAt(event.target)
      if (!editing() || !el) return
      // Links that are being edited do not navigate
      event.preventDefault()
      // Text standing in for a value that is not set, such as "now" for a job's end, is typed over
      if (get(state.config(), parsePath(el.dataset.bpField ?? "")) === undefined) selectAll(el)
    },
    true,
  )
  resume(state, schema.body, bars)
}

boot()
