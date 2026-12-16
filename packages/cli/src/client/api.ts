import type { Json } from "../json.ts"
import { base } from "../route.ts"
import type { JsonSchema } from "./fields.ts"

export type Reply<A> = { readonly ok: true; readonly body: A } | { readonly ok: false; readonly error: string }

// An Item from the Registry that is not in the Portfolio yet
export type Offered = {
  readonly name: string
  readonly description: string
  readonly kind: "Section" | "Widget" | "Source" | "Artefact" | "Host" | "Analytics"
}

// What the Portfolio can add, and how adding the last one went; it outlives the page that asked
export type Items = {
  readonly offered: ReadonlyArray<Offered>
  readonly adding?: string
  readonly failed?: { readonly name: string; readonly error: string }
}

const request = async <A>(path: string, init: RequestInit = {}): Promise<Reply<A>> => {
  const res = await fetch(`${base}${path}`, { ...init, headers: { "content-type": "application/json" } }).catch(() => undefined)
  const body = await res?.json().catch(() => undefined)
  if (res?.ok) return { ok: true, body }
  return { ok: false, error: body?.error ?? "the dev server did not answer; is it still running?" }
}

export const api = {
  config: () => request<Json>("/config"),
  save: (config: Json) => request<Json>("/config", { method: "PUT", body: JSON.stringify(config) }),
  schema: () => request<JsonSchema>("/schema"),
  examples: () => request<{ readonly [list: string]: Json }>("/examples"),
  items: () => request<Items>("/items"),
  addItem: (name: string) => request<{ readonly added: ReadonlyArray<string> }>("/items", { method: "POST", body: JSON.stringify({ name }) }),
}
