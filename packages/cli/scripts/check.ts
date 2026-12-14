// Seam 2: create each Template, add every one of its Items with the real shadcn, then build the Site
import { $ } from "bun"
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import { writeConfig, writeTemplate } from "../src/create.ts"
import * as Items from "../src/items.ts"
import * as Registry from "../src/registry.ts"

const run = <A, E>(effect: Effect.Effect<A, E, any>) => Effect.runPromise(effect.pipe(Effect.provide(NodeServices.layer)) as Effect.Effect<A, E>)

const all = await run(Registry.items)
const of = (template: Registry.Template) => all.filter((i) => i.template === template)
const shadcn = (dir: string, template: Registry.Template) =>
  $`npx --yes shadcn@4.24.1 add --yes ${of(template).map((i) => Registry.path(`${template}-${i.name}`))}`.cwd(dir).quiet()

const dir = await mkdtemp(`${tmpdir()}/boring-portfolio-check-`)
console.log(`Checking Templates in ${dir}`)

await run(writeTemplate("portfolio", dir))
await run(writeTemplate("by", `${dir}/by`))
await run(writeTemplate("space", dir))
await run(
  writeConfig(dir, {
    domain: "example.dev",
    name: "Ada",
    bio: "Engineer @ [Example](example.com), building **things**.",
    links: ["github.com/leomosley", "x.com/example"],
    ...Items.examples(of("portfolio")),
    by: ["one.example.dev"],
    space: { domain: "ada.nekoweb.org", ...Items.examples(of("space")) },
  }),
)

console.log("portfolio: install, add every Item, check and build")
await $`bun install`.cwd(dir).quiet()
await shadcn(dir, "portfolio")
await $`bunx astro check`.cwd(dir)
await $`bunx astro build`.cwd(dir).quiet()

console.log("by: install and build")
await $`bun install`.cwd(`${dir}/by`).quiet()
await $`bunx astro build`.cwd(`${dir}/by`).quiet()

console.log("space: add every Item, build and check every script parses")
await shadcn(`${dir}/space`, "space")
await $`node build.js`.cwd(`${dir}/space`)
for (const file of (await $`find . -name "*.js" -not -path "./node_modules/*"`.cwd(`${dir}/space`).text()).split("\n").filter(Boolean))
  await $`node --check ${file}`.cwd(`${dir}/space`)

await $`rm -rf ${dir}`
console.log("Every Template builds with all of its Items")
