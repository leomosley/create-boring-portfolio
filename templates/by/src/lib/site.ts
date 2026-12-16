type Mark = {
  readonly field?: string
  readonly markdown?: boolean
  readonly list?: string
  readonly entry?: string
  readonly section?: string
}

// Marks what the page shows from the Config, e.g. editable({ field: "work.0.role" }), so the Editor can change it during dev; a build gets no marks
export const editable = (mark: Mark): Record<string, string> =>
  import.meta.env.DEV ? Object.fromEntries(Object.entries(mark).map(([key, value]) => [`data-bp-${key}`, String(value)])) : {}
