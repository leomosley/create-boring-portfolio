import { parsePath, type Path, set } from "../json.ts"
import { api } from "./api.ts"
import { placeCaret, selectAll } from "./caret.ts"
import { takeDraft } from "./drafts.ts"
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

// Back in the field that was being typed in before the save reloaded the page
const resume = (state: Store, schema: JsonSchema) => {
  const draft = takeDraft()
  const el = draft && document.querySelector<HTMLElement>(`[data-bp-field="${CSS.escape(draft.path)}"]`)
  if (!draft || !el) return
  start(state, schema, el)
  el.focus()
  if (draft.html === undefined) return selectAll(el)
  el.innerHTML = draft.html
  placeCaret(el, draft.caret ?? 0)
}

const boot = async () => {
  const [config, schema] = await Promise.all([api.config(), api.schema()])
  mount()
  const errors = [config, schema].flatMap((reply) => (reply.ok ? [] : [reply.error]))
  if (!config.ok || !schema.ok) return toast(`The Editor could not start: ${errors.join("; ")}`)
  const state = store(config.body)
  document.querySelectorAll<HTMLElement>("[data-bp-field]").forEach((el) => (el.dataset.bpPlaceholder = name(parsePath(el.dataset.bpField ?? ""))))
  setEditing(true)
  // Before the browser handles the press, so the caret lands where it was clicked
  addEventListener(
    "pointerdown",
    (event) => {
      const el = fieldAt(event.target)
      if (editing() && el && !el.isContentEditable) start(state, schema.body, el)
    },
    true,
  )
  // Links that are being edited do not navigate
  addEventListener("click", (event) => editing() && fieldAt(event.target) && event.preventDefault(), true)
  resume(state, schema.body)
}

boot()
