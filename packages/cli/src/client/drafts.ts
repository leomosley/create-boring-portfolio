// Saving reloads the page, so whatever field is being typed in is carried across the reload
type Draft = {
  readonly path: string
  // What the field showed; undefined selects the field's text instead, e.g. for a new entry's placeholder
  readonly html?: string
  readonly caret?: number
}

const key = "boring-portfolio:draft"

export const keepDraft = (draft: Draft) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(draft))
  } catch {}
}

export const takeDraft = (): Draft | undefined => {
  try {
    const raw = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}
