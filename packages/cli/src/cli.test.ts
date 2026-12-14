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
  const { json } = await cli(["site"], { answers: ["", "Ada", "ada.dev", "I **build** things.", "", "", ""] })
  expect(json("site/boring-portfolio.config.json")).toMatchObject({
    name: "Ada",
    domain: "ada.dev",
    bio: "I **build** things.",
  })
})

const api = "https://api.github.com/users/ada"
const github = {
  [api]: { name: "Ada Lovelace", bio: "Engineer @ [Example](example.com)", blog: "https://ada.dev/" },
  [`${api}/social_accounts`]: [{ provider: "linkedin", url: "https://www.linkedin.com/in/ada/" }],
}
const config = (r: Awaited<ReturnType<typeof cli>>) => r.json("site/boring-portfolio.config.json")

test.each([
  ["the gh CLI", { "gh api user --jq .login": "ada" }],
  ["git config github.user", { "git config github.user": "ada" }],
  ["a noreply commit email", { "git config user.email": "123+ada@users.noreply.github.com" }],
])("detects the GitHub username from %s and pre-fills from the profile", async (_, sh) => {
  expect(config(await cli(["site", "--yes"], { sh, http: github }))).toMatchObject({
    name: "Ada Lovelace",
    domain: "ada.dev",
    bio: "Engineer @ [Example](example.com)",
    links: ["github.com/ada", "www.linkedin.com/in/ada"],
  })
})

test("asks for the GitHub username when it cannot be detected", async () => {
  const r = await cli(["site"], { answers: ["ada", "", "", "", "", "", ""], http: github })
  expect(config(r)).toMatchObject({ name: "Ada Lovelace", links: ["github.com/ada", "www.linkedin.com/in/ada"] })
})

test("falls back to plain defaults when GitHub is unreachable", async () => {
  const r = await cli(["site", "--yes"], { sh: { "git config github.user": "ada" } })
  expect(r.exit._tag).toBe("Success")
  expect(config(r)).toMatchObject({ name: "ada", domain: "example.com", links: ["github.com/ada"] })
})

test("rejects a domain written with https://", async () => {
  const r = await cli(["site"], { answers: ["", "Ada", "https://ada.dev", "ada.dev", "", "", "", ""] })
  expect(config(r)).toMatchObject({ domain: "ada.dev" })
})

test("adds a By page by default", async () => {
  const r = await cli(["site", "--yes"])
  expect(config(r).by).toEqual(["example.com"])
  expect(r.files["site/by/src/pages/index.astro"]).toContain("config.by")
  expect(r.calls).toContain("npm install @ site/by")
})

test("skips the By page when declined", async () => {
  const r = await cli(["site"], { answers: ["", "", "", "", ["n"], "", ""] })
  expect(config(r).by).toBeUndefined()
  expect(Object.keys(r.files).some((f) => f.startsWith("site/by/"))).toBe(false)
})

const shadcn = (r: Awaited<ReturnType<typeof cli>>) =>
  r.calls.find((c) => c.includes("shadcn"))?.match(/portfolio-[a-z-]+(?=\.json)/g) ?? []

test("--yes adds the default Items with example Config entries", async () => {
  const r = await cli(["site", "--yes"])
  expect(shadcn(r)).toEqual(["portfolio-blog", "portfolio-github", "portfolio-projects", "portfolio-rss", "portfolio-sitemap"])
  expect(config(r)).toMatchObject({ github: "showcase", projects: [{ name: "example" }] })
  expect(config(r).work).toBeUndefined()
})

test("the checklist lets the user pick Items", async () => {
  // Below "select all" and "select none" come blog, projects, work, then github:
  // untick blog and projects, tick work, untick github
  const keys = ["down", "down", "space", "down", "space", "down", "space", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", keys, ""] })
  // rss is a default extra but needs the blog, so only sitemap stays
  expect(shadcn(r)).toEqual(["portfolio-sitemap", "portfolio-work"])
  expect(config(r).work).toHaveLength(1)
  expect(config(r).projects).toBeUndefined()
})

test("an Item brings in the Items it requires", async () => {
  // untick blog and projects, keep github
  const keys = ["down", "down", "space", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", keys, ""] })
  expect(shadcn(r)).toEqual(["portfolio-github", "portfolio-projects", "portfolio-sitemap"])
})

test("customising extras offers the light Items", async () => {
  // rss, sitemap, vercel-analytics, vercel: tick vercel-analytics, which requires vercel
  const extras = ["down", "down", "down", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", "", ["y"], extras] })
  expect(shadcn(r)).toEqual([
    "portfolio-blog",
    "portfolio-github",
    "portfolio-projects",
    "portfolio-rss",
    "portfolio-sitemap",
    "portfolio-vercel-analytics",
    "portfolio-vercel",
  ])
})
