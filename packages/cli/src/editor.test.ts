import { expect, test } from "bun:test"
import { Result } from "effect"
import { save } from "./editor.ts"

const config = {
  $schema: "https://create.boring-portfolio.dev/schema.json",
  domain: "ada.dev",
  name: "Ada",
  bio: "",
  links: ["github.com/ada", "x.com/ada"],
  work: [{ name: "Example", url: "example.com", role: "Engineer", from: "2024" }],
}

// Written by hand, with lists kept on one line
const current = `{
\t"$schema": "https://create.boring-portfolio.dev/schema.json",
\t"domain": "ada.dev",
\t"name": "Ada",
\t"bio": "",
\t"links": ["github.com/ada", "x.com/ada"],
\t"work": [{ "name": "Example", "url": "example.com", "role": "Engineer", "from": "2024" }]
}
`

const saved = (body: unknown) => Result.getOrThrow(save(current, JSON.stringify(body)))

test("rejects a body that is not JSON or not a valid Config", () => {
  expect(Result.isFailure(save(current, "{"))).toBe(true)
  expect(save(current, JSON.stringify({ ...config, domain: "https://ada.dev" }))).toMatchObject({ failure: expect.stringContaining("domain") })
  expect(Result.isFailure(save(current, JSON.stringify({ ...config, blog: {} })))).toBe(true)
})

test("refuses to overwrite a Config file that is not JSON", () => {
  expect(save("{ oops", JSON.stringify(config))).toMatchObject({ failure: expect.stringContaining("fix it by hand") })
})

test("changes only the edited lines, keeping the file's layout", () => {
  const edited = { ...config, name: "Ada L", links: ["x.com/ada", "github.com/ada"], work: [{ ...config.work[0], role: "Lead" }] }
  expect(saved(edited)).toBe(current.replace('"Ada"', '"Ada L"').replace('["github.com/ada", "x.com/ada"]', '["x.com/ada", "github.com/ada"]').replace('"Engineer"', '"Lead"'))
})

test("adds and removes entries and keeps $schema when the body leaves it out", () => {
  const { $schema, ...body } = config
  const edited = { ...body, links: ["github.com/ada"], by: ["one.ada.dev"] }
  expect(JSON.parse(saved(edited))).toEqual({ $schema, ...edited })
})
