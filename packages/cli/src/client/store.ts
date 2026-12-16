import type { Json } from "../json.ts"
import { api } from "./api.ts"

export type Store = {
  readonly config: () => Json
  // Saves the Config, resolving to why it could not be saved
  readonly commit: (next: Json) => Promise<string | undefined>
}

export const store = (initial: Json): Store => {
  let current = initial
  return {
    config: () => current,
    commit: async (next) => {
      const saved = await api.save(next)
      if (!saved.ok) return saved.error
      current = saved.body
      return undefined
    },
  }
}
