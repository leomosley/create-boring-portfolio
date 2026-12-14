import { expect, test } from "bun:test"
import { cli } from "./harness.ts"

test("--yes in an empty folder creates a Portfolio with a valid Config", async () => {
  const { exit, calls, files, json } = await cli(["site", "--yes"])
  expect(exit._tag).toBe("Success")
  expect(json("site/boring-portfolio.config.json")).toMatchObject({ name: "site", links: [] })
  expect(files["site/src/pages/index.astro"]).toContain("config.name")
  expect(calls).toContain("npm install @ site")
})

test("prompts for name, domain and bio", async () => {
  const { json } = await cli(["site"], { answers: ["Ada", "ada.dev", "I **build** things."] })
  expect(json("site/boring-portfolio.config.json")).toMatchObject({
    name: "Ada",
    domain: "ada.dev",
    bio: "I **build** things.",
  })
})
