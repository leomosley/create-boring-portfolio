import { expect, test } from "bun:test"
import { get, insert, move, parsePath, set } from "./json.ts"

const config = { name: "Ada", links: ["a.dev", "b.dev", "c.dev"], work: [{ name: "One", role: "Engineer" }] }

test("reads and replaces a value by its marked path", () => {
  expect(parsePath("work.0.role")).toEqual(["work", 0, "role"])
  expect(get(config, parsePath("work.0.role"))).toBe("Engineer")
  expect(set(config, parsePath("work.0.role"), "Lead")).toEqual({ ...config, work: [{ name: "One", role: "Lead" }] })
  expect(config.work[0]?.role).toBe("Engineer")
})

test("removes a key or an entry when set to undefined", () => {
  expect(set(config, ["work", 0, "role"], undefined)).toEqual({ ...config, work: [{ name: "One" }] })
  expect(set(config, ["links", 1], undefined)).toEqual({ ...config, links: ["a.dev", "c.dev"] })
})

test("inserts and moves entries, creating a missing list", () => {
  expect(insert(config, ["links"], 3, "d.dev")).toEqual({ ...config, links: ["a.dev", "b.dev", "c.dev", "d.dev"] })
  expect(insert(config, ["by"], 0, "one.ada.dev")).toEqual({ ...config, by: ["one.ada.dev"] })
  expect(move(config, ["links"], 0, 2)).toEqual({ ...config, links: ["b.dev", "c.dev", "a.dev"] })
  expect(move(config, ["links"], 2, 0)).toEqual({ ...config, links: ["c.dev", "a.dev", "b.dev"] })
})
