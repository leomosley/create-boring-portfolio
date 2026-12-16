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
  const { json } = await cli(["site"], { answers: ["", "Ada", "ada.dev", "I **build** things.", "", "", "", ""] })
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
  const r = await cli(["site"], { answers: ["ada", "", "", "", "", "", "", ""], http: github })
  expect(config(r)).toMatchObject({ name: "Ada Lovelace", links: ["github.com/ada", "www.linkedin.com/in/ada"] })
})

test("falls back to plain defaults when GitHub is unreachable", async () => {
  const r = await cli(["site", "--yes"], { sh: { "git config github.user": "ada" } })
  expect(r.exit._tag).toBe("Success")
  expect(config(r)).toMatchObject({ name: "ada", domain: "example.com", links: ["github.com/ada"] })
})

test("rejects a domain written with https://", async () => {
  const r = await cli(["site"], { answers: ["", "Ada", "https://ada.dev", "ada.dev", "", "", "", "", ""] })
  expect(config(r)).toMatchObject({ domain: "ada.dev" })
})

test("adds a By page by default", async () => {
  const r = await cli(["site", "--yes"])
  expect(config(r).by).toEqual(["example.com"])
  expect(r.files["site/by/src/pages/index.astro"]).toContain("config.by")
  expect(r.calls).toContain("npm install @ site/by")
})

test("skips the By page when declined", async () => {
  const r = await cli(["site"], { answers: ["", "", "", "", ["n"], "", "", ""] })
  expect(config(r).by).toBeUndefined()
  expect(Object.keys(r.files).some((f) => f.startsWith("site/by/"))).toBe(false)
})

test("the link page is opt-in", async () => {
  const r = await cli(["site", "--yes"])
  expect(config(r).link).toBeUndefined()
  expect(Object.keys(r.files).some((f) => f.startsWith("site/link/"))).toBe(false)
})

test("--link adds a link page with a first link to the Portfolio", async () => {
  const r = await cli(["site", "--yes", "--link"])
  expect(config(r).link).toEqual([{ title: "Portfolio", url: "example.com", slug: "me", thumbnail: "large" }])
  expect(r.files["site/link/src/pages/index.astro"]).toContain("links.map")
  expect(r.calls).toContain("npm install @ site/link")
})

const shadcn = (r: Awaited<ReturnType<typeof cli>>) =>
  r.calls.find((c) => c.includes("shadcn"))?.match(/portfolio-[a-z-]+(?=\.json)/g) ?? []

test("--yes adds the default Items with example Config entries", async () => {
  const r = await cli(["site", "--yes"])
  expect(shadcn(r)).toEqual(["portfolio-blog", "portfolio-github", "portfolio-opengraph", "portfolio-projects", "portfolio-rss", "portfolio-sitemap"])
  // github fills projects, so projects starts empty rather than with an example
  expect(config(r)).toMatchObject({ github: "showcase", projects: [] })
  expect(config(r).work).toBeUndefined()
})

test("passes shadcn registry paths relative to the Site, which Windows drive letters need", async () => {
  const r = await cli(["site", "--yes"])
  const paths = r.calls.find((c) => c.includes("shadcn"))?.match(/\S+\.json/g) ?? []
  expect(paths.length).toBeGreaterThan(0)
  expect(paths.every((p) => p.startsWith(".."))).toBe(true)
})

test("adds the By page before Items, so a failed Item leaves a resumable Portfolio", async () => {
  const r = await cli(["site", "--yes"])
  expect(r.calls.indexOf("npm install @ site/by")).toBeLessThan(r.calls.findIndex((c) => c.includes("shadcn")))
})

test("the checklist lets the user pick Items", async () => {
  // Below "select all" and "select none" come blog, papers, projects, work, then github:
  // untick blog and projects, tick work, untick github
  const keys = ["down", "down", "space", "down", "down", "space", "down", "space", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", "", keys, ""] })
  // rss is a default extra but needs the blog, so only opengraph and sitemap stay
  expect(shadcn(r)).toEqual(["portfolio-opengraph", "portfolio-sitemap", "portfolio-work"])
  expect(config(r).work).toHaveLength(1)
  expect(config(r).projects).toBeUndefined()
})

test("an Item brings in the Items it requires", async () => {
  // untick blog and projects, keep github
  const keys = ["down", "down", "space", "down", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", "", keys, ""] })
  expect(shadcn(r)).toEqual(["portfolio-github", "portfolio-opengraph", "portfolio-projects", "portfolio-sitemap"])
})

test("customising extras offers the light Items", async () => {
  // contributions, opengraph, rss, sitemap, vercel-analytics, vercel: tick vercel-analytics, which requires vercel
  const extras = ["down", "down", "down", "down", "down", "down", "space", "enter"]
  const r = await cli(["site"], { answers: ["", "", "", "", "", "", "", ["y"], extras] })
  expect(shadcn(r)).toEqual([
    "portfolio-blog",
    "portfolio-github",
    "portfolio-opengraph",
    "portfolio-projects",
    "portfolio-rss",
    "portfolio-sitemap",
    "portfolio-vercel-analytics",
    "portfolio-vercel",
  ])
})

const portfolio = (extra: object = {}) => ({
  "boring-portfolio.config.json": JSON.stringify({ domain: "ada.dev", name: "Ada", bio: "Hi", links: ["github.com/ada"], ...extra }),
})
const root = (r: Awaited<ReturnType<typeof cli>>) => r.json("boring-portfolio.config.json")

test("inside a Portfolio --yes adds the default Items it does not have yet", async () => {
  const r = await cli(["--yes"], { files: { ...portfolio(), "blog/hello-world.md": "# hi" } })
  expect(r.exit._tag).toBe("Success")
  // blog is already there, so it is not added again, but rss still counts it
  expect(shadcn(r)).toEqual(["portfolio-github", "portfolio-opengraph", "portfolio-projects", "portfolio-rss", "portfolio-sitemap"])
  expect(root(r)).toMatchObject({ name: "Ada", github: "showcase", projects: [] })
  expect(Object.keys(r.files).some((f) => f.startsWith("site/"))).toBe(false)
})

test("refuses to run on an invalid Config", async () => {
  const r = await cli(["--yes"], { files: portfolio({ lnks: [] }) })
  expect(r.exit._tag).toBe("Failure")
  expect(String(r.exit)).toContain("lnks")
})

test("adds a Space to a Portfolio without one", async () => {
  const r = await cli([], { files: portfolio(), answers: [["down", "enter"], "", ""] })
  expect(root(r).space).toMatchObject({ domain: "ada.nekoweb.org" })
  expect(r.files["space/index.html"]).toContain("data-bio")
  expect(r.files[".github/workflows/space.yml"]).toContain("NEKOWEB_API_KEY")
  expect(r.files["space/widgets/.keep"]).toBe("")
})

test("adds a link page to a Portfolio without one, but never a second", async () => {
  const r = await cli([], { files: portfolio(), answers: [["down", "down", "enter"]] })
  expect(root(r).link).toEqual([{ title: "Portfolio", url: "ada.dev", slug: "me", thumbnail: "large" }])
  expect(r.files["link/astro.config.mjs"]).toContain("redirects")
  const again = await cli(["--link"], { files: portfolio({ link: [] }) })
  expect(String(again.exit)).toContain("already has a link page")
})

test("never offers a second Space", async () => {
  const r = await cli([], { files: portfolio({ space: { domain: "ada.nekoweb.org" } }), answers: [["enter"], "", ""] })
  const output = r.output.join("")
  expect(output).toContain("Add Items to the Space")
  expect(output).not.toContain("Add a Space")
})

test("Space Items bring in hidden helpers and add examples under space", async () => {
  // Select "Add a Space", keep the domain, then also tick music-player (second heavy Item)
  const keys = ["down", "down", "down", "space", "enter"]
  const r = await cli([], { files: portfolio(), answers: [["down", "enter"], "", keys] })
  const added = r.calls.find((c) => c.includes("shadcn"))?.match(/space-[a-z-]+(?=\.json)/g)
  expect(added).toEqual([
    "space-ansi-art",
    "space-background",
    "space-draggable",
    "space-friends",
    "space-music-player",
    "space-wordmark",
  ])
  expect(r.calls.find((c) => c.includes("shadcn"))).toEndWith("@ space")
  expect(root(r).space).toMatchObject({ friends: ["example.nekoweb.org"], "music-player": [{ name: "Song" }] })
  expect(r.output.join("")).not.toContain("ansi-art")
})

test("with every flag given the CLI asks nothing", async () => {
  const flags = ["--github", "ada", "--name", "Ada", "--domain", "ada.dev", "--bio", "Hi", "--items", "blog,rss"]
  const r = await cli(["site", ...flags], { http: github })
  expect(r.exit._tag).toBe("Success")
  expect(config(r)).toMatchObject({ name: "Ada", domain: "ada.dev", bio: "Hi", by: ["ada.dev"] })
  expect(shadcn(r)).toEqual(["portfolio-blog", "portfolio-rss"])
})

test("--no-by skips the By page and --items pulls in what Items require", async () => {
  const r = await cli(["site", "--yes", "--no-by", "--items", "github"])
  expect(config(r).by).toBeUndefined()
  expect(shadcn(r)).toEqual(["portfolio-github", "portfolio-projects"])
})

test("rejects unknown Items and invalid flag values", async () => {
  const unknown = await cli(["site", "--yes", "--items", "blgo"])
  expect(String(unknown.exit)).toContain("unknown Items blgo")
  const domain = await cli(["site", "--yes", "--domain", "https://ada.dev"])
  expect(String(domain.exit)).toContain("--domain")
  expect(Object.keys(domain.files)).toEqual([])
})

test("--space adds a Space without asking", async () => {
  const r = await cli(["--space", "ada.nekoweb.org", "--items", "friends"], { files: portfolio() })
  expect(root(r).space).toEqual({ domain: "ada.nekoweb.org", friends: ["example.nekoweb.org"] })
})

test("--items naming Space Items adds them to the Space", async () => {
  const r = await cli(["--items", "wordmark"], { files: portfolio({ space: { domain: "ada.nekoweb.org" } }) })
  expect(r.calls.find((c) => c.includes("shadcn"))).toContain("space-wordmark.json")
})

test("refuses to create a Portfolio in a folder that is not empty", async () => {
  const r = await cli(["site", "--yes"], { files: { "site/notes.txt": "keep me" } })
  expect(String(r.exit)).toContain("site is not empty")
  expect(Object.keys(r.files)).toEqual(["site/notes.txt"])
})

test("says so when every named Item is already in the Site", async () => {
  const r = await cli(["--items", "blog"], { files: { ...portfolio(), "blog/hello-world.md": "# hi" } })
  expect(r.exit._tag).toBe("Success")
  expect(r.calls.some((c) => c.includes("shadcn"))).toBe(false)
})
