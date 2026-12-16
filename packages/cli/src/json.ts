export type Json = null | boolean | number | string | ReadonlyArray<Json> | { readonly [key: string]: Json }

// Where a value sits in the Config, e.g. ["work", 0, "role"]
export type Path = ReadonlyArray<string | number>

export const isRecord = (json: Json | undefined): json is { readonly [key: string]: Json } =>
  typeof json === "object" && json !== null && !Array.isArray(json)

const isList = (json: Json | undefined): json is ReadonlyArray<Json> => Array.isArray(json)

// The path a page marks as text, e.g. work.0.role
export const parsePath = (path: string): Path => path.split(".").map((key) => (/^\d+$/.test(key) ? Number(key) : key))

const child = (json: Json | undefined, key: string | number): Json | undefined => {
  if (isList(json) && typeof key === "number") return json[key]
  if (isRecord(json) && typeof key === "string") return json[key]
  return undefined
}

export const get = (json: Json | undefined, path: Path): Json | undefined => path.reduce(child, json)

// A copy of json with fn applied to the value at path; undefined removes it
export const update = (json: Json | undefined, path: Path, fn: (value: Json | undefined) => Json | undefined): Json | undefined => {
  const [key, ...rest] = path
  if (key === undefined) return fn(json)
  const value = update(child(json, key), rest, fn)
  if (isList(json) && typeof key === "number")
    return value === undefined ? json.filter((_, i) => i !== key) : json.map((item, i) => (i === key ? value : item))
  const record = isRecord(json) ? json : {}
  if (value === undefined) return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key))
  return { ...record, [key]: value }
}

export const set = (json: Json, path: Path, value: Json | undefined) => update(json, path, () => value) ?? null

const listAt = (value: Json | undefined) => (isList(value) ? value : [])

export const insert = (json: Json, list: Path, index: number, value: Json) =>
  update(json, list, (items) => [...listAt(items).slice(0, index), value, ...listAt(items).slice(index)]) ?? null

// Moves an entry so it ends up at index to
export const move = (json: Json, list: Path, from: number, to: number) =>
  update(json, list, (value) => {
    const items = listAt(value)
    const moved = items[from]
    if (moved === undefined) return value
    const rest = items.filter((_, i) => i !== from)
    return [...rest.slice(0, to), moved, ...rest.slice(to)]
  }) ?? null
