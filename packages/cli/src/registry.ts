import { Effect, FileSystem, Schema } from "effect"
import { fileURLToPath } from "node:url"

export const Template = Schema.Literals(["portfolio", "by", "link", "space"])
export type Template = typeof Template.Type

export const Kind = Schema.Literals(["Section", "Widget", "Source", "Artefact", "Host", "Analytics"])

// What a maintainer writes in an Item's item.json
export const ItemSource = Schema.Struct({
  // Helpers have no kind: they are only installed as something another Item requires
  kind: Schema.optionalKey(Kind),
  description: Schema.String,
  // Heavy Items (weight above 1) are offered first; light ones only when customising extras
  weight: Schema.Number,
  default: Schema.optionalKey(Schema.Boolean),
  requires: Schema.optionalKey(Schema.Array(Schema.String)),
  dependencies: Schema.optionalKey(Schema.Array(Schema.String)),
  devDependencies: Schema.optionalKey(Schema.Array(Schema.String)),
  envVars: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  config: Schema.optionalKey(Schema.Unknown),
})

export const Item = Schema.Struct({ ...ItemSource.fields, name: Schema.String, template: Template })
export type Item = typeof Item.Type

export const dir = fileURLToPath(new URL("../dist/r/", import.meta.url))

export const path = (name: string) => `${dir}${name}.json`

export const items = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  return Schema.decodeUnknownSync(Schema.Array(Item))(JSON.parse(yield* fs.readFileString(path("index"))))
})

export const heavy = (item: Item) => item.weight > 1

export const listed = (item: Item) => item.kind !== undefined

const Files = Schema.Struct({ files: Schema.Array(Schema.Struct({ target: Schema.String, content: Schema.String })) })

// The files an Item or Template writes, with targets relative to where it is added
export const files = (name: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const { files } = Schema.decodeUnknownSync(Files)(JSON.parse(yield* fs.readFileString(path(name))))
    return files.map((file) => ({ ...file, target: file.target.replace(/^~\//, "") }))
  })

// Adds every Item a chosen Item requires, so a combination can never be broken
export const withRequired = (all: ReadonlyArray<Item>, chosen: ReadonlyArray<string>): ReadonlyArray<Item> => {
  const names = new Set<string>()
  const visit = (name: string): void => {
    if (names.has(name)) return
    names.add(name)
    all.find((i) => i.name === name)?.requires?.forEach(visit)
  }
  chosen.forEach(visit)
  return all.filter((i) => names.has(i.name))
}
