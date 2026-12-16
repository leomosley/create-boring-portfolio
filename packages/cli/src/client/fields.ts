import type { Path } from "../json.ts"

// The parts of the Config's JSON Schema the Editor reads
export type JsonSchema = {
  readonly type?: string
  readonly properties?: { readonly [key: string]: JsonSchema }
  readonly items?: JsonSchema
  readonly required?: ReadonlyArray<string>
  readonly enum?: ReadonlyArray<string>
  readonly contentMediaType?: string
  readonly pattern?: string
  readonly minLength?: number
  readonly anyOf?: ReadonlyArray<JsonSchema>
}

export type Field = {
  // undefined for a value that is a plain string rather than an object, such as one of the links
  readonly key: string | undefined
  readonly label: string
  readonly input: "text" | "markdown" | "choice"
  readonly required: boolean
  // Whether it must have some text, not just be present
  readonly filled: boolean
  readonly choices: ReadonlyArray<string>
  readonly hint: string | undefined
}

export const schemaAt = (schema: JsonSchema | undefined, path: Path) =>
  path.reduce<JsonSchema | undefined>((at, key) => (typeof key === "number" ? at?.items : at?.properties?.[key]), schema)

const input = (schema: JsonSchema): Field["input"] => {
  if (schema.enum) return "choice"
  if (schema.contentMediaType === "text/markdown") return "markdown"
  return "text"
}

const patterns = (schema: JsonSchema): ReadonlyArray<string> => [schema.pattern ?? "", ...(schema.anyOf ?? []).flatMap(patterns)]

// Every URL in the Config is written without its protocol
const hint = (schema: JsonSchema) => (patterns(schema).some((p) => p.includes("https?")) ? "Without https://" : undefined)

const label = (key: string) => `${key[0]?.toUpperCase()}${key.slice(1)}`

const field = (key: string | undefined, name: string, schema: JsonSchema, required: boolean): Field => ({
  key,
  label: label(name),
  input: input(schema),
  required,
  filled: (schema.minLength ?? 0) > 0,
  choices: schema.enum ?? [],
  hint: hint(schema),
})

// name labels a value that is not an object, e.g. bio or one of the links
export const fieldsOf = (schema: JsonSchema, name: string): ReadonlyArray<Field> =>
  schema.type === "object"
    ? Object.entries(schema.properties ?? {}).map(([key, property]) => field(key, key, property, schema.required?.includes(key) ?? false))
    : [field(undefined, name, schema, true)]
