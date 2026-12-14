import { expect, test } from "bun:test"
import { Schema } from "effect"
import { Config } from "./config.ts"

const decode = Schema.decodeUnknownExit(Config)

const config = {
  domain: "mosly.dev",
  name: "Leo",
  bio: "Software Engineer @ [Elanco](https://elanco.com).",
  links: ["github.com/leomosley", "x.com/leomosly"],
  by: ["pigeon.mosly.dev"],
  space: { domain: "mosly.space" },
}

test("accepts a Portfolio with a By page and Space", () => {
  expect(decode(config)._tag).toBe("Success")
})

test("rejects URLs written with a protocol", () => {
  expect(decode({ ...config, links: ["https://github.com/leomosley"] })._tag).toBe("Failure")
})

test("rejects keys no Item owns", () => {
  expect(decode({ ...config, blog: {} }, { onExcessProperty: "error" })._tag).toBe("Failure")
})
