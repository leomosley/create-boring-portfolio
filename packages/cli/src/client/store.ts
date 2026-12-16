import type { Json } from "../json.ts"
import { api } from "./api.ts"

export type Store = {
  readonly config: () => Json
  // Saves the Config, resolving to why it could not be saved
  readonly commit: (next: Json) => Promise<string | undefined>
  readonly canUndo: () => boolean
  readonly undo: () => Promise<string | undefined>
}

type Step = { readonly before: Json; readonly after: Json }

// Saving reloads the page, so the history lives in the tab's session
const key = "boring-portfolio:history"

const steps = (): ReadonlyArray<Step> => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "[]")
  } catch {
    return []
  }
}

const keep = (next: ReadonlyArray<Step>) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(next.slice(-50)))
  } catch {}
}

const same = (a: Json, b: Json) => JSON.stringify(a) === JSON.stringify(b)

// shown updates the page once a save has landed
export const store = (initial: Json, shown: () => Promise<void>): Store => {
  let current = initial
  const save = async (next: Json, remember: boolean) => {
    const saved = await api.save(next)
    if (!saved.ok) return saved.error
    if (remember) keep([...steps(), { before: current, after: saved.body }])
    current = saved.body
    await shown()
    return undefined
  }
  return {
    config: () => current,
    commit: (next) => save(next, true),
    canUndo: () => steps().length > 0,
    undo: async () => {
      const last = steps().at(-1)
      if (!last) return "Nothing to undo"
      // Undoing over an edit made in the file itself would throw that edit away
      if (!same(last.after, current)) {
        keep([])
        return "The Config was changed outside the Editor, so there is nothing to undo"
      }
      keep(steps().slice(0, -1))
      return save(last.before, false)
    },
  }
}
