// Seam 2: create each Template, add every one of its Items with the real shadcn, then build the Site
import { $ } from "bun"
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import { linkExample, writeConfig, writeTemplate } from "../src/create.ts"
import * as Items from "../src/items.ts"
import * as Registry from "../src/registry.ts"
import { layer } from "../src/services.ts"

const run = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(effect.pipe(Effect.provide(layer), Effect.provide(NodeServices.layer)) as Effect.Effect<A, E>)

const all = await run(Registry.items)
const of = (template: Registry.Template) => all.filter((i) => i.template === template)
const shadcn = (dir: string, template: Registry.Template) => run(Items.add(dir, of(template)))

const dir = await mkdtemp(`${tmpdir()}/boring-portfolio-check-`)
console.log(`Checking Templates in ${dir}`)

await run(writeTemplate("portfolio", dir))
await run(writeTemplate("by", `${dir}/by`))
await run(writeTemplate("link", `${dir}/link`))
await run(writeTemplate("space", dir))
await run(
  writeConfig(dir, {
    domain: "example.dev",
    name: "Ada",
    bio: "Engineer @ [Example](example.com), building **things**.",
    links: ["github.com/leomosley", "x.com/example"],
    icon: "/icon.png",
    ...Items.examples(of("portfolio")),
    sections: ["projects", "work"],
    by: ["one.example.dev"],
    link: [...linkExample("example.dev"), { title: "GitHub", url: "github.com/leomosley", thumbnail: "small" }],
    space: { domain: "ada.nekoweb.org", ...Items.examples(of("space")) },
  }),
)

console.log("portfolio: install, add every Item, check and build")
await $`bun install`.cwd(dir).quiet()
await shadcn(dir, "portfolio")
await $`bunx astro check`.cwd(dir)
await $`bunx astro build`.cwd(dir).quiet()
const html = await Bun.file(`${dir}/dist/index.html`).text()
const at = (heading: string) => html.search(new RegExp(`<h2[^>]*>${heading}</h2>`))
if (at("Projects") === -1 || at("Projects") > at("Work")) throw new Error("sections did not put Projects above Work")

console.log("by: install and build")
await $`bun install`.cwd(`${dir}/by`).quiet()
await $`bunx astro build`.cwd(`${dir}/by`).quiet()

console.log("link: install, check and build")
await $`bun install`.cwd(`${dir}/link`).quiet()
await $`bunx astro check`.cwd(`${dir}/link`)
await $`bunx astro build`.cwd(`${dir}/link`).quiet()

console.log("space: add every Item, build and check every script parses")
await shadcn(`${dir}/space`, "space")
await $`node build.js`.cwd(`${dir}/space`)
for (const file of (await $`find . -name "*.js" -not -path "./node_modules/*"`.cwd(`${dir}/space`).text()).split("\n").filter(Boolean))
  await $`node --check ${file}`.cwd(`${dir}/space`)

await $`rm -rf ${dir}`
console.log("Every Template builds with all of its Items")
