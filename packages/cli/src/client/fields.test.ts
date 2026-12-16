import { expect, test } from "bun:test"
import { jsonSchema } from "../config.ts"
import { type JsonSchema, fieldsOf, schemaAt } from "./fields.ts"

const schema = jsonSchema() as JsonSchema

test("builds a form for an entry from the Config's schema", () => {
  const fields = fieldsOf(schemaAt(schema, ["link", 0]) ?? {}, "link")
  expect(fields.map((f) => [f.key, f.input, f.required])).toEqual([
    ["title", "text", true],
    ["url", "text", true],
    ["slug", "text", false],
    ["thumbnail", "choice", false],
    ["image", "text", false],
  ])
  expect(fields.find((f) => f.key === "thumbnail")?.choices).toEqual(["small", "large"])
  expect(fields.find((f) => f.key === "url")?.hint).toBe("Without https://")
  expect(fieldsOf(schemaAt(schema, ["work", 0]) ?? {}, "work").find((f) => f.key === "description")?.input).toBe("markdown")
})

test("labels a value that is not an object by its name", () => {
  expect(fieldsOf(schemaAt(schema, ["links", 0]) ?? {}, "link").map((f) => [f.key, f.label, f.hint])).toEqual([[undefined, "Link", "Without https://"]])
})
